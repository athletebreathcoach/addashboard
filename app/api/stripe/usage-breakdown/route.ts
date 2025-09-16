import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30');
    
    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    // Get all balance transactions including usage fees
    const balanceTransactions = await stripe.balanceTransactions.list({
      limit: 100,
      created: {
        gte: Math.floor(startDate.getTime() / 1000),
        lte: Math.floor(endDate.getTime() / 1000),
      },
    });

    // Get usage fee transactions
    const usageFeeTransactions = balanceTransactions.data.filter(
      transaction => transaction.description && 
                    transaction.description.includes('Usage Fee') && 
                    transaction.amount < 0
    );

    // Try to get detailed billing information
    const usageBreakdown = {
      totalUsageFees: 0,
      usageByCategory: {} as Record<string, {
        amount: number;
        count: number;
        dates: string[];
        description: string;
        estimatedService: string;
      }>,
      dailyUsage: {} as Record<string, {
        amount: number;
        estimatedServices: string[];
        possibleCauses: string[];
      }>,
      detailedTransactions: [] as Array<{
        id: string;
        date: string;
        amount: number;
        estimatedService: string;
        possibleCauses: string[];
        correlatedActivity: string[];
      }>,
    };

    // Get recent invoices to correlate with usage patterns
    const recentInvoices = await stripe.invoices.list({
      limit: 50,
      created: {
        gte: Math.floor(startDate.getTime() / 1000),
      },
    });

    // Get recent subscription events
    const recentEvents = await stripe.events.list({
      limit: 100,
      created: {
        gte: Math.floor(startDate.getTime() / 1000),
      },
      types: [
        'invoice.created',
        'invoice.sent',
        'subscription.created',
        'subscription.updated',
        'customer.subscription.created',
        'payment_intent.created',
      ],
    });

    // Analyze each usage fee transaction
    for (const transaction of usageFeeTransactions) {
      const transactionDate = new Date(transaction.created * 1000);
      const dateKey = transactionDate.toISOString().split('T')[0];
      const usageAmount = Math.abs(transaction.amount);
      
      usageBreakdown.totalUsageFees += usageAmount;

      // Estimate service based on amount patterns and correlate with activity
      const estimatedService = estimateServiceFromUsage(usageAmount, transactionDate, recentEvents.data, recentInvoices.data);
      const possibleCauses = identifyPossibleCauses(usageAmount, transactionDate, recentEvents.data);
      const correlatedActivity = findCorrelatedActivity(transactionDate, recentEvents.data);

      // Categorize by estimated service
      if (!usageBreakdown.usageByCategory[estimatedService.category]) {
        usageBreakdown.usageByCategory[estimatedService.category] = {
          amount: 0,
          count: 0,
          dates: [],
          description: estimatedService.description,
          estimatedService: estimatedService.service,
        };
      }

      usageBreakdown.usageByCategory[estimatedService.category].amount += usageAmount;
      usageBreakdown.usageByCategory[estimatedService.category].count++;
      usageBreakdown.usageByCategory[estimatedService.category].dates.push(dateKey);

      // Daily breakdown
      if (!usageBreakdown.dailyUsage[dateKey]) {
        usageBreakdown.dailyUsage[dateKey] = {
          amount: 0,
          estimatedServices: [],
          possibleCauses: [],
        };
      }

      usageBreakdown.dailyUsage[dateKey].amount += usageAmount;
      if (!usageBreakdown.dailyUsage[dateKey].estimatedServices.includes(estimatedService.service)) {
        usageBreakdown.dailyUsage[dateKey].estimatedServices.push(estimatedService.service);
      }
      usageBreakdown.dailyUsage[dateKey].possibleCauses = [
        ...new Set([...usageBreakdown.dailyUsage[dateKey].possibleCauses, ...possibleCauses])
      ];

      // Detailed transaction info
      usageBreakdown.detailedTransactions.push({
        id: transaction.id,
        date: dateKey,
        amount: usageAmount,
        estimatedService: estimatedService.service,
        possibleCauses,
        correlatedActivity,
      });
    }

    return NextResponse.json({
      success: true,
      data: usageBreakdown,
    });
  } catch (error) {
    console.error('Error fetching usage breakdown:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch usage breakdown' },
      { status: 500 }
    );
  }
}

function estimateServiceFromUsage(
  amount: number, 
  date: Date, 
  events: Stripe.Event[], 
  invoices: Stripe.Invoice[]
): { service: string; category: string; description: string } {
  
  // Check for invoice-related activity on the same day
  const dayEvents = events.filter(event => {
    const eventDate = new Date(event.created * 1000);
    return eventDate.toDateString() === date.toDateString();
  });

  const invoiceEvents = dayEvents.filter(event => 
    event.type.includes('invoice') || event.type.includes('subscription')
  );

  // Amount-based estimation (common Stripe usage patterns)
  if (amount <= 50) { // $0.50 or less
    return {
      service: 'API Calls',
      category: 'api_usage',
      description: 'Small usage fees typically from API calls or basic platform usage'
    };
  } else if (amount <= 200) { // $0.50 - $2.00
    if (invoiceEvents.length > 0) {
      return {
        service: 'Invoicing',
        category: 'invoicing',
        description: 'Usage fees from Stripe Invoicing service'
      };
    }
    return {
      service: 'Platform Features',
      category: 'platform_features',
      description: 'Medium usage fees from various platform features'
    };
  } else if (amount <= 500) { // $2.00 - $5.00
    const subscriptionEvents = invoiceEvents.filter(e => e.type.includes('subscription'));
    if (subscriptionEvents.length > 0) {
      return {
        service: 'Subscriptions',
        category: 'subscriptions',
        description: 'Usage fees from Stripe Billing/Subscriptions'
      };
    }
    return {
      service: 'Premium Features',
      category: 'premium_features',
      description: 'Higher usage fees from premium features or high-volume usage'
    };
  } else { // Over $5.00
    return {
      service: 'High-Volume Usage',
      category: 'high_volume',
      description: 'Large usage fees from high-volume API usage or premium services'
    };
  }
}

function identifyPossibleCauses(
  amount: number, 
  date: Date, 
  events: Stripe.Event[]
): string[] {
  const causes = [];
  
  // Check for events on the same day
  const dayEvents = events.filter(event => {
    const eventDate = new Date(event.created * 1000);
    return eventDate.toDateString() === date.toDateString();
  });

  if (dayEvents.some(e => e.type.includes('invoice'))) {
    causes.push('Invoice creation or sending');
  }
  
  if (dayEvents.some(e => e.type.includes('subscription'))) {
    causes.push('Subscription management');
  }
  
  if (dayEvents.some(e => e.type.includes('payment_intent'))) {
    causes.push('Payment processing');
  }

  // Amount-based cause estimation
  if (amount <= 50) {
    causes.push('Basic API usage', 'Webhook deliveries', 'Dashboard usage');
  } else if (amount <= 200) {
    causes.push('Invoice templates', 'Email notifications', 'Reporting queries');
  } else {
    causes.push('High API volume', 'Complex billing operations', 'Premium feature usage');
  }

  return causes.length > 0 ? causes : ['General platform usage'];
}

function findCorrelatedActivity(date: Date, events: Stripe.Event[]): string[] {
  const activity: string[] = [];
  
  // Look for events within 24 hours
  const dayStart = new Date(date);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(date);
  dayEnd.setHours(23, 59, 59, 999);
  
  const dayEvents = events.filter(event => {
    const eventDate = new Date(event.created * 1000);
    return eventDate >= dayStart && eventDate <= dayEnd;
  });

  const eventCounts = dayEvents.reduce((acc, event) => {
    const type = event.type.split('.')[0]; // Get base type like 'invoice', 'subscription'
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  Object.entries(eventCounts).forEach(([type, count]) => {
    if (count > 0) {
      activity.push(`${count} ${type} event${count > 1 ? 's' : ''}`);
    }
  });

  return activity;
} 
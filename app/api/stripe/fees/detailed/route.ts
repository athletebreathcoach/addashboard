import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

// Helper function to get related charge info for a balance transaction
async function getRelatedChargeInfo(transaction: Stripe.BalanceTransaction) {
  try {
    // If it's a charge transaction, get the charge directly
    if (transaction.type === 'charge' && transaction.source) {
      const charge = await stripe.charges.retrieve(transaction.source as string, {
        expand: ['customer', 'payment_method', 'payment_intent']
      });
      
      let customerInfo = {
        name: 'Unknown',
        email: 'Unknown',
        id: null as string | null,
      };

      if (charge.customer) {
        if (typeof charge.customer === 'string') {
          try {
            const customer = await stripe.customers.retrieve(charge.customer);
            if (customer && !customer.deleted) {
              customerInfo = {
                name: (customer as Stripe.Customer).name || (customer as Stripe.Customer).email || 'Unknown',
                email: (customer as Stripe.Customer).email || 'Unknown',
                id: customer.id,
              };
            }
          } catch (e) {
            // Customer might be deleted, use charge info instead
          }
        } else if (charge.customer && !charge.customer.deleted) {
          customerInfo = {
            name: charge.customer.name || charge.customer.email || 'Unknown',
            email: charge.customer.email || 'Unknown',
            id: charge.customer.id,
          };
        }
      } else if (charge.billing_details?.name || charge.billing_details?.email) {
        customerInfo = {
          name: charge.billing_details.name || 'Unknown',
          email: charge.billing_details.email || 'Unknown',
          id: null,
        };
      }

      return {
        customer: customerInfo,
        paymentMethod: charge.payment_method_details?.type || 'unknown',
        last4: charge.payment_method_details?.card?.last4 || null,
        brand: charge.payment_method_details?.card?.brand || null,
        description: charge.description || 'Card payment',
        chargeId: charge.id,
        originalAmount: charge.amount,
      };
    }

    // For other transaction types (like stripe_fee, tax, etc.), try to find related charges
    if (transaction.source && typeof transaction.source === 'string') {
      try {
        // Try to get the source as a payment intent first
        const paymentIntent = await stripe.paymentIntents.retrieve(transaction.source, {
          expand: ['customer', 'latest_charge.payment_method_details']
        });
        
        if (paymentIntent.latest_charge && typeof paymentIntent.latest_charge !== 'string') {
          const charge = paymentIntent.latest_charge;
          let customerInfo = {
            name: 'Unknown',
            email: 'Unknown',
            id: null as string | null,
          };

          if (paymentIntent.customer) {
            if (typeof paymentIntent.customer === 'string') {
              try {
                const customer = await stripe.customers.retrieve(paymentIntent.customer);
                if (customer && !customer.deleted) {
                  customerInfo = {
                    name: (customer as Stripe.Customer).name || (customer as Stripe.Customer).email || 'Unknown',
                    email: (customer as Stripe.Customer).email || 'Unknown',
                    id: customer.id,
                  };
                }
              } catch (e) {
                // Customer might be deleted
              }
            } else if (paymentIntent.customer && !paymentIntent.customer.deleted) {
              customerInfo = {
                name: paymentIntent.customer.name || paymentIntent.customer.email || 'Unknown',
                email: paymentIntent.customer.email || 'Unknown',
                id: paymentIntent.customer.id,
              };
            }
          }

          return {
            customer: customerInfo,
            paymentMethod: charge.payment_method_details?.type || 'unknown',
            last4: charge.payment_method_details?.card?.last4 || null,
            brand: charge.payment_method_details?.card?.brand || null,
            description: paymentIntent.description || charge.description || `Fee for payment ${paymentIntent.id}`,
            chargeId: charge.id,
            originalAmount: paymentIntent.amount,
          };
        }
      } catch (e) {
        // Not a payment intent, continue
      }

      // Try as a charge
      try {
        const charge = await stripe.charges.retrieve(transaction.source, {
          expand: ['customer', 'payment_method']
        });
        
        let customerInfo = {
          name: 'Unknown',
          email: 'Unknown',
          id: null as string | null,
        };

        if (charge.customer) {
          if (typeof charge.customer === 'string') {
            try {
              const customer = await stripe.customers.retrieve(charge.customer);
              if (customer && !customer.deleted) {
                customerInfo = {
                  name: (customer as Stripe.Customer).name || (customer as Stripe.Customer).email || 'Unknown',
                  email: (customer as Stripe.Customer).email || 'Unknown',
                  id: customer.id,
                };
              }
            } catch (e) {
              // Customer might be deleted
            }
          } else if (charge.customer && !charge.customer.deleted) {
            customerInfo = {
              name: charge.customer.name || charge.customer.email || 'Unknown',
              email: charge.customer.email || 'Unknown',
              id: charge.customer.id,
            };
          }
        } else if (charge.billing_details?.name || charge.billing_details?.email) {
          customerInfo = {
            name: charge.billing_details.name || 'Unknown',
            email: charge.billing_details.email || 'Unknown',
            id: null,
          };
        }

        return {
          customer: customerInfo,
          paymentMethod: charge.payment_method_details?.type || 'unknown',
          last4: charge.payment_method_details?.card?.last4 || null,
          brand: charge.payment_method_details?.card?.brand || null,
          description: charge.description || `${transaction.type} for charge`,
          chargeId: charge.id,
          originalAmount: charge.amount,
        };
      } catch (e) {
        // Not a charge either
      }
    }

    // For usage fees and other system transactions, try to get better descriptions
    if (transaction.description?.includes('Usage Fee')) {
      return {
        customer: { name: 'Stripe Platform Usage', email: 'System generated', id: null },
        paymentMethod: 'platform_usage',
        last4: null,
        brand: null,
        description: transaction.description,
        chargeId: null,
        originalAmount: Math.abs(transaction.amount),
      };
    }

    return {
      customer: { name: 'Unknown', email: 'Unknown', id: null },
      paymentMethod: 'unknown',
      last4: null,
      brand: null,
      description: transaction.description || `${transaction.type} transaction`,
      chargeId: null,
      originalAmount: transaction.amount,
    };
  } catch (error) {
    return {
      customer: { name: 'Unknown', email: 'Unknown', id: null },
      paymentMethod: 'unknown',
      last4: null,
      brand: null,
      description: transaction.description || `${transaction.type} transaction`,
      chargeId: null,
      originalAmount: transaction.amount,
    };
  }
}

// Helper function to find the payout for a transaction
async function findPayoutForTransaction(transaction: Stripe.BalanceTransaction, recentPayouts: Stripe.Payout[]) {
  // Check if transaction has direct payout reference
  if ('payout' in transaction && transaction.payout && transaction.payout !== 'pending') {
    try {
      const payout = await stripe.payouts.retrieve(transaction.payout as string);
      return {
        id: payout.id,
        amount: payout.amount,
        arrival_date: payout.arrival_date,
        status: payout.status,
        method: payout.method,
        type: payout.type,
        source: 'direct'
      };
    } catch (e) {
      // Continue to search method
    }
  }

  // Find payout by matching transaction timing and amounts
  const transactionDate = new Date(transaction.created * 1000);
  
  for (const payout of recentPayouts) {
    const payoutDate = new Date(payout.created * 1000);
    const arrivalDate = new Date(payout.arrival_date * 1000);
    
    // Check if transaction falls within the payout period
    // Typically payouts include transactions from 1-7 days before
    const timeDiff = payoutDate.getTime() - transactionDate.getTime();
    const daysDiff = timeDiff / (1000 * 60 * 60 * 24);
    
    if (daysDiff >= 0 && daysDiff <= 7) {
      return {
        id: payout.id,
        amount: payout.amount,
        arrival_date: payout.arrival_date,
        status: payout.status,
        method: payout.method,
        type: payout.type,
        source: 'estimated_by_timing'
      };
    }
  }

  return null;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '100');
    const days = parseInt(searchParams.get('days') || '30');
    
    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    // Get balance transactions for detailed fee analysis
    const balanceTransactions = await stripe.balanceTransactions.list({
      limit,
      created: {
        gte: Math.floor(startDate.getTime() / 1000),
        lte: Math.floor(endDate.getTime() / 1000),
      },
    });

    // Get recent payouts to help match transactions
    const recentPayouts = await stripe.payouts.list({
      limit: 50,
      created: {
        gte: Math.floor(startDate.getTime() / 1000) - (7 * 24 * 60 * 60), // Go back 7 extra days
      },
    });

    // Detailed fee analysis
    const feeAnalysis = {
      totalTransactions: 0,
      totalGross: 0,
      totalFees: 0,
      totalNet: 0,
      feesByType: {} as Record<string, {
        amount: number,
        count: number,
        description: string,
        averagePerTransaction: number,
      }>,
      feesByDate: {} as Record<string, {
        gross: number,
        fees: number,
        net: number,
        transactionCount: number,
        transactions: Array<{
          id: string,
          amount: number,
          fee: number,
          net: number,
          type: string,
          description: string,
          created: number,
          customer: {
            name: string,
            email: string,
            id: string | null,
          },
          paymentMethod: string,
          last4: string | null,
          brand: string | null,
          payout: {
            id: string,
            amount: number,
            arrival_date: number,
            status: string,
            method: string,
            type: string,
            source: string,
          } | null,
          feeDetails: Array<{
            type: string,
            amount: number,
            currency: string,
            description: string,
          }>,
          relatedChargeId: string | null,
          originalAmount: number,
        }>
      }>,
      transactionTypes: {} as Record<string, {
        count: number,
        totalFees: number,
        totalGross: number,
        averageFeePercentage: number,
      }>,
      detailedTransactions: [] as Array<{
        id: string,
        created: number,
        amount: number,
        fee: number,
        net: number,
        type: string,
        description: string,
        feeDetails: Array<{
          type: string,
          amount: number,
          currency: string,
          description: string,
        }>,
        feePercentage: number,
        source: string,
        customer: {
          name: string,
          email: string,
          id: string | null,
        },
        paymentMethod: string,
        last4: string | null,
        brand: string | null,
        payout: {
          id: string,
          amount: number,
          arrival_date: number,
          status: string,
          method: string,
          type: string,
          source: string,
        } | null,
        relatedChargeId: string | null,
        originalAmount: number,
      }>,
    };

    // Process transactions and gather additional data
    for (const transaction of balanceTransactions.data) {
      feeAnalysis.totalTransactions++;
      feeAnalysis.totalGross += transaction.amount;
      feeAnalysis.totalFees += transaction.fee;
      feeAnalysis.totalNet += transaction.net;

      // Get related charge info and payout info
      const relatedInfo = await getRelatedChargeInfo(transaction);
      const payoutInfo = await findPayoutForTransaction(transaction, recentPayouts.data);

      // Check if this is a usage fee transaction
      const isUsageFee = transaction.description && 
                        transaction.description.includes('Usage Fee') && 
                        transaction.amount < 0;

      if (isUsageFee) {
        const usageFeeAmount = Math.abs(transaction.amount);
        if (!feeAnalysis.feesByType['usage_fee']) {
          feeAnalysis.feesByType['usage_fee'] = {
            amount: 0,
            count: 0,
            description: 'Stripe platform usage fees',
            averagePerTransaction: 0,
          };
        }
        feeAnalysis.feesByType['usage_fee'].amount += usageFeeAmount;
        feeAnalysis.feesByType['usage_fee'].count++;
      }

      // Fee breakdown by type
      transaction.fee_details.forEach(feeDetail => {
        if (!feeAnalysis.feesByType[feeDetail.type]) {
          feeAnalysis.feesByType[feeDetail.type] = {
            amount: 0,
            count: 0,
            description: feeDetail.description || 'No description',
            averagePerTransaction: 0,
          };
        }
        feeAnalysis.feesByType[feeDetail.type].amount += feeDetail.amount;
        feeAnalysis.feesByType[feeDetail.type].count++;
      });

      // Daily fee breakdown with detailed transaction info
      const dateKey = new Date(transaction.created * 1000).toISOString().split('T')[0];
      if (!feeAnalysis.feesByDate[dateKey]) {
        feeAnalysis.feesByDate[dateKey] = {
          gross: 0,
          fees: 0,
          net: 0,
          transactionCount: 0,
          transactions: [],
        };
      }
      feeAnalysis.feesByDate[dateKey].gross += transaction.amount;
      feeAnalysis.feesByDate[dateKey].fees += transaction.fee;
      feeAnalysis.feesByDate[dateKey].net += transaction.net;
      feeAnalysis.feesByDate[dateKey].transactionCount++;
      
      // Add detailed transaction to the date
      feeAnalysis.feesByDate[dateKey].transactions.push({
        id: transaction.id,
        amount: transaction.amount,
        fee: transaction.fee,
        net: transaction.net,
        type: transaction.type,
        description: relatedInfo.description,
        created: transaction.created,
        customer: relatedInfo.customer,
        paymentMethod: relatedInfo.paymentMethod,
        last4: relatedInfo.last4,
        brand: relatedInfo.brand,
        payout: payoutInfo,
        feeDetails: transaction.fee_details.map(detail => ({
          type: detail.type,
          amount: detail.amount,
          currency: detail.currency,
          description: detail.description || 'No description',
        })),
        relatedChargeId: relatedInfo.chargeId,
        originalAmount: relatedInfo.originalAmount,
      });

      // Transaction type analysis
      if (!feeAnalysis.transactionTypes[transaction.type]) {
        feeAnalysis.transactionTypes[transaction.type] = {
          count: 0,
          totalFees: 0,
          totalGross: 0,
          averageFeePercentage: 0,
        };
      }
      feeAnalysis.transactionTypes[transaction.type].count++;
      feeAnalysis.transactionTypes[transaction.type].totalFees += transaction.fee;
      feeAnalysis.transactionTypes[transaction.type].totalGross += transaction.amount;

      // Detailed transaction info
      const feePercentage = transaction.amount > 0 ? (transaction.fee / transaction.amount * 100) : 0;
      feeAnalysis.detailedTransactions.push({
        id: transaction.id,
        created: transaction.created,
        amount: transaction.amount,
        fee: transaction.fee,
        net: transaction.net,
        type: transaction.type,
        description: relatedInfo.description,
        feeDetails: transaction.fee_details.map(detail => ({
          type: detail.type,
          amount: detail.amount,
          currency: detail.currency,
          description: detail.description || 'No description',
        })),
        feePercentage,
        source: typeof transaction.source === 'string' ? transaction.source : 'Card Payment',
        customer: relatedInfo.customer,
        paymentMethod: relatedInfo.paymentMethod,
        last4: relatedInfo.last4,
        brand: relatedInfo.brand,
        payout: payoutInfo,
        relatedChargeId: relatedInfo.chargeId,
        originalAmount: relatedInfo.originalAmount,
      });
    }

    // Calculate averages
    Object.keys(feeAnalysis.feesByType).forEach(type => {
      const feeType = feeAnalysis.feesByType[type];
      feeType.averagePerTransaction = feeType.amount / feeType.count;
    });

    Object.keys(feeAnalysis.transactionTypes).forEach(type => {
      const transactionType = feeAnalysis.transactionTypes[type];
      transactionType.averageFeePercentage = transactionType.totalGross > 0 
        ? (transactionType.totalFees / transactionType.totalGross * 100) 
        : 0;
    });

    // Sort transactions by date (newest first)
    feeAnalysis.detailedTransactions.sort((a, b) => b.created - a.created);

    // Sort transactions within each date
    Object.keys(feeAnalysis.feesByDate).forEach(date => {
      feeAnalysis.feesByDate[date].transactions.sort((a, b) => b.created - a.created);
    });

    // Calculate total fees including usage fees
    const totalAllFees = Object.values(feeAnalysis.feesByType).reduce((sum, fee) => sum + fee.amount, 0);

    return NextResponse.json({
      success: true,
      data: {
        summary: {
          totalTransactions: feeAnalysis.totalTransactions,
          totalGross: feeAnalysis.totalGross,
          totalFees: totalAllFees,
          totalNet: feeAnalysis.totalNet,
          averageFeePercentage: feeAnalysis.totalGross > 0 
            ? (totalAllFees / feeAnalysis.totalGross * 100) 
            : 0,
          averageFeePerTransaction: feeAnalysis.totalTransactions > 0 
            ? (totalAllFees / feeAnalysis.totalTransactions) 
            : 0,
          dateRange: {
            start: startDate.toISOString(),
            end: endDate.toISOString(),
            days,
          },
        },
        feesByType: feeAnalysis.feesByType,
        feesByDate: feeAnalysis.feesByDate,
        transactionTypes: feeAnalysis.transactionTypes,
        detailedTransactions: feeAnalysis.detailedTransactions,
      },
    });
  } catch (error) {
    console.error('Error fetching detailed fees:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch detailed fees' },
      { status: 500 }
    );
  }
} 
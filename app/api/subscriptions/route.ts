import { NextRequest, NextResponse } from 'next/server';
import { Database } from '../../lib/database';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    
    let subscriptions = await Database.getSubscriptions();
    
    // Filter by status if provided
    if (status && status !== 'all') {
      subscriptions = subscriptions.filter(sub => sub.status === status);
    }

    // Enrich with customer and price data from Stripe
    const customers = await stripe.customers.list({ limit: 1000 });
    const prices = await stripe.prices.list({ limit: 1000, active: true });
    const products = await stripe.products.list({ limit: 1000, active: true });
    
    const enrichedSubscriptions = subscriptions.map(subscription => {
      const customer = customers.data.find(c => c.id === subscription.customer_id);
      const enrichedItems = subscription.items.map(item => {
        const price = prices.data.find(p => p.id === item.price_id);
        const product = products.data.find(prod => prod.id === price?.product);
        return {
          ...item,
          price,
          product,
        };
      });
      
      return {
        ...subscription,
        customer: customer ? {
          id: customer.id,
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          created: customer.created,
        } : null,
        items: enrichedItems,
      };
    });

    return NextResponse.json({
      success: true,
      data: enrichedSubscriptions,
    });
  } catch (error) {
    console.error('Error fetching subscriptions:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch subscriptions' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customer_id, price_id, quantity = 1, metadata } = body;

    if (!customer_id || !price_id) {
      return NextResponse.json(
        { success: false, error: 'Customer ID and price ID are required' },
        { status: 400 }
      );
    }

    // Verify customer and price exist in Stripe
    try {
      await stripe.customers.retrieve(customer_id);
    } catch (error) {
      return NextResponse.json(
        { success: false, error: 'Customer not found in Stripe' },
        { status: 404 }
      );
    }

    try {
      await stripe.prices.retrieve(price_id);
    } catch (error) {
      return NextResponse.json(
        { success: false, error: 'Price not found in Stripe' },
        { status: 404 }
      );
    }

    // Get the price to calculate billing period
    const price = await stripe.prices.retrieve(price_id);
    
    const now = Math.floor(Date.now() / 1000);
    let current_period_end = now;
    
    // Calculate billing period based on recurring interval
    if (price.recurring) {
      const { interval, interval_count } = price.recurring;
      const intervalInSeconds = {
        day: 24 * 60 * 60,
        week: 7 * 24 * 60 * 60,
        month: 30 * 24 * 60 * 60, // Approximate
        year: 365 * 24 * 60 * 60, // Approximate
      }[interval] * interval_count;
      
      current_period_end = now + intervalInSeconds;
    }

    const subscription = await Database.createSubscription({
      customer_id,
      status: 'active',
      current_period_start: now,
      current_period_end,
      items: [{
        id: `item_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        price_id,
        quantity,
      }],
      metadata,
    });

    return NextResponse.json({
      success: true,
      data: subscription,
    });
  } catch (error) {
    console.error('Error creating subscription:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create subscription' },
      { status: 500 }
    );
  }
} 
import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '10');
    const startingAfter = searchParams.get('starting_after') || undefined;
    const status = searchParams.get('status') || undefined;

    const subscriptions = await stripe.subscriptions.list({
      limit,
      starting_after: startingAfter,
      status: status as any,
      expand: ['data.customer', 'data.items.data.price'],
    });

    return NextResponse.json({
      success: true,
      data: subscriptions.data.map(subscription => ({
        id: subscription.id,
        customer: subscription.customer,
        status: subscription.status,
        current_period_start: (subscription as any).current_period_start || subscription.created,
        current_period_end: (subscription as any).current_period_end || subscription.created,
        created: subscription.created,
        items: subscription.items.data.map(item => ({
          id: item.id,
          price: item.price,
          quantity: item.quantity,
        })),
        metadata: subscription.metadata,
        cancel_at_period_end: subscription.cancel_at_period_end,
        canceled_at: subscription.canceled_at,
        trial_start: subscription.trial_start,
        trial_end: subscription.trial_end,
      })),
      has_more: subscriptions.has_more,
    });
  } catch (error) {
    console.error('Error fetching subscriptions:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch subscriptions',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
} 
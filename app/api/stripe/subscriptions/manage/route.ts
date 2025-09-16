import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, subscriptionId, customerId, priceId, quantity = 1, metadata = {} } = body;

    switch (action) {
      case 'create':
        const subscription = await stripe.subscriptions.create({
          customer: customerId,
          items: [{ price: priceId, quantity }],
          metadata,
        });
        return NextResponse.json({ success: true, data: subscription });

      case 'update':
        const updatedSubscription = await stripe.subscriptions.update(subscriptionId, {
          items: [{ price: priceId, quantity }],
          metadata,
        });
        return NextResponse.json({ success: true, data: updatedSubscription });

      case 'cancel':
        const canceledSubscription = await stripe.subscriptions.cancel(subscriptionId);
        return NextResponse.json({ success: true, data: canceledSubscription });

      case 'reactivate':
        const reactivatedSubscription = await stripe.subscriptions.update(subscriptionId, {
          cancel_at_period_end: false,
        });
        return NextResponse.json({ success: true, data: reactivatedSubscription });

      default:
        return NextResponse.json(
          { success: false, error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Error managing subscription:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to manage subscription' },
      { status: 500 }
    );
  }
} 
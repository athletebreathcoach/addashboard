import { NextResponse } from 'next/server';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function GET() {
  try {
    const balance = await stripe.balance.retrieve();

    return NextResponse.json({
      success: true,
      data: {
        available: balance.available,
        pending: balance.pending,
        instant_available: balance.instant_available,
      },
    });
  } catch (error) {
    console.error('Error fetching balance:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch balance' },
      { status: 500 }
    );
  }
} 
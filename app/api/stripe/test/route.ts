import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

export async function GET(request: NextRequest) {
  try {
    // Check if environment variable is set
    if (!process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'STRIPE_SECRET_KEY environment variable is not set',
          hasKey: false
        },
        { status: 500 }
      );
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

    // Test the connection by fetching account info
    const account = await stripe.accounts.retrieve();

    return NextResponse.json({
      success: true,
      hasKey: true,
      accountId: account.id,
      accountType: account.type,
      message: 'Stripe connection successful'
    });
  } catch (error) {
    console.error('Stripe test error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Stripe connection failed',
        details: error instanceof Error ? error.message : 'Unknown error',
        hasKey: !!process.env.STRIPE_SECRET_KEY
      },
      { status: 500 }
    );
  }
} 
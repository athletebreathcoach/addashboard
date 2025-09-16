import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '10');
    const startingAfter = searchParams.get('starting_after') || undefined;

    const charges = await stripe.charges.list({
      limit,
      starting_after: startingAfter,
      expand: ['data.balance_transaction'],
    });

    return NextResponse.json({
      success: true,
      data: charges.data.map(charge => ({
        id: charge.id,
        amount: charge.amount,
        currency: charge.currency,
        created: charge.created,
        description: charge.description,
        status: charge.status,
        customer: charge.customer,
        balance_transaction: charge.balance_transaction,
        receipt_url: charge.receipt_url,
        fee: charge.balance_transaction ? (charge.balance_transaction as Stripe.BalanceTransaction).fee : null,
        fee_details: charge.balance_transaction ? (charge.balance_transaction as Stripe.BalanceTransaction).fee_details : null,
        net: charge.balance_transaction ? (charge.balance_transaction as Stripe.BalanceTransaction).net : null,
      })),
      has_more: charges.has_more,
    });
  } catch (error) {
    console.error('Error fetching charges:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch charges' },
      { status: 500 }
    );
  }
} 
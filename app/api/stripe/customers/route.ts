import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '10');
    const startingAfter = searchParams.get('starting_after') || undefined;

    const customers = await stripe.customers.list({
      limit,
      starting_after: startingAfter,
    });

    return NextResponse.json({
      success: true,
      data: customers.data.map(customer => ({
        id: customer.id,
        email: customer.email,
        name: customer.name,
        created: customer.created,
        metadata: customer.metadata,
        phone: customer.phone,
        description: customer.description,
        default_source: customer.default_source,
        invoice_settings: customer.invoice_settings,
      })),
      has_more: customers.has_more,
    });
  } catch (error) {
    console.error('Error fetching customers:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch customers' },
      { status: 500 }
    );
  }
} 
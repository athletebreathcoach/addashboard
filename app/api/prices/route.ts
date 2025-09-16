import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      product_id, 
      nickname, 
      unit_amount, 
      currency = 'usd', 
      recurring,
      active = true 
    } = body;

    if (!product_id || !nickname || !unit_amount) {
      return NextResponse.json(
        { success: false, error: 'Product ID, nickname, and unit amount are required' },
        { status: 400 }
      );
    }

    const price = await stripe.prices.create({
      product: product_id,
      nickname,
      unit_amount,
      currency,
      recurring,
      active,
    });

    return NextResponse.json({
      success: true,
      data: {
        id: price.id,
        product_id: price.product as string,
        nickname: price.nickname,
        unit_amount: price.unit_amount,
        currency: price.currency,
        recurring: price.recurring,
        active: price.active,
        created: price.created,
      },
    });
  } catch (error) {
    console.error('Error creating price:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create price' },
      { status: 500 }
    );
  }
} 
import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50');
    const active = searchParams.get('active') !== 'false'; // Default to active products

    const products = await stripe.products.list({
      limit,
      active,
      expand: ['data.default_price'],
    });

    // Also fetch all prices for these products
    const prices = await stripe.prices.list({
      limit: 100,
      active: true,
    });

    return NextResponse.json({
      success: true,
      data: {
        products: products.data.map(product => ({
          id: product.id,
          name: product.name,
          description: product.description,
          metadata: product.metadata,
          default_price: product.default_price,
        })),
        prices: prices.data.map(price => ({
          id: price.id,
          product: price.product,
          unit_amount: price.unit_amount,
          currency: price.currency,
          recurring: price.recurring,
          nickname: price.nickname,
        })),
      },
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
} 
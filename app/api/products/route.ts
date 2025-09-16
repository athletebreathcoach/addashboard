import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '100');
    const startingAfter = searchParams.get('starting_after') || undefined;

    // Fetch products
    const products = await stripe.products.list({
      limit,
      starting_after: startingAfter,
      active: true,
    });

    // Fetch prices for all products
    const prices = await stripe.prices.list({
      limit: 1000, // Get all prices
      active: true,
    });

    return NextResponse.json({
      success: true,
      data: {
        products: products.data.map(product => ({
          id: product.id,
          name: product.name,
          description: product.description,
          active: product.active,
          created: product.created,
          updated: product.updated,
          metadata: product.metadata,
        })),
        prices: prices.data.map(price => ({
          id: price.id,
          product_id: price.product as string,
          nickname: price.nickname,
          unit_amount: price.unit_amount,
          currency: price.currency,
          recurring: price.recurring,
          active: price.active,
          created: price.created,
        })),
      },
      has_more: products.has_more,
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, active = true, metadata } = body;

    if (!name) {
      return NextResponse.json(
        { success: false, error: 'Product name is required' },
        { status: 400 }
      );
    }

    const product = await stripe.products.create({
      name,
      description,
      active,
      metadata,
    });

    return NextResponse.json({
      success: true,
      data: {
        id: product.id,
        name: product.name,
        description: product.description,
        active: product.active,
        created: product.created,
        updated: product.updated,
        metadata: product.metadata,
      },
    });
  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create product' },
      { status: 500 }
    );
  }
} 
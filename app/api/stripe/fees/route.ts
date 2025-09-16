import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '100');
    
    // Get recent balance transactions to calculate fees
    const balanceTransactions = await stripe.balanceTransactions.list({
      limit,
      type: 'charge',
    });

    // Calculate total fees and breakdown
    const feeBreakdown = balanceTransactions.data.reduce((acc, transaction) => {
      acc.totalFees += transaction.fee;
      acc.totalNet += transaction.net;
      acc.totalGross += transaction.amount;
      
      transaction.fee_details.forEach(detail => {
        if (!acc.feeTypes[detail.type]) {
          acc.feeTypes[detail.type] = 0;
        }
        acc.feeTypes[detail.type] += detail.amount;
      });
      
      return acc;
    }, {
      totalFees: 0,
      totalNet: 0,
      totalGross: 0,
      feeTypes: {} as Record<string, number>
    });

    return NextResponse.json({
      success: true,
      data: {
        summary: {
          totalFees: feeBreakdown.totalFees,
          totalNet: feeBreakdown.totalNet,
          totalGross: feeBreakdown.totalGross,
          feePercentage: feeBreakdown.totalGross > 0 ? (feeBreakdown.totalFees / feeBreakdown.totalGross * 100) : 0,
        },
        feeBreakdown: feeBreakdown.feeTypes,
        transactions: balanceTransactions.data.map(transaction => ({
          id: transaction.id,
          amount: transaction.amount,
          fee: transaction.fee,
          net: transaction.net,
          created: transaction.created,
          description: transaction.description,
          fee_details: transaction.fee_details,
          source: transaction.source,
        })),
      },
    });
  } catch (error) {
    console.error('Error fetching fees:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch fees' },
      { status: 500 }
    );
  }
} 
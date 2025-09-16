import { NextResponse } from 'next/server';
import { Database } from '../../../lib/database';

export async function PUT(request: Request, { params }: any) {
  try {
    const body = await request.json();
    const { action } = body;

    switch (action) {
      case 'cancel':
        const canceledSubscription = await Database.cancelSubscription(params.id);
        if (!canceledSubscription) {
          return NextResponse.json(
            { success: false, error: 'Subscription not found' },
            { status: 404 }
          );
        }
        return NextResponse.json({ success: true, data: canceledSubscription });

      case 'reactivate':
        const reactivatedSubscription = await Database.updateSubscription(params.id, {
          status: 'active',
          canceled_at: undefined,
        });
        if (!reactivatedSubscription) {
          return NextResponse.json(
            { success: false, error: 'Subscription not found' },
            { status: 404 }
          );
        }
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
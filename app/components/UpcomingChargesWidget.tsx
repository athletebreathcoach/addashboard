'use client';

import { useState, useEffect } from 'react';

interface Subscription {
  id: string;
  customer: any;
  status: string;
  current_period_start: number;
  current_period_end: number;
  created: number;
  items: Array<{
    id: string;
    price: any;
    quantity: number;
  }>;
  metadata: Record<string, string>;
  cancel_at_period_end: boolean;
  canceled_at: number | null;
  trial_start: number | null;
  trial_end: number | null;
}

interface UpcomingCharge {
  date: Date;
  subscriptions: Subscription[];
  totalAmount: number;
  currency: string;
}

export default function UpcomingChargesWidget() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [upcomingCharges, setUpcomingCharges] = useState<UpcomingCharge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSubscriptions();
  }, []);

  useEffect(() => {
    if (subscriptions.length > 0) {
      calculateUpcomingCharges();
    }
  }, [subscriptions]);

  const fetchSubscriptions = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/stripe/subscriptions');
      const data = await response.json();
      
      if (data.success) {
        setSubscriptions(data.data);
      }
    } catch (err) {
      console.error('Error fetching subscriptions:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateUpcomingCharges = () => {
    const charges = new Map<string, UpcomingCharge>();
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    subscriptions.forEach(subscription => {
      if (subscription.status === 'active') {
        const nextChargeDate = new Date(subscription.current_period_end * 1000);
        
        // Only show charges in the next 30 days
        if (nextChargeDate >= now && nextChargeDate <= thirtyDaysFromNow) {
          const dateKey = nextChargeDate.toISOString().split('T')[0];
          
          if (!charges.has(dateKey)) {
            charges.set(dateKey, {
              date: nextChargeDate,
              subscriptions: [],
              totalAmount: 0,
              currency: 'usd'
            });
          }
          
          const charge = charges.get(dateKey)!;
          charge.subscriptions.push(subscription);
          
          subscription.items.forEach(item => {
            charge.totalAmount += (item.price?.unit_amount || 0) * item.quantity;
            charge.currency = item.price?.currency || 'usd';
          });
        }
      }
    });

    const sortedCharges = Array.from(charges.values()).sort((a, b) => a.date.getTime() - b.date.getTime());
    setUpcomingCharges(sortedCharges.slice(0, 5)); // Show next 5 charges
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amount / 100);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      weekday: 'short'
    });
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-white/10 rounded-2xl w-1/3 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-white/10 rounded-2xl"></div>
            <div className="h-4 bg-white/10 rounded-2xl"></div>
            <div className="h-4 bg-white/10 rounded-2xl"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold text-white gradient-text flex items-center">
          <span className="text-lg mr-2 filter drop-shadow-lg">📅</span>
          Upcoming Charges
        </h3>
        <a
          href="/calendar"
          className="text-xs transition-colors font-medium"
          style={{color: 'var(--accent)'}}
        >
          View Full Calendar →
        </a>
      </div>

      {upcomingCharges.length === 0 ? (
        <div className="text-center py-6">
          <p className="text-gray-400 text-xs">
            No upcoming charges in the next 30 days
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {upcomingCharges.map((charge, index) => (
            <div
              key={index}
              className="glass border border-white/20 rounded-2xl p-4 transition-all group"
              style={{borderColor: 'color-mix(in srgb, var(--primary) 25%, transparent)'}}
            >
              <div className="flex justify-between items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-white text-sm sm:text-base mb-1 truncate">
                    {formatDate(charge.date)}
                  </div>
                  <div className="text-xs" style={{color: 'var(--accent)'}}>
                    {charge.subscriptions.length} subscription{charge.subscriptions.length > 1 ? 's' : ''}
                  </div>
                  <div className="text-xs text-gray-400 truncate">
                    {charge.subscriptions.map(s => s.customer?.name).join(', ')}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="font-bold text-lg sm:text-xl group-hover:scale-110 transition-transform break-words leading-tight" style={{background: 'linear-gradient(90deg, #9bbd90, #3a5a40)', WebkitBackgroundClip: 'text', color: 'transparent'}}>
                    {formatCurrency(charge.totalAmount, charge.currency)}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 pt-4 border-t border-white/10">
        <div className="flex justify-between text-xs">
          <span className="text-gray-400">
            Total Active: <span className="text-white font-semibold">{subscriptions.filter(s => s.status === 'active').length}</span>
          </span>
          <span className="text-gray-400">
            Next 30 days
          </span>
        </div>
      </div>
    </div>
  );
} 
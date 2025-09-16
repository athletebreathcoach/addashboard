'use client';

import { useEffect, useState } from 'react';

interface Charge {
  id: string;
  amount: number;
  currency: string;
  created: number;
  description: string;
  status: string;
  customer: string | null;
  receipt_url: string | null;
  fee: number | null;
  net: number | null;
  fee_details: Array<{
    type: string;
    amount: number;
    currency: string;
    description: string;
  }> | null;
}

export default function StripeChargesList() {
  const [charges, setCharges] = useState<Charge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCharges();
  }, []);

  const fetchCharges = async () => {
    try {
      const response = await fetch('/api/stripe/charges?limit=20');
      const result = await response.json();
      
      if (result.success) {
        setCharges(result.data);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to fetch charges');
    } finally {
      setLoading(false);
    }
  };

  const formatAmount = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amount / 100);
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'succeeded':
        return 'text-green-600 bg-green-100 dark:text-green-400 dark:bg-green-900';
      case 'pending':
        return 'text-yellow-600 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900';
      case 'failed':
        return 'text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-900';
      default:
        return 'text-gray-600 bg-gray-100 dark:text-gray-400 dark:bg-gray-700';
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <h2 className="text-xl font-bold text-white mb-4 gradient-text">Recent Charges</h2>
        <div className="animate-pulse space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="border-b border-white/10 pb-4">
              <div className="h-4 bg-white/10 rounded-2xl mb-2"></div>
              <div className="h-3 bg-white/10 rounded-2xl mb-1"></div>
              <div className="h-3 bg-white/10 rounded-2xl"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <h2 className="text-xl font-bold text-white mb-4 gradient-text">Recent Charges</h2>
        <p className="text-red-400 mb-4 text-sm">Error: {error}</p>
        <button 
          onClick={fetchCharges}
          className="px-4 py-2 text-white rounded-2xl transition-all glow text-sm"
          style={{background: 'var(--gradient-2)'}}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="p-6">
      <h2 className="text-xl font-bold text-white mb-4 gradient-text">Recent Charges</h2>
      
      {charges.length === 0 ? (
        <p className="text-gray-400 text-sm">No charges found.</p>
      ) : (
        <div className="space-y-3">
          {charges.map((charge) => (
            <div key={charge.id} className="glass border border-white/20 rounded-2xl p-4 transition-all" style={{borderColor: 'color-mix(in srgb, var(--primary) 25%, transparent)'}}>
              <div className="flex justify-between items-start mb-2 gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className="font-bold text-lg sm:text-xl text-white break-words">
                      {formatAmount(charge.amount, charge.currency)}
                    </span>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium flex-shrink-0 ${getStatusColor(charge.status).replace('dark:text-green-400 dark:bg-green-900', 'text-green-400 bg-green-900/30').replace('dark:text-yellow-400 dark:bg-yellow-900', 'text-yellow-400 bg-yellow-900/30').replace('dark:text-red-400 dark:bg-red-900', 'text-red-400 bg-red-900/30').replace('dark:text-gray-400 dark:bg-gray-700', 'text-gray-400 bg-gray-700/30')}`}>
                      {charge.status}
                    </span>
                  </div>
                  <p className="text-sm text-gray-300 mb-1 truncate">
                    {charge.description || 'No description'}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {formatDate(charge.created)} • ID: {charge.id}
                  </p>
                </div>
                
                {charge.fee !== null && (
                  <div className="text-right text-sm flex-shrink-0">
                    <div className="text-red-400 font-semibold text-xs sm:text-sm">
                      Fee: -{formatAmount(charge.fee, charge.currency)}
                    </div>
                    {charge.net !== null && (
                      <div className="text-green-400 font-semibold text-xs sm:text-sm">
                        Net: {formatAmount(charge.net, charge.currency)}
                      </div>
                    )}
                  </div>
                )}
              </div>
              
              {charge.receipt_url && (
                <a 
                  href={charge.receipt_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors text-xs font-medium mt-2 inline-block"
                  style={{color: 'var(--accent)'}}
                >
                  View Receipt →
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
} 
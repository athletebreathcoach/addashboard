'use client';

import { useEffect, useState } from 'react';

interface BalanceData {
  available: Array<{ amount: number; currency: string }>;
  pending: Array<{ amount: number; currency: string }>;
  instant_available?: Array<{ amount: number; currency: string }>;
}

export default function StripeBalanceCard() {
  const [balance, setBalance] = useState<BalanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchBalance();
  }, []);

  const fetchBalance = async () => {
    try {
      const response = await fetch('/api/stripe/balance');
      const result = await response.json();
      
      if (result.success) {
        setBalance(result.data);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to fetch balance');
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

  if (loading) {
    return (
      <div className="p-6">
        <h2 className="text-xl font-bold text-[var(--foreground)] mb-4 gradient-text">Account Balance</h2>
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-[var(--muted)]/20 rounded-2xl"></div>
          <div className="h-6 bg-[var(--muted)]/20 rounded-2xl"></div>
          <div className="h-6 bg-[var(--muted)]/20 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <h2 className="text-xl font-bold text-[var(--foreground)] mb-4 gradient-text">Account Balance</h2>
        <p className="text-red-400 mb-4 text-sm">Error: {error}</p>
        <button 
          onClick={fetchBalance}
          className="px-4 py-2 text-[var(--primary-foreground)] rounded-2xl transition-all glow text-sm"
          style={{background: 'var(--gradient-2)'}}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="p-6">
      <h2 className="text-xl font-bold text-[var(--foreground)] mb-4 gradient-text">Account Balance</h2>
      
      <div className="space-y-4">
        {balance?.available && balance.available.length > 0 && (
          <div className="glass border border-green-400/20 rounded-2xl p-4 hover:border-green-400/40 transition-all">
            <h3 className="text-base font-semibold text-green-400 mb-2 flex items-center">
              <div className="w-2 h-2 bg-green-400 rounded-full mr-2 pulse-soft"></div>
              Available Balance
            </h3>
            {balance.available.map((bal, index) => (
              <div key={index} className="text-lg sm:text-xl lg:text-2xl font-bold bg-gradient-to-r from-green-400 to-green-300 bg-clip-text text-transparent break-words leading-tight">
                {formatAmount(bal.amount, bal.currency)}
              </div>
            ))}
          </div>
        )}

        {balance?.pending && balance.pending.length > 0 && (
          <div className="glass border border-yellow-400/20 rounded-2xl p-4 hover:border-yellow-400/40 transition-all">
            <h3 className="text-base font-semibold text-yellow-400 mb-2 flex items-center">
              <div className="w-2 h-2 bg-yellow-400 rounded-full mr-2 pulse-soft"></div>
              Pending Balance
            </h3>
            {balance.pending.map((bal, index) => (
              <div key={index} className="text-base sm:text-lg font-bold text-[var(--foreground)] break-words leading-tight">
                {formatAmount(bal.amount, bal.currency)}
              </div>
            ))}
          </div>
        )}

        {balance?.instant_available && balance.instant_available.length > 0 && (
          <div className="glass border rounded-2xl p-4 transition-all" style={{borderColor: 'rgba(58,90,64,0.25)'}}>
            <h3 className="text-base font-semibold mb-2 flex items-center" style={{color: 'var(--accent)'}}>
              <div className="w-2 h-2 rounded-full mr-2 pulse-soft" style={{backgroundColor: 'var(--accent)'}}></div>
              Instant Available
            </h3>
            {balance.instant_available.map((bal, index) => (
              <div key={index} className="text-base sm:text-lg font-bold text-[var(--foreground)] break-words leading-tight">
                {formatAmount(bal.amount, bal.currency)}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
} 
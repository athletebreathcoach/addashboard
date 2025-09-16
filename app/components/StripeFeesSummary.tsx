'use client';

import { useEffect, useState } from 'react';

interface FeeSummary {
  totalFees: number;
  totalNet: number;
  totalGross: number;
  feePercentage: number;
}

interface FeeData {
  summary: FeeSummary;
  feeBreakdown: Record<string, number>;
  transactions: Array<{
    id: string;
    amount: number;
    fee: number;
    net: number;
    created: number;
    description: string;
    fee_details: Array<{
      type: string;
      amount: number;
      currency: string;
      description: string;
    }>;
  }>;
}

export default function StripeFeesSummary() {
  const [feeData, setFeeData] = useState<FeeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchFees();
  }, []);

  const fetchFees = async () => {
    try {
      const response = await fetch('/api/stripe/fees');
      const result = await response.json();
      
      if (result.success) {
        setFeeData(result.data);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to fetch fees');
    } finally {
      setLoading(false);
    }
  };

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount / 100);
  };

  const formatFeeType = (type: string) => {
    return type.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  if (loading) {
    return (
      <div className="p-6">
        <h2 className="text-xl font-bold text-white mb-4 gradient-text">Fees Summary</h2>
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-white/10 rounded-2xl"></div>
          <div className="h-6 bg-white/10 rounded-2xl"></div>
          <div className="h-6 bg-white/10 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <h2 className="text-xl font-bold text-white mb-4 gradient-text">Fees Summary</h2>
        <p className="text-red-400 mb-4 text-sm">Error: {error}</p>
        <button 
          onClick={fetchFees}
          className="px-4 py-2 text-white rounded-2xl transition-all glow text-sm"
          style={{background: 'var(--gradient-2)'}}
        >
          Retry
        </button>
      </div>
    );
  }

  if (!feeData) return null;

  return (
    <div className="p-6">
      <h2 className="text-xl font-bold text-white mb-4 gradient-text">Fees Summary (Last 100 Transactions)</h2>
      
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="glass border border-white/20 rounded-2xl p-3 text-center transition-all min-w-0" style={{borderColor: 'color-mix(in srgb, var(--primary) 25%, transparent)'}}>
          <div className="text-xs text-gray-400 mb-1 truncate">Total Gross</div>
          <div className="text-sm sm:text-base font-bold text-white break-words leading-tight">{formatAmount(feeData.summary.totalGross)}</div>
        </div>
        <div className="glass border border-white/20 rounded-2xl p-3 text-center hover:border-red-400/40 transition-all min-w-0">
          <div className="text-xs text-gray-400 mb-1 truncate">Total Fees</div>
          <div className="text-sm sm:text-base font-bold text-red-400 break-words leading-tight">
            -{formatAmount(feeData.summary.totalFees)}
          </div>
        </div>
        <div className="glass border border-white/20 rounded-2xl p-3 text-center hover:border-green-400/40 transition-all min-w-0">
          <div className="text-xs text-gray-400 mb-1 truncate">Total Net</div>
          <div className="text-sm sm:text-base font-bold text-green-400 break-words leading-tight">
            {formatAmount(feeData.summary.totalNet)}
          </div>
        </div>
        <div className="glass border border-white/20 rounded-2xl p-3 text-center transition-all min-w-0" style={{borderColor: 'color-mix(in srgb, var(--primary) 25%, transparent)'}}>
          <div className="text-xs text-gray-400 mb-1 truncate">Fee %</div>
          <div className="text-sm sm:text-base font-bold break-words leading-tight" style={{background: 'linear-gradient(90deg, #d4c89a, #bda35a)', WebkitBackgroundClip: 'text', color: 'transparent'}}>
            {feeData.summary.feePercentage.toFixed(1)}%
          </div>
        </div>
      </div>

      {Object.keys(feeData.feeBreakdown).length > 0 && (
        <div className="glass border border-white/20 rounded-2xl p-4">
          <h3 className="text-base font-bold text-white mb-3 flex items-center">
            <div className="w-2 h-2 rounded-full mr-2 pulse-soft" style={{backgroundColor: 'var(--primary)'}}></div>
            Fee Breakdown by Type
          </h3>
          <div className="space-y-2">
            {Object.entries(feeData.feeBreakdown).map(([type, amount]) => (
              <div key={type} className="flex justify-between items-center py-2 border-b border-white/10 last:border-b-0 hover:bg-white/5 px-2 rounded-xl transition-all">
                <span className="text-gray-300 font-medium text-sm truncate mr-2">{formatFeeType(type)}</span>
                <span className="font-bold text-red-400 text-sm flex-shrink-0">
                  -{formatAmount(amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
} 
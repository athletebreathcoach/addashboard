'use client';

import { useEffect, useState } from 'react';

interface UsageBreakdownData {
  totalUsageFees: number;
  usageByCategory: Record<string, {
    amount: number;
    count: number;
    dates: string[];
    description: string;
    estimatedService: string;
  }>;
  dailyUsage: Record<string, {
    amount: number;
    estimatedServices: string[];
    possibleCauses: string[];
  }>;
  detailedTransactions: Array<{
    id: string;
    date: string;
    amount: number;
    estimatedService: string;
    possibleCauses: string[];
    correlatedActivity: string[];
  }>;
}

interface UsageFeesBreakdownProps {
  days?: number;
}

export default function UsageFeesBreakdown({ days = 30 }: UsageFeesBreakdownProps) {
  const [usageData, setUsageData] = useState<UsageBreakdownData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<'category' | 'daily' | 'detailed'>('category');

  useEffect(() => {
    fetchUsageBreakdown();
  }, [days]);

  const fetchUsageBreakdown = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/stripe/usage-breakdown?days=${days}`);
      const result = await response.json();
      
      if (result.success) {
        setUsageData(result.data);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to fetch usage breakdown');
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

  const getServiceIcon = (service: string) => {
    if (service.includes('Invoice') || service.includes('invoice')) return '🧾';
    if (service.includes('Subscription') || service.includes('subscription')) return '🔄';
    if (service.includes('API')) return '🔌';
    if (service.includes('Premium')) return '⭐';
    if (service.includes('High-Volume')) return '📈';
    return '⚙️';
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Usage Fees Service Breakdown</h2>
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded"></div>
          <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Usage Fees Service Breakdown</h2>
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          Error: {error}
        </div>
      </div>
    );
  }

  if (!usageData || usageData.totalUsageFees === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Usage Fees Service Breakdown</h2>
        <p className="text-gray-600 dark:text-gray-400">No usage fees found for the selected period.</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold">Usage Fees Service Breakdown</h2>
        <div className="text-right">
          <div className="text-2xl font-bold text-red-600 dark:text-red-400">
            -{formatAmount(usageData.totalUsageFees)}
          </div>
          <div className="text-sm text-gray-500">Total Usage Fees</div>
        </div>
      </div>

      {/* View Tabs */}
      <div className="flex space-x-1 mb-6 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
        {[
          { id: 'category', name: 'By Service', icon: '📊' },
          { id: 'daily', name: 'Daily View', icon: '📅' },
          { id: 'detailed', name: 'All Transactions', icon: '📋' },
        ].map((view) => (
          <button
            key={view.id}
            onClick={() => setActiveView(view.id as any)}
            className={`flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
              activeView === view.id
                ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            {view.icon} {view.name}
          </button>
        ))}
      </div>

      {/* By Category View */}
      {activeView === 'category' && (
        <div className="space-y-4">
          {Object.entries(usageData.usageByCategory)
            .sort(([,a], [,b]) => b.amount - a.amount)
            .map(([category, data]) => {
              const percentage = (data.amount / usageData.totalUsageFees) * 100;
              return (
                <div key={category} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{getServiceIcon(data.estimatedService)}</span>
                      <div>
                        <h3 className="font-semibold">{data.estimatedService}</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{data.description}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-red-600 dark:text-red-400">
                        -{formatAmount(data.amount)}
                      </div>
                      <div className="text-sm text-gray-500">{percentage.toFixed(1)}% of usage fees</div>
                    </div>
                  </div>
                  
                  <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                    <span>{data.count} occurrence{data.count !== 1 ? 's' : ''}</span>
                    <span>Avg: {formatAmount(data.amount / data.count)} per occurrence</span>
                  </div>
                  
                  <div className="mt-2">
                    <div className="text-xs text-gray-500">
                      Active on: {data.dates.slice(0, 3).map(date => 
                        new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                      ).join(', ')}
                      {data.dates.length > 3 && ` +${data.dates.length - 3} more`}
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* Daily View */}
      {activeView === 'daily' && (
        <div className="space-y-3">
          {Object.entries(usageData.dailyUsage)
            .sort(([a], [b]) => b.localeCompare(a))
            .map(([date, data]) => (
              <div key={date} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold">
                      {new Date(date).toLocaleDateString('en-US', { 
                        weekday: 'short', 
                        month: 'short', 
                        day: 'numeric' 
                      })}
                    </h3>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      Services: {data.estimatedServices.join(', ')}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-red-600 dark:text-red-400">
                      -{formatAmount(data.amount)}
                    </div>
                  </div>
                </div>
                
                <div className="mt-2">
                  <div className="text-xs text-gray-500">
                    <strong>Likely causes:</strong> {data.possibleCauses.join(', ')}
                  </div>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* Detailed Transactions View */}
      {activeView === 'detailed' && (
        <div className="space-y-3">
          {usageData.detailedTransactions
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((transaction) => (
              <div key={transaction.id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{getServiceIcon(transaction.estimatedService)}</span>
                    <div>
                      <h3 className="font-medium">{transaction.estimatedService}</h3>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {new Date(transaction.date).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-red-600 dark:text-red-400">
                      -{formatAmount(transaction.amount)}
                    </div>
                    <div className="text-xs text-gray-500">ID: {transaction.id.slice(-8)}</div>
                  </div>
                </div>
                
                {transaction.possibleCauses.length > 0 && (
                  <div className="mb-2">
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      <strong>Possible causes:</strong> {transaction.possibleCauses.join(', ')}
                    </div>
                  </div>
                )}
                
                {transaction.correlatedActivity.length > 0 && (
                  <div>
                    <div className="text-xs text-blue-600 dark:text-blue-400">
                      <strong>Related activity:</strong> {transaction.correlatedActivity.join(', ')}
                    </div>
                  </div>
                )}
              </div>
            ))}
        </div>
      )}
    </div>
  );
} 
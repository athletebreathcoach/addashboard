'use client';

import { useEffect, useState } from 'react';
import FeesTrendChart from '../components/FeesTrendChart';
import EnhancedFeeBreakdown from '../components/EnhancedFeeBreakdown';
import UsageFeesBreakdown from '../components/UsageFeesBreakdown';

interface DetailedFeeData {
  summary: {
    totalTransactions: number;
    totalGross: number;
    totalFees: number;
    totalNet: number;
    averageFeePercentage: number;
    averageFeePerTransaction: number;
    dateRange: {
      start: string;
      end: string;
      days: number;
    };
  };
  feesByType: Record<string, {
    amount: number;
    count: number;
    description: string;
    averagePerTransaction: number;
  }>;
  feesByDate: Record<string, {
    gross: number;
    fees: number;
    net: number;
    transactionCount: number;
    transactions: Array<{
      id: string;
      amount: number;
      fee: number;
      net: number;
      type: string;
      description: string;
      created: number;
      customer: {
        name: string;
        email: string;
        id: string | null;
      };
      paymentMethod: string;
      last4: string | null;
      brand: string | null;
      payout: {
        id: string;
        amount: number;
        arrival_date: number;
        status: string;
        method: string;
        type: string;
        source: string;
      } | null;
      feeDetails: Array<{
        type: string;
        amount: number;
        currency: string;
        description: string;
      }>;
      relatedChargeId: string | null;
      originalAmount: number;
    }>;
  }>;
  transactionTypes: Record<string, {
    count: number;
    totalFees: number;
    totalGross: number;
    averageFeePercentage: number;
  }>;
  detailedTransactions: Array<{
    id: string;
    created: number;
    amount: number;
    fee: number;
    net: number;
    type: string;
    description: string;
    feeDetails: Array<{
      type: string;
      amount: number;
      currency: string;
      description: string;
    }>;
    feePercentage: number;
    source: string;
    customer: {
      name: string;
      email: string;
      id: string | null;
    };
    paymentMethod: string;
    last4: string | null;
    brand: string | null;
    payout: {
      id: string;
      amount: number;
      arrival_date: number;
      status: string;
      method: string;
      type: string;
      source: string;
    } | null;
    relatedChargeId: string | null;
    originalAmount: number;
  }>;
}

export default function DetailedFeesAnalysis() {
  const [feeData, setFeeData] = useState<DetailedFeeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDays, setSelectedDays] = useState(30);
  const [activeTab, setActiveTab] = useState('overview');
  const [expandedDates, setExpandedDates] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchDetailedFees();
  }, [selectedDays]);

  const fetchDetailedFees = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/stripe/fees/detailed?days=${selectedDays}&limit=200`);
      const result = await response.json();
      
      if (result.success) {
        setFeeData(result.data);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to fetch detailed fees');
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

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatFeeType = (type: string) => {
    return type.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const formatPaymentMethod = (method: string, brand?: string | null, last4?: string | null) => {
    if (method === 'card' && brand && last4) {
      return `${brand.charAt(0).toUpperCase()}${brand.slice(1)} •••• ${last4}`;
    }
    return method.charAt(0).toUpperCase() + method.slice(1);
  };

  const toggleDateExpansion = (date: string) => {
    const newExpanded = new Set(expandedDates);
    if (newExpanded.has(date)) {
      newExpanded.delete(date);
    } else {
      newExpanded.add(date);
    }
    setExpandedDates(newExpanded);
  };

  const getPayoutStatusColor = (status: string, source: string) => {
    if (source === 'estimated_by_timing') {
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
    }
    
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'in_transit':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getPayoutDisplayText = (payout: any) => {
    if (!payout) return 'Manual payout';
    
    if (payout.source === 'estimated_by_timing') {
      return `Likely in payout ${payout.id.slice(-8)}`;
    }
    
    return `Payout ${payout.id.slice(-8)}`;
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded mb-4"></div>
          <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          Error: {error}
        </div>
      </div>
    );
  }

  if (!feeData) return null;

  const tabs = [
    { id: 'overview', name: 'Overview' },
    { id: 'by-type', name: 'By Fee Type' },
    { id: 'usage-services', name: 'Usage by Service' },
    { id: 'by-date', name: 'Daily Breakdown' },
    { id: 'by-transaction-type', name: 'Transaction Types' },
    { id: 'transactions', name: 'All Transactions' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Detailed Fee Analysis
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Deep dive into your Stripe fees and transaction costs
        </p>
      </div>

      {/* Time Range Selector */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 p-6 mb-8">
        <h2 className="text-xl font-semibold mb-4">Analysis Period</h2>
        <div className="flex gap-2 flex-wrap">
          {[7, 14, 30, 60, 90].map(days => (
            <button
              key={days}
              onClick={() => setSelectedDays(days)}
              className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                selectedDays === days
                  ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              Last {days} days
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-blue-100 text-sm">Total Transactions</div>
              <div className="text-2xl font-bold">{feeData.summary.totalTransactions.toLocaleString()}</div>
            </div>
            <div className="bg-white/20 p-3 rounded-xl">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-red-100 text-sm">Total Fees</div>
              <div className="text-2xl font-bold">
                -{formatAmount(feeData.summary.totalFees)}
              </div>
            </div>
            <div className="bg-white/20 p-3 rounded-xl">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-green-100 text-sm">Average Fee %</div>
              <div className="text-2xl font-bold">{feeData.summary.averageFeePercentage.toFixed(2)}%</div>
            </div>
            <div className="bg-white/20 p-3 rounded-xl">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
          </div>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-purple-100 text-sm">Avg Fee/Transaction</div>
              <div className="text-2xl font-bold">{formatAmount(feeData.summary.averageFeePerTransaction)}</div>
            </div>
            <div className="bg-white/20 p-3 rounded-xl">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 mb-8">
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="-mb-px flex">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-6 text-sm font-medium border-b-2 ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                }`}
              >
                {tab.name}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h3 className="font-semibold mb-2">Revenue Breakdown</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Gross Revenue:</span>
                      <span className="font-medium">{formatAmount(feeData.summary.totalGross)}</span>
                    </div>
                    <div className="flex justify-between text-red-600 dark:text-red-400">
                      <span>Total Fees:</span>
                      <span className="font-medium">-{formatAmount(feeData.summary.totalFees)}</span>
                    </div>
                    <div className="flex justify-between font-semibold text-green-600 dark:text-green-400 border-t pt-2">
                      <span>Net Revenue:</span>
                      <span>{formatAmount(feeData.summary.totalNet)}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                  <h3 className="font-semibold mb-2">Fee Statistics</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Average Fee Rate:</span>
                      <span className="font-medium">{feeData.summary.averageFeePercentage.toFixed(3)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Avg per Transaction:</span>
                      <span className="font-medium">{formatAmount(feeData.summary.averageFeePerTransaction)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Analysis Period:</span>
                      <span className="font-medium">{feeData.summary.dateRange.days} days</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Fee Trends Chart */}
              <FeesTrendChart feesByDate={feeData.feesByDate} />
            </div>
          )}

          {/* By Fee Type Tab */}
          {activeTab === 'by-type' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Comprehensive Fee Breakdown</h3>
              <EnhancedFeeBreakdown feesByType={feeData.feesByType} />
            </div>
          )}

          {/* Usage by Service Tab */}
          {activeTab === 'usage-services' && (
            <div className="space-y-4">
              <UsageFeesBreakdown days={selectedDays} />
            </div>
          )}

          {/* Daily Breakdown Tab */}
          {activeTab === 'by-date' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Daily Fee Breakdown</h3>
              <div className="space-y-4">
                {Object.entries(feeData.feesByDate)
                  .sort(([a], [b]) => b.localeCompare(a))
                  .map(([date, data]) => {
                    const feePercentage = data.gross > 0 ? (data.fees / data.gross * 100) : 0;
                    const isExpanded = expandedDates.has(date);
                    return (
                      <div key={date} className="border border-gray-200 dark:border-gray-600 rounded-lg">
                        {/* Date Summary Row */}
                        <div 
                          className="p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 flex justify-between items-center"
                          onClick={() => toggleDateExpansion(date)}
                        >
                          <div className="flex items-center space-x-4">
                            <div className="text-lg font-medium">
                              {new Date(date).toLocaleDateString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              {data.transactionCount} transaction{data.transactionCount !== 1 ? 's' : ''}
                            </div>
                          </div>
                          <div className="flex items-center space-x-6 text-sm">
                            <div>
                              <span className="text-gray-600 dark:text-gray-400">Gross: </span>
                              <span className="font-medium">{formatAmount(data.gross)}</span>
                            </div>
                            <div>
                              <span className="text-gray-600 dark:text-gray-400">Fees: </span>
                              <span className="font-medium text-red-600 dark:text-red-400">
                                -{formatAmount(data.fees)}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-600 dark:text-gray-400">Net: </span>
                              <span className="font-medium text-green-600 dark:text-green-400">
                                {formatAmount(data.net)}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-600 dark:text-gray-400">Fee %: </span>
                              <span className="font-medium">{feePercentage.toFixed(2)}%</span>
                            </div>
                            <div className="text-gray-400">
                              {isExpanded ? '▼' : '▶'}
                            </div>
                          </div>
                        </div>

                        {/* Expanded Transaction Details */}
                        {isExpanded && (
                          <div className="border-t border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700">
                            <div className="p-4 space-y-3">
                              {data.transactions.map((transaction, index) => (
                                <div key={transaction.id} className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {/* Customer & Payment Info */}
                                    <div>
                                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                                        {transaction.customer.name}
                                      </div>
                                      <div className="text-xs text-gray-600 dark:text-gray-400">
                                        {transaction.customer.email}
                                      </div>
                                      <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                                        {formatPaymentMethod(transaction.paymentMethod, transaction.brand, transaction.last4)}
                                      </div>
                                      {transaction.relatedChargeId && (
                                        <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                                          Charge: {transaction.relatedChargeId.slice(-8)}
                                        </div>
                                      )}
                                    </div>

                                    {/* Transaction Details */}
                                    <div>
                                      <div className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                                        {transaction.description}
                                      </div>
                                      <div className="text-sm">
                                        {transaction.originalAmount !== transaction.amount && (
                                          <div className="text-gray-600 dark:text-gray-400 text-xs mb-1">
                                            Original: {formatAmount(transaction.originalAmount)}
                                          </div>
                                        )}
                                        <span className="font-medium">{formatAmount(transaction.amount)}</span>
                                        <span className="text-red-600 dark:text-red-400 ml-2">
                                          -{formatAmount(transaction.fee)}
                                        </span>
                                      </div>
                                      <div className="text-xs text-gray-600 dark:text-gray-400">
                                        {transaction.type} • {formatDate(transaction.created)}
                                      </div>
                                      <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                                        ID: {transaction.id.slice(-8)}
                                      </div>
                                    </div>

                                    {/* Payout Info */}
                                    <div>
                                      {transaction.payout ? (
                                        <div>
                                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                                            {getPayoutDisplayText(transaction.payout)}
                                          </div>
                                          <div className="text-sm text-gray-600 dark:text-gray-400">
                                            {formatAmount(transaction.payout.amount)}
                                          </div>
                                          <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                                            Arrives: {new Date(transaction.payout.arrival_date * 1000).toLocaleDateString()}
                                          </div>
                                          <div className="text-xs">
                                            <span className={`inline-block px-2 py-1 rounded-full ${getPayoutStatusColor(
                                              transaction.payout.status,
                                              transaction.payout.source
                                            )}`}>
                                              {transaction.payout.source === 'estimated_by_timing' 
                                                ? `~${transaction.payout.status}` 
                                                : transaction.payout.status}
                                            </span>
                                          </div>
                                          {transaction.payout.source === 'estimated_by_timing' && (
                                            <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                                              ⓘ Estimated by timing
                                            </div>
                                          )}
                                        </div>
                                      ) : (
                                        <div className="text-sm text-gray-500 dark:text-gray-400">
                                          Manual payout
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Fee Breakdown */}
                                  {transaction.feeDetails.length > 0 && (
                                    <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-600">
                                      <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        Fee Breakdown:
                                      </div>
                                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                        {transaction.feeDetails.map((fee, feeIndex) => (
                                          <div key={feeIndex} className="text-xs">
                                            <span className="text-gray-600 dark:text-gray-400">
                                              {formatFeeType(fee.type)}:
                                            </span>
                                            <span className="text-red-600 dark:text-red-400 ml-1">
                                              -{formatAmount(fee.amount)}
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Transaction Types Tab */}
          {activeTab === 'by-transaction-type' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Analysis by Transaction Type</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-600">
                      <th className="text-left py-2">Transaction Type</th>
                      <th className="text-right py-2">Count</th>
                      <th className="text-right py-2">Total Gross</th>
                      <th className="text-right py-2">Total Fees</th>
                      <th className="text-right py-2">Avg Fee %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(feeData.transactionTypes)
                      .sort(([,a], [,b]) => b.totalFees - a.totalFees)
                      .map(([type, data]) => (
                      <tr key={type} className="border-b border-gray-100 dark:border-gray-700">
                        <td className="py-3 font-medium capitalize">{type.replace('_', ' ')}</td>
                        <td className="text-right">{data.count.toLocaleString()}</td>
                        <td className="text-right">{formatAmount(data.totalGross)}</td>
                        <td className="text-right text-red-600 dark:text-red-400">
                          -{formatAmount(data.totalFees)}
                        </td>
                        <td className="text-right">{data.averageFeePercentage.toFixed(2)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* All Transactions Tab */}
          {activeTab === 'transactions' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">All Transactions (Most Recent First)</h3>
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {feeData.detailedTransactions.map((transaction) => (
                  <div key={transaction.id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <div className="font-semibold">{formatAmount(transaction.amount)}</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {formatDate(transaction.created)} • {transaction.type}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-red-600 dark:text-red-400">
                          Fee: -{formatAmount(transaction.fee)} ({transaction.feePercentage.toFixed(2)}%)
                        </div>
                        <div className="text-green-600 dark:text-green-400">
                          Net: {formatAmount(transaction.net)}
                        </div>
                      </div>
                    </div>
                    
                    <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      {transaction.description}
                    </div>
                    
                    <div className="text-xs text-gray-500 dark:text-gray-500 mb-2">
                      ID: {transaction.id}
                    </div>
                    
                    {transaction.feeDetails.length > 0 && (
                      <div className="bg-gray-50 dark:bg-gray-700 rounded p-2">
                        <div className="text-xs font-medium mb-1">Fee Breakdown:</div>
                        {transaction.feeDetails.map((fee, index) => (
                          <div key={index} className="text-xs flex justify-between">
                            <span>{formatFeeType(fee.type)}</span>
                            <span className="text-red-600 dark:text-red-400">-{formatAmount(fee.amount)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 
'use client';

import { useState } from 'react';
import { getFeeTypeInfo, categorizeFees, FeeTypeInfo } from '../utils/stripeFeeTypes';

interface EnhancedFeeBreakdownProps {
  feesByType: Record<string, {
    amount: number;
    count: number;
    description: string;
    averagePerTransaction: number;
  }>;
}

export default function EnhancedFeeBreakdown({ feesByType }: EnhancedFeeBreakdownProps) {
  const [expandedFee, setExpandedFee] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount / 100);
  };

  const categories = categorizeFees(feesByType);
  const categoryNames = Object.keys(categories).sort();
  
  const totalFees = Object.values(feesByType).reduce((sum, fee) => sum + fee.amount, 0);

  const filteredFees = selectedCategory === 'all' 
    ? Object.entries(feesByType)
    : categories[selectedCategory]?.fees.map(f => [f.type, feesByType[f.type]]) || [];

  return (
    <div className="space-y-6">
      {/* Category Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`text-left p-4 rounded-lg border-2 transition-colors ${
            selectedCategory === 'all'
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
              : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
          }`}
        >
          <div className="text-sm text-gray-600 dark:text-gray-400">All Categories</div>
          <div className="text-lg font-bold text-red-600 dark:text-red-400">
            -{formatAmount(totalFees)}
          </div>
          <div className="text-xs text-gray-500">
            {Object.keys(feesByType).length} fee types
          </div>
        </button>

        {categoryNames.map(category => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`text-left p-4 rounded-lg border-2 transition-colors ${
              selectedCategory === category
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
            }`}
          >
            <div className="text-sm text-gray-600 dark:text-gray-400">{category}</div>
            <div className="text-lg font-bold text-red-600 dark:text-red-400">
              -{formatAmount(categories[category].totalAmount)}
            </div>
            <div className="text-xs text-gray-500">
              {categories[category].fees.length} fee types
            </div>
          </button>
        ))}
      </div>

      {/* Detailed Fee List */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">
          {selectedCategory === 'all' ? 'All Fee Types' : `${selectedCategory} Fees`}
        </h3>
        
        {filteredFees
                     .sort(([,a], [,b]) => (a as any).amount - (b as any).amount)
           .map(([type, data]) => {
             const feeData = data as { amount: number; count: number; description: string; averagePerTransaction: number; };
             const info = getFeeTypeInfo(type as string);
             const isExpanded = expandedFee === (type as string);
             const percentage = totalFees > 0 ? (feeData.amount / totalFees * 100) : 0;

            return (
                             <div key={type as string} className="border border-gray-200 dark:border-gray-600 rounded-lg overflow-hidden">
                 <button
                   onClick={() => setExpandedFee(isExpanded ? null : (type as string))}
                  className="w-full p-4 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-1">
                        <h4 className="font-semibold">{info.name}</h4>
                        <span className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded">
                          {info.category}
                        </span>
                        {!info.isAvoidable && (
                          <span className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded">
                            Required
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                        {info.description}
                      </p>
                                             <div className="flex gap-4 text-sm">
                         <span>
                           <strong>{feeData.count.toLocaleString()}</strong> occurrences
                         </span>
                         <span>
                           <strong>{formatAmount(feeData.averagePerTransaction)}</strong> avg per occurrence
                         </span>
                       </div>
                     </div>
                     
                     <div className="text-right ml-4">
                       <div className="text-xl font-bold text-red-600 dark:text-red-400">
                         -{formatAmount(feeData.amount)}
                       </div>
                      <div className="text-sm text-gray-500">
                        {percentage.toFixed(1)}% of total fees
                      </div>
                      <div className="text-xs text-gray-400 mt-1">
                        {isExpanded ? '▼' : '▶'} Details
                      </div>
                    </div>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-gray-200 dark:border-gray-600 p-4 bg-gray-50 dark:bg-gray-700">
                    <div className="space-y-4">
                      <div>
                        <h5 className="font-medium mb-2">What is this fee?</h5>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {info.explanation}
                        </p>
                      </div>

                      <div>
                        <h5 className="font-medium mb-2">What triggers this fee?</h5>
                        <ul className="text-sm text-gray-600 dark:text-gray-400 list-disc list-inside space-y-1">
                          {info.triggers.map((trigger, index) => (
                            <li key={index}>{trigger}</li>
                          ))}
                        </ul>
                      </div>

                      {info.isAvoidable && (
                        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded p-3">
                          <h5 className="font-medium text-green-800 dark:text-green-300 mb-1">
                            💡 This fee can be reduced or avoided
                          </h5>
                          <p className="text-sm text-green-700 dark:text-green-400">
                            Consider reviewing your setup to potentially minimize this cost.
                          </p>
                        </div>
                      )}

                      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded p-3">
                        <h5 className="font-medium text-blue-800 dark:text-blue-300 mb-1">
                          📊 Your Usage Stats
                        </h5>
                                                 <div className="text-sm text-blue-700 dark:text-blue-400 space-y-1">
                           <div>Total paid: <strong>{formatAmount(feeData.amount)}</strong></div>
                           <div>Number of times charged: <strong>{feeData.count.toLocaleString()}</strong></div>
                           <div>Average per charge: <strong>{formatAmount(feeData.averagePerTransaction)}</strong></div>
                           <div>Percentage of your total fees: <strong>{percentage.toFixed(2)}%</strong></div>
                         </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
      </div>

      {filteredFees.length === 0 && (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          No fees found for the selected category.
        </div>
      )}
    </div>
  );
} 
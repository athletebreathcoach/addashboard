'use client';

interface FeesTrendChartProps {
  feesByDate: Record<string, {
    gross: number;
    fees: number;
    net: number;
    transactionCount: number;
  }>;
}

export default function FeesTrendChart({ feesByDate }: FeesTrendChartProps) {
  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount / 100);
  };

  const sortedData = Object.entries(feesByDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, data]) => ({
      date,
      ...data,
      feePercentage: data.gross > 0 ? (data.fees / data.gross * 100) : 0,
    }));

  const maxFees = Math.max(...sortedData.map(d => d.fees));
  const maxGross = Math.max(...sortedData.map(d => d.gross));

  const getBarWidth = (value: number, max: number) => {
    if (max === 0) return 0;
    return Math.max(2, (value / max) * 100);
  };

  if (sortedData.length === 0) {
    return (
      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
        <p className="text-gray-600 dark:text-gray-400">No data available for chart</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
      <h3 className="font-semibold mb-4">Daily Fee Trends</h3>
      <div className="space-y-3">
        {sortedData.map((day) => (
          <div key={day.date} className="space-y-1">
            <div className="flex justify-between items-center text-sm">
              <span className="font-medium">
                {new Date(day.date).toLocaleDateString('en-US', { 
                  month: 'short', 
                  day: 'numeric' 
                })}
              </span>
              <div className="flex gap-4 text-xs">
                <span className="text-gray-600 dark:text-gray-400">
                  {day.transactionCount} txns
                </span>
                <span className="text-red-600 dark:text-red-400">
                  {formatAmount(day.fees)} fees
                </span>
                {day.gross > 0 && (
                  <span className="text-blue-600 dark:text-blue-400">
                    {day.feePercentage.toFixed(1)}%
                  </span>
                )}
              </div>
            </div>
            
            {/* Visual bars */}
            <div className="space-y-1">
              {/* Gross revenue bar */}
              {day.gross > 0 && (
                <div className="flex items-center gap-2">
                  <div className="w-12 text-xs text-gray-500">Gross</div>
                  <div className="flex-1 bg-gray-300 dark:bg-gray-600 rounded-full h-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full"
                      style={{ width: `${getBarWidth(day.gross, maxGross)}%` }}
                    ></div>
                  </div>
                </div>
              )}
              
              {/* Fees bar */}
              {day.fees > 0 && (
                <div className="flex items-center gap-2">
                  <div className="w-12 text-xs text-gray-500">Fees</div>
                  <div className="flex-1 bg-gray-300 dark:bg-gray-600 rounded-full h-2">
                    <div
                      className="bg-red-500 h-2 rounded-full"
                      style={{ width: `${getBarWidth(day.fees, maxFees)}%` }}
                    ></div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-4 pt-3 border-t border-gray-300 dark:border-gray-600">
        <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400">
          <div className="flex items-center gap-2">
            <div className="w-3 h-2 bg-blue-500 rounded"></div>
            <span>Gross Revenue</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-2 bg-red-500 rounded"></div>
            <span>Fees</span>
          </div>
        </div>
      </div>
    </div>
  );
} 
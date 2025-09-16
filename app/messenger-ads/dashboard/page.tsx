'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  DailyMessengerAdMetrics, 
  calculateKPIs, 
  formatValue, 
  getKPIStatus, 
  KPI_TARGETS, 
  MessengerAdKPIs 
} from '../../utils/messengerAdTypes';

type MonthlyData = {
  month: string;
  monthName: string;
  year: number;
  kpis: MessengerAdKPIs;
  dayCount: number;
};

export default function MessengerAdsDashboard() {
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  useEffect(() => {
    const loadAllMonths = async () => {
      setLoading(true);
      try {
        const months: MonthlyData[] = [];
        
        for (let i = 1; i <= 12; i++) {
          const monthStr = `${selectedYear}-${String(i).padStart(2, '0')}`;
          const res = await fetch(`/api/messenger-ads?month=${monthStr}`);
          const data = await res.json();
          
          if (data.success && data.data.length > 0) {
            const kpis = calculateKPIs(data.data);
            months.push({
              month: monthStr,
              monthName: monthNames[i - 1],
              year: selectedYear,
              kpis,
              dayCount: data.data.length,
            });
          }
        }
        
        setMonthlyData(months);
      } finally {
        setLoading(false);
      }
    };
    
    loadAllMonths();
  }, [selectedYear]);

  const getStatusColor = (value: number, metricKey: keyof MessengerAdKPIs): string => {
    const target = KPI_TARGETS.find(t => t.metric === metricKey);
    if (!target) return 'text-gray-300';
    
    const status = getKPIStatus(value, target);
    switch (status) {
      case 'good': return 'text-green-400';
      case 'warning': return 'text-yellow-400';
      case 'poor': return 'text-red-400';
      default: return 'text-gray-300';
    }
  };

  const getRowColor = (kpis: MessengerAdKPIs): string => {
    const criticalKPIs = [
      'costPerMessage', 'ctr', 'callClosingRate', 'contractedROI', 'collectedROI'
    ] as const;
    
    const goodCount = criticalKPIs.filter(kpi => {
      const target = KPI_TARGETS.find(t => t.metric === kpi);
      return target && getKPIStatus(kpis[kpi], target) === 'good';
    }).length;
    
    const percentage = goodCount / criticalKPIs.length;
    
    if (percentage >= 0.8) return 'bg-green-500/10 border-green-500/20';
    if (percentage >= 0.6) return 'bg-yellow-500/10 border-yellow-500/20';
    return 'bg-red-500/10 border-red-500/20';
  };

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-white text-2xl font-semibold">FB Messenger Ads Dashboard</h1>
          <p className="text-gray-400 text-sm">Monthly performance summary with KPI tracking and targets.</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-gray-300 text-sm">Year</label>
          <select
            className="glass border border-white/10 rounded-xl px-3 py-2 text-white bg-white/5"
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
          >
            {Array.from({ length: 5 }, (_, i) => {
              const year = new Date().getFullYear() - 2 + i;
              return (
                <option key={year} value={year} className="bg-gray-800">
                  {year}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* KPI Legend */}
      <div className="glass rounded-2xl border border-white/10 p-6">
        <h2 className="text-white font-medium mb-4">KPI Status Legend</h2>
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-400"></div>
            <span className="text-gray-300">On Target</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
            <span className="text-gray-300">Warning Range</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-400"></div>
            <span className="text-gray-300">Needs Attention</span>
          </div>
        </div>
      </div>

      {/* Monthly Dashboard Table */}
      <div className="glass rounded-2xl border border-white/10 p-6">
        <h2 className="text-white font-medium mb-4">Monthly Performance Summary</h2>
        
        {loading ? (
          <p className="text-gray-400">Loading dashboard data…</p>
        ) : monthlyData.length === 0 ? (
          <p className="text-gray-400">No data available for {selectedYear}. Start by adding daily metrics.</p>
        ) : (
          <div className="overflow-auto">
            <table className="min-w-full text-sm">
              <thead className="text-gray-300 border-b border-white/10">
                <tr>
                  <th className="px-3 py-3 text-left">Month</th>
                  <th className="px-3 py-3 text-left">Days</th>
                  <th className="px-3 py-3 text-left">Ad Spend</th>
                  <th className="px-3 py-3 text-left">Impressions</th>
                  <th className="px-3 py-3 text-left">CTR</th>
                  <th className="px-3 py-3 text-left">Cost/Click</th>
                  <th className="px-3 py-3 text-left">Messages</th>
                  <th className="px-3 py-3 text-left">Cost/Message</th>
                  <th className="px-3 py-3 text-left">Calls 15/60</th>
                  <th className="px-3 py-3 text-left">SUP% 15/60</th>
                  <th className="px-3 py-3 text-left">New Clients</th>
                  <th className="px-3 py-3 text-left">Closing Rate</th>
                  <th className="px-3 py-3 text-left">Cost/Client</th>
                  <th className="px-3 py-3 text-left">Contracted ROI</th>
                  <th className="px-3 py-3 text-left">Collected ROI</th>
                </tr>
              </thead>
              <tbody>
                {monthlyData.map((data) => (
                  <tr 
                    key={data.month} 
                    className={`border-t border-white/10 ${getRowColor(data.kpis)}`}
                  >
                    <td className="px-3 py-3">
                      <Link 
                        href={`/messenger-ads?month=${data.month}`}
                        className="text-white hover:text-blue-400 font-medium"
                      >
                        {data.monthName}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-gray-300">{data.dayCount}</td>
                    <td className="px-3 py-3 text-gray-200">{formatValue(data.kpis.adSpend, 'currency')}</td>
                    <td className="px-3 py-3 text-gray-200">{formatValue(data.kpis.impressions, 'number')}</td>
                    <td className={`px-3 py-3 font-medium ${getStatusColor(data.kpis.ctr, 'ctr')}`}>
                      {formatValue(data.kpis.ctr, 'percentage')}
                    </td>
                    <td className={`px-3 py-3 font-medium ${getStatusColor(data.kpis.costPerClick, 'costPerClick')}`}>
                      {formatValue(data.kpis.costPerClick, 'currency')}
                    </td>
                    <td className="px-3 py-3 text-gray-200">{formatValue(data.kpis.messages, 'number')}</td>
                    <td className={`px-3 py-3 font-medium ${getStatusColor(data.kpis.costPerMessage, 'costPerMessage')}`}>
                      {formatValue(data.kpis.costPerMessage, 'currency')}
                    </td>
                    <td className="px-3 py-3 text-gray-200">
                      {data.kpis.calls15Taken}/{data.kpis.calls60Taken}
                    </td>
                    <td className="px-3 py-3">
                      <span className={`${getStatusColor(data.kpis.sup15, 'sup15')}`}>
                        {formatValue(data.kpis.sup15, 'percentage')}
                      </span>
                      <span className="text-gray-500 mx-1">/</span>
                      <span className={`${getStatusColor(data.kpis.sup60, 'sup60')}`}>
                        {formatValue(data.kpis.sup60, 'percentage')}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-gray-200">{formatValue(data.kpis.newClients, 'number')}</td>
                    <td className={`px-3 py-3 font-medium ${getStatusColor(data.kpis.callClosingRate, 'callClosingRate')}`}>
                      {formatValue(data.kpis.callClosingRate, 'percentage')}
                    </td>
                    <td className={`px-3 py-3 font-medium ${getStatusColor(data.kpis.costPerNewClient, 'costPerNewClient')}`}>
                      {formatValue(data.kpis.costPerNewClient, 'currency')}
                    </td>
                    <td className={`px-3 py-3 font-medium ${getStatusColor(data.kpis.contractedROI, 'contractedROI')}`}>
                      {formatValue(data.kpis.contractedROI, 'percentage')}
                    </td>
                    <td className={`px-3 py-3 font-medium ${getStatusColor(data.kpis.collectedROI, 'collectedROI')}`}>
                      {formatValue(data.kpis.collectedROI, 'percentage')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* KPI Guidance Panel */}
      <div className="glass rounded-2xl border border-white/10 p-6">
        <h2 className="text-white font-medium mb-4">KPI Guidance & Troubleshooting</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          {KPI_TARGETS.filter(target => target.guidance).map((target) => (
            <div key={target.metric} className="p-4 rounded-xl bg-white/5 border border-white/10">
              <div className="font-medium text-white mb-2">{target.name}</div>
              <div className="text-gray-400 text-xs mb-2">
                Target: {target.comparison === 'greater' ? '>' : '<'} {formatValue(target.target, target.unit)}
                {target.max && ` (max ${formatValue(target.max, target.unit)})`}
              </div>
              <div className="text-gray-300">{target.guidance}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="glass rounded-2xl border border-white/10 p-6">
        <h2 className="text-white font-medium mb-4">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <Link 
            href="/messenger-ads"
            className="px-4 py-2 rounded-xl text-white font-medium"
            style={{background: 'var(--gradient-2)'}}
          >
            Add Daily Data
          </Link>
          <Link 
            href="/messenger-ads/dashboard"
            className="px-4 py-2 rounded-xl bg-white/10 text-white font-medium hover:bg-white/20"
          >
            Refresh Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

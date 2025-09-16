'use client';

import { useEffect, useMemo, useState } from 'react';
import { 
  DailyMessengerAdMetrics, 
  calculateKPIs, 
  calculateDailyAdSpend,
  formatValue, 
  getKPIStatus, 
  KPI_TARGETS, 
  MessengerAdKPIs 
} from '../utils/messengerAdTypes';

export default function MessengerAdsPage() {
  const [month, setMonth] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; // YYYY-MM
  });
  const [rows, setRows] = useState<DailyMessengerAdMetrics[]>([]);
  const [form, setForm] = useState<DailyMessengerAdMetrics>(() => ({ 
    date: new Date().toISOString().slice(0, 10) 
  }));
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [targetsExpanded, setTargetsExpanded] = useState<boolean>(false);
  const [activeFunnel, setActiveFunnel] = useState<string>('');
  const [showFunnelModal, setShowFunnelModal] = useState<boolean>(false);
  const [allFunnels, setAllFunnels] = useState<string[]>([]);
  const [formExpanded, setFormExpanded] = useState<boolean>(true);

  // Get unique funnels from rows (for display purposes)
  const uniqueFunnels = Array.from(new Set(rows.map(row => row.funnel).filter(funnel => funnel)));

  // Load all available funnels from database (unfiltered) for dropdown
  useEffect(() => {
    const loadAllFunnels = async () => {
      try {
        // Get all data without any funnel filter to populate dropdown
        console.log('🔍 Loading all funnels from database for month:', month);
        const res = await fetch(`/api/messenger-ads?month=${month}`);
        const data = await res.json();
        console.log('🔍 Raw data from API:', data);
        if (data.success) {
          const funnels = Array.from(new Set(data.data.map((row: DailyMessengerAdMetrics) => row.funnel).filter((funnel: string | undefined) => funnel)));
          console.log('🔍 Loaded all funnels for dropdown:', funnels);
          setAllFunnels(funnels as string[]);
        }
      } catch (error) {
        console.error('Error loading all funnels:', error);
      }
    };
    loadAllFunnels();
  }, [month]);

  // Load active funnel from localStorage and API on mount
  useEffect(() => {
    const loadActiveFunnel = async () => {
      // First try localStorage
      const savedActiveFunnel = localStorage.getItem('messengerAdsActiveFunnel');
      if (savedActiveFunnel) {
        setActiveFunnel(savedActiveFunnel);
      }

      // Then sync with API
      try {
        const response = await fetch('/api/messenger-ads/active-funnel');
        if (response.ok) {
          const data = await response.json();
          if (data.activeFunnel) {
            setActiveFunnel(data.activeFunnel);
            localStorage.setItem('messengerAdsActiveFunnel', data.activeFunnel);
            console.log('✅ Active funnel synced from API for messenger ads:', data.activeFunnel);
          }
        }
      } catch (error) {
        console.log('ℹ️ Could not sync active funnel from API (using localStorage):', error);
      }
    };

    loadActiveFunnel();
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const url = activeFunnel 
          ? `/api/messenger-ads?month=${month}&funnel=${encodeURIComponent(activeFunnel)}`
          : `/api/messenger-ads?month=${month}`;
        const res = await fetch(url);
        const data = await res.json();
        if (data.success) setRows(data.data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [month, activeFunnel]);

  const kpis = useMemo(() => calculateKPIs(rows), [rows]);

  const handleChange = (key: keyof DailyMessengerAdMetrics, value: string) => {
    setForm((prev) => ({ 
      ...prev, 
      [key]: key === 'date' || key === 'keywords' || key === 'notes' || key === 'funnel' ? value : Number(value) 
    }));
  };

  const handleIncrement = (key: keyof DailyMessengerAdMetrics, amount: number = 1) => {
    setForm((prev) => ({
      ...prev,
      [key]: ((prev[key] as number) || 0) + amount
    }));
  };

  const handleLiveUpdate = async (metric: keyof DailyMessengerAdMetrics, amount: number = 1) => {
    try {
      const response = await fetch('/api/messenger-ads/live-update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          metric,
          amount,
          funnel: activeFunnel || undefined
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        console.log(`✅ Live update successful: ${metric} +${amount}`);
        
        // Refresh the data to show updated values
        const url = activeFunnel 
          ? `/api/messenger-ads?month=${month}&funnel=${encodeURIComponent(activeFunnel)}`
          : `/api/messenger-ads?month=${month}`;
        const res = await fetch(url);
        const updatedData = await res.json();
        if (updatedData.success) {
          setRows(updatedData.data);
        }
      } else {
        console.error('❌ Live update failed:', data.error);
        alert(`Failed to update ${metric}: ${data.error}`);
      }
    } catch (error) {
      console.error('❌ Live update error:', error);
      alert(`Error updating ${metric}. Please try again.`);
    }
  };

  // Calculate daily ad spend when totalAdSpend changes
  const handleTotalAdSpendChange = (value: string) => {
    const totalSpend = Number(value);
    setForm((prev) => {
      const newForm = { ...prev, totalAdSpend: totalSpend };
      
      // Calculate daily spend if we have previous data
      if (totalSpend > 0 && rows.length > 0) {
        // Find the most recent entry before this date
        const sortedRows = [...rows].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        const currentDate = new Date(prev.date);
        const previousEntry = sortedRows
          .filter(row => new Date(row.date) < currentDate)
          .pop();
        
        const previousTotal = previousEntry?.totalAdSpend || 0;
        const dailySpend = Math.max(0, totalSpend - previousTotal);
        
        newForm.adSpend = dailySpend;
      }
      
      return newForm;
    });
  };

  const setActiveFunnelName = async (funnelName: string) => {
    console.log('🎯 Messenger Ads Dashboard: Setting active funnel to:', funnelName);
    setActiveFunnel(funnelName);
    localStorage.setItem('messengerAdsActiveFunnel', funnelName);
    
    // Also save to API
    try {
      console.log('📡 Messenger Ads Dashboard: Sending funnel to API:', funnelName);
      const response = await fetch('/api/messenger-ads/active-funnel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ funnel: funnelName }),
      });
      
      console.log('🌐 Messenger Ads Dashboard: API response status:', response.status);
      
      if (response.ok) {
        const result = await response.json();
        console.log('✅ Active funnel saved to API successfully for messenger ads:', result);
        
        // If this is a new funnel, add it to the allFunnels list
        if (funnelName && !allFunnels.includes(funnelName)) {
          setAllFunnels(prev => [...prev, funnelName]);
        }
      } else {
        const errorText = await response.text();
        console.error('❌ API responded with error:', response.status, errorText);
      }
    } catch (error) {
      console.error('❌ Failed to save active funnel to API for messenger ads:', error);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      // Include active funnel in the form data if available
      const formData = {
        ...form,
        funnel: activeFunnel || form.funnel || '',
        // Ensure we have both totalAdSpend and calculated adSpend
        totalAdSpend: form.totalAdSpend || 0,
        adSpend: form.adSpend || 0
      };
      
      const res = await fetch('/api/messenger-ads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (data.success) {
        // refresh data with current filters
        const url = activeFunnel 
          ? `/api/messenger-ads?month=${month}&funnel=${encodeURIComponent(activeFunnel)}`
          : `/api/messenger-ads?month=${month}`;
        const res2 = await fetch(url);
        const d2 = await res2.json();
        if (d2.success) setRows(d2.data);
        // Reset form but keep active funnel
        setForm({ 
          date: new Date().toISOString().slice(0, 10),
          funnel: activeFunnel || ''
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const getStatusColor = (value: number, metricKey: keyof MessengerAdKPIs): string => {
    const target = KPI_TARGETS.find(t => t.metric === metricKey);
    if (!target) return 'bg-[var(--input)]';
    
    const status = getKPIStatus(value, target);
    switch (status) {
      case 'good': return 'bg-green-500/20 border-green-500/30';
      case 'warning': return 'bg-yellow-500/20 border-yellow-500/30';
      case 'poor': return 'bg-red-500/20 border-red-500/30';
      default: return 'bg-[var(--input)]';
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[var(--foreground)] text-2xl font-semibold">Facebook Messenger Ads Tracker</h1>
          <p className="text-[var(--muted-foreground)] text-sm mt-1">Track daily FB Messenger ad performance with KPI targets and ROI analysis.</p>
        </div>
        <div className="flex items-center gap-6">
          {/* Funnel Selection */}
          <div className="flex flex-col gap-2">
            <label className="text-[var(--muted-foreground)] text-sm font-medium">Active Funnel</label>
            <div className="flex items-center gap-2">
              <select
                value={activeFunnel}
                onChange={(e) => {
                  console.log('🎯 Dropdown changed to:', e.target.value);
                  setActiveFunnelName(e.target.value);
                }}
                className="px-4 py-2 glass border border-white/10 rounded-xl text-white bg-transparent focus:ring-2 focus:ring-[var(--primary)] focus:border-[var(--primary)]/50 transition-all min-w-[200px]"
              >
                <option value="">No Active Funnel</option>
                {allFunnels.map(funnel => {
                  console.log('🔍 Rendering funnel option:', funnel);
                  return (
                    <option key={funnel} value={funnel}>
                      {funnel}
                    </option>
                  );
                })}
              </select>
              <button
                onClick={() => setShowFunnelModal(true)}
                className="p-2 text-[var(--primary)] hover:opacity-90 transition-colors rounded-lg hover:bg-white/5"
                title="Add New Funnel"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
            </div>
          </div>

          {/* Month Selection */}
          <div className="flex flex-col gap-2">
            <label className="text-[var(--muted-foreground)] text-sm font-medium">Month</label>
            <input
              type="month"
              className="glass border border-[var(--border)]/50 rounded-xl px-3 py-2 text-[var(--foreground)] bg-[var(--input)] focus:ring-2 focus:ring-[var(--primary)] focus:border-[var(--primary)]/50 transition-all"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* KPI Targets Reference */}
      <div className="glass rounded-2xl border border-[var(--border)]/50 p-6">
        <div 
          className="flex items-center justify-between cursor-pointer"
          onClick={() => setTargetsExpanded(!targetsExpanded)}
        >
          <h2 className="text-[var(--foreground)] font-medium">KPI Targets & Benchmarks</h2>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--muted-foreground)]">
              {targetsExpanded ? 'Click to minimize' : 'Click to expand'}
            </span>
            <svg 
              className={`w-5 h-5 text-[var(--muted-foreground)] transition-transform duration-200 ${
                targetsExpanded ? 'rotate-180' : ''
              }`}
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M19 9l-7 7-7-7" 
              />
            </svg>
          </div>
        </div>
        
        <div className={`transition-all duration-300 overflow-hidden ${
          targetsExpanded ? 'max-h-96 opacity-100 mt-4' : 'max-h-0 opacity-0'
        }`}>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 text-sm">
            {KPI_TARGETS.map((target) => (
              <div key={target.metric} className="p-3 rounded-xl bg-[var(--input)] text-[var(--muted-foreground)]">
                <div className="font-medium text-[var(--foreground)]">{target.name}</div>
                <div className="text-xs text-[var(--muted-foreground)]">
                  {target.comparison === 'greater' ? '>' : '<'} {formatValue(target.target, target.unit)}
                  {target.max && ` (max ${formatValue(target.max, target.unit)})`}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Entry form */}
      <div className="glass rounded-2xl border border-[var(--border)]/50 p-6">
        <div 
          className="flex items-center justify-between cursor-pointer mb-4"
          onClick={() => setFormExpanded(!formExpanded)}
        >
          <h2 className="text-[var(--foreground)] font-medium">Add Daily Data</h2>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--muted-foreground)]">
              {formExpanded ? 'Click to minimize' : 'Click to expand'}
            </span>
            <svg 
              className={`w-5 h-5 text-[var(--muted-foreground)] transition-transform duration-200 ${
                formExpanded ? 'rotate-180' : ''
              }`}
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M19 9l-7 7-7-7" 
              />
            </svg>
          </div>
        </div>
        
        <div className={`transition-all duration-300 overflow-hidden ${
          formExpanded ? 'max-h-[800px] opacity-100' : 'max-h-0 opacity-0'
        }`}>
          {/* Quick Action Buttons - Live Updates */}
          <div className="mb-6 p-4 rounded-xl bg-[var(--input)]/50 border border-[var(--border)]/30">
            <h3 className="text-[var(--foreground)] text-sm font-medium mb-3">Live Tracking - Click to Add 1 to Today's Data</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
              {[
                ['messages', 'Messages'],
                ['calls15Booked', '15min Booked'],
                ['calls15Taken', '15min Taken'],
                ['calls60Booked', '60min Booked'],
                ['calls60Taken', '60min Taken'],
                ['newClients', 'New Clients'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleLiveUpdate(key as keyof DailyMessengerAdMetrics, 1)}
                  className="px-3 py-2 rounded-lg text-[var(--primary-foreground)] text-sm font-medium transition-all hover:opacity-90 hover:scale-105 active:scale-95"
                  style={{background: 'var(--gradient-2)'}}
                  title={`Add 1 to today's ${label} count`}
                >
                  +1 {label}
                </button>
              ))}
            </div>
            <p className="text-xs text-[var(--muted-foreground)] mt-2">
              💡 These buttons update today's data in real-time. Use the form below to add/edit other days.
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <div className="col-span-2">
            <label className="text-[var(--muted-foreground)] text-xs">Date</label>
            <input 
              type="date" 
              className="w-full rounded-xl glass border border-[var(--border)]/50 px-3 py-2 text-[var(--foreground)] bg-[var(--input)]" 
              value={form.date} 
              onChange={(e) => handleChange('date', e.target.value)} 
            />
          </div>
          <div className="col-span-2">
            <label className="text-[var(--muted-foreground)] text-xs">
              Total Ad Spend (Cumulative)
              <span className="text-[var(--primary)] ml-1">*</span>
            </label>
            <input 
              type="number" 
              step="0.01"
              className="w-full rounded-xl glass border border-[var(--border)]/50 px-3 py-2 text-[var(--foreground)] bg-[var(--input)]" 
              value={form.totalAdSpend ?? ''} 
              onChange={(e) => handleTotalAdSpendChange(e.target.value)} 
              placeholder="Enter total spend to date"
            />
          </div>
          <div className="col-span-2">
            <label className="text-[var(--muted-foreground)] text-xs">
              Daily Ad Spend (Auto-calculated)
            </label>
            <input 
              type="number" 
              step="0.01"
              className="w-full rounded-xl glass border border-[var(--border)]/50 px-3 py-2 text-[var(--muted-foreground)] bg-[var(--input)] opacity-60" 
              value={form.adSpend ?? ''} 
              readOnly
              placeholder="Calculated automatically"
            />
          </div>
          {[
            ['impressions', 'Impressions'],
            ['linkClicks', 'Link Clicks'],
            ['messages', 'Messages'],
            ['calls15Booked', '15-min Calls Booked'],
            ['calls15Taken', '15-min Calls Taken'],
            ['calls60Booked', '60-min Calls Booked'],
            ['calls60Taken', '60-min Calls Taken'],
            ['newClients', 'New Clients'],
            ['contractedRevenue', 'Contracted Revenue'],
            ['collectedRevenue', 'Collected Revenue'],
          ].map(([key, label]) => (
            <div key={key}>
              <label className="text-[var(--muted-foreground)] text-xs">{label}</label>
              <input
                type="number"
                step="0.01"
                className="w-full rounded-xl glass border border-[var(--border)]/50 px-3 py-2 text-[var(--foreground)] bg-[var(--input)]"
                value={(form as any)[key] ?? ''}
                onChange={(e) => handleChange(key as keyof DailyMessengerAdMetrics, e.target.value)}
              />
            </div>
          ))}
          <div className="col-span-2">
            <label className="text-[var(--muted-foreground)] text-xs">Keywords</label>
            <input
              type="text"
              className="w-full rounded-xl glass border border-[var(--border)]/50 px-3 py-2 text-[var(--foreground)] bg-[var(--input)]"
              value={form.keywords ?? ''}
              onChange={(e) => handleChange('keywords', e.target.value)}
              placeholder="Target keywords..."
            />
          </div>
          <div className="col-span-2">
            <label className="text-[var(--muted-foreground)] text-xs">
              Funnel {activeFunnel && <span className="text-[var(--primary)]">(Auto-filled from active funnel)</span>}
            </label>
            <input
              type="text"
              className={`w-full rounded-xl glass border border-[var(--border)]/50 px-3 py-2 text-[var(--foreground)] bg-[var(--input)] ${activeFunnel ? '' : ''}`}
              value={form.funnel ?? activeFunnel ?? ''}
              onChange={(e) => handleChange('funnel', e.target.value)}
              placeholder="e.g., Q1 2024 Messenger Campaign"
            />
          </div>
          <div className="col-span-2">
            <label className="text-[var(--muted-foreground)] text-xs">Notes</label>
            <textarea
              className="w-full rounded-xl glass border border-[var(--border)]/50 px-3 py-2 text-[var(--foreground)] bg-[var(--input)] h-20 resize-none"
              value={form.notes ?? ''}
              onChange={(e) => handleChange('notes', e.target.value)}
              placeholder="Daily notes..."
            />
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <button 
            onClick={save} 
            disabled={saving} 
            className="text-[var(--primary-foreground)] px-5 py-2 rounded-xl disabled:opacity-50" 
            style={{background: 'var(--gradient-2)'}}
          >
            {saving ? 'Saving…' : 'Save Day'}
          </button>
        </div>
        </div>
      </div>

      {/* Monthly KPIs Summary */}
      <div className="glass rounded-2xl border border-[var(--border)]/50 p-6">
        <h2 className="text-[var(--foreground)] font-medium mb-4">Monthly KPIs & Performance</h2>
        
        {/* Raw Totals */}
        <div className="mb-6">
          <h3 className="text-[var(--muted-foreground)] text-sm font-medium mb-3">Raw Totals</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 text-sm">
            <div className="p-3 rounded-xl bg-[var(--input)] text-[var(--muted-foreground)]">
              Ad Spend: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.adSpend, 'currency')}</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--input)] text-[var(--muted-foreground)]">
              Impressions: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.impressions, 'number')}</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--input)] text-[var(--muted-foreground)]">
              Link Clicks: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.linkClicks, 'number')}</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--input)] text-[var(--muted-foreground)]">
              Messages: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.messages, 'number')}</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--input)] text-[var(--muted-foreground)]">
              15min Calls: <span className="text-[var(--foreground)] font-semibold">{kpis.calls15Booked}/{kpis.calls15Taken}</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--input)] text-[var(--muted-foreground)]">
              60min Calls: <span className="text-[var(--foreground)] font-semibold">{kpis.calls60Booked}/{kpis.calls60Taken}</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--input)] text-[var(--muted-foreground)]">
              New Clients: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.newClients, 'number')}</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--input)] text-[var(--muted-foreground)]">
              Contracted Rev: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.contractedRevenue, 'currency')}</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--input)] text-[var(--muted-foreground)]">
              Collected Rev: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.collectedRevenue, 'currency')}</span>
            </div>
          </div>
        </div>

        {/* Calculated KPIs */}
        <div>
          <h3 className="text-[var(--muted-foreground)] text-sm font-medium mb-3">Calculated KPIs</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 text-sm">
            <div className={`p-3 rounded-xl border ${getStatusColor(kpis.costPerImpression, 'costPerImpression')} text-[var(--muted-foreground)]`}>
              Cost/Impression: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.costPerImpression, 'currency')}</span>
            </div>
            <div className={`p-3 rounded-xl border ${getStatusColor(kpis.ctr, 'ctr')} text-[var(--muted-foreground)]`}>
              CTR: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.ctr, 'percentage')}</span>
            </div>
            <div className={`p-3 rounded-xl border ${getStatusColor(kpis.costPerClick, 'costPerClick')} text-[var(--muted-foreground)]`}>
              Cost/Click: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.costPerClick, 'currency')}</span>
            </div>
            <div className={`p-3 rounded-xl border ${getStatusColor(kpis.costPerMessage, 'costPerMessage')} text-[var(--muted-foreground)]`}>
              Cost/Message: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.costPerMessage, 'currency')}</span>
            </div>
            <div className={`p-3 rounded-xl border ${getStatusColor(kpis.costPer15CallBooked, 'costPer15CallBooked')} text-[var(--muted-foreground)]`}>
              Cost/15min Booked: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.costPer15CallBooked, 'currency')}</span>
            </div>
            <div className={`p-3 rounded-xl border ${getStatusColor(kpis.costPer15CallTaken, 'costPer15CallTaken')} text-[var(--muted-foreground)]`}>
              Cost/15min Taken: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.costPer15CallTaken, 'currency')}</span>
            </div>
            <div className={`p-3 rounded-xl border ${getStatusColor(kpis.sup15, 'sup15')} text-[var(--muted-foreground)]`}>
              15min SUP%: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.sup15, 'percentage')}</span>
            </div>
            <div className={`p-3 rounded-xl border ${getStatusColor(kpis.costPer60CallBooked, 'costPer60CallBooked')} text-[var(--muted-foreground)]`}>
              Cost/60min Booked: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.costPer60CallBooked, 'currency')}</span>
            </div>
            <div className={`p-3 rounded-xl border ${getStatusColor(kpis.costPer60CallTaken, 'costPer60CallTaken')} text-[var(--muted-foreground)]`}>
              Cost/60min Taken: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.costPer60CallTaken, 'currency')}</span>
            </div>
            <div className={`p-3 rounded-xl border ${getStatusColor(kpis.sup60, 'sup60')} text-[var(--muted-foreground)]`}>
              60min SUP%: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.sup60, 'percentage')}</span>
            </div>
            <div className={`p-3 rounded-xl border ${getStatusColor(kpis.callClosingRate, 'callClosingRate')} text-[var(--muted-foreground)]`}>
              Call Closing Rate: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.callClosingRate, 'percentage')}</span>
            </div>
            <div className={`p-3 rounded-xl border ${getStatusColor(kpis.messagesConversionRate, 'messagesConversionRate')} text-[var(--muted-foreground)]`}>
              Messages Conv Rate: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.messagesConversionRate, 'percentage')}</span>
            </div>
            <div className={`p-3 rounded-xl border ${getStatusColor(kpis.costPerNewClient, 'costPerNewClient')} text-[var(--muted-foreground)]`}>
              Cost/New Client: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.costPerNewClient, 'currency')}</span>
            </div>
            <div className={`p-3 rounded-xl border ${getStatusColor(kpis.contractedROI, 'contractedROI')} text-[var(--muted-foreground)]`}>
              Contracted ROI: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.contractedROI, 'percentage')}</span>
            </div>
            <div className={`p-3 rounded-xl border ${getStatusColor(kpis.collectedROI, 'collectedROI')} text-[var(--muted-foreground)]`}>
              Collected ROI: <span className="text-[var(--foreground)] font-semibold">{formatValue(kpis.collectedROI, 'percentage')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Daily table */}
      <div className="glass rounded-2xl border border-[var(--border)]/50 p-6">
        <h2 className="text-[var(--foreground)] font-medium mb-4">Daily Data for {month}</h2>
        {loading ? (
          <p className="text-[var(--muted-foreground)]">Loading…</p>
        ) : (
          <div className="overflow-auto">
            <table className="min-w-full text-sm">
              <thead className="text-[var(--muted-foreground)]">
                <tr>
                  {[
                    'Date', 'Total Ad Spend', 'Daily Ad Spend', 'Impressions', 'Clicks', 'Messages', 
                    '15 Booked', '15 Taken', '60 Booked', '60 Taken', 
                    'New Clients', 'Contracted Rev', 'Collected Rev', 'Funnel', 'Keywords', 'Notes'
                  ].map(h => (
                    <th key={h} className="px-3 py-2 text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-[var(--muted-foreground)]">
                {rows.sort((a,b) => a.date.localeCompare(b.date)).map((r) => (
                  <tr key={r.date} className="border-t border-[var(--border)]/50">
                    <td className="px-3 py-2">{r.date}</td>
                    <td className="px-3 py-2 font-medium">{formatValue(r.totalAdSpend || 0, 'currency')}</td>
                    <td className="px-3 py-2 text-[var(--muted-foreground)]">{formatValue(r.adSpend || 0, 'currency')}</td>
                    <td className="px-3 py-2">{r.impressions ?? 0}</td>
                    <td className="px-3 py-2">{r.linkClicks ?? 0}</td>
                    <td className="px-3 py-2">{r.messages ?? 0}</td>
                    <td className="px-3 py-2">{r.calls15Booked ?? 0}</td>
                    <td className="px-3 py-2">{r.calls15Taken ?? 0}</td>
                    <td className="px-3 py-2">{r.calls60Booked ?? 0}</td>
                    <td className="px-3 py-2">{r.calls60Taken ?? 0}</td>
                    <td className="px-3 py-2">{r.newClients ?? 0}</td>
                    <td className="px-3 py-2">{formatValue(r.contractedRevenue || 0, 'currency')}</td>
                    <td className="px-3 py-2">{formatValue(r.collectedRevenue || 0, 'currency')}</td>
                    <td className="px-3 py-2 max-w-32 truncate" title={r.funnel}>
                      {r.funnel ? (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium" style={{backgroundColor: 'color-mix(in srgb, var(--primary) 12%, transparent)', color: 'var(--primary)'}}>
                          🎯 {r.funnel}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="px-3 py-2 max-w-32 truncate" title={r.keywords}>{r.keywords || '-'}</td>
                    <td className="px-3 py-2 max-w-32 truncate" title={r.notes}>{r.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Funnel Modal */}
      {showFunnelModal && (
        <AddFunnelModal
          onClose={() => setShowFunnelModal(false)}
          onAdd={(funnelName: string) => {
            setActiveFunnelName(funnelName);
            setShowFunnelModal(false);
            // Add the new funnel to the list immediately
            if (!allFunnels.includes(funnelName)) {
              setAllFunnels(prev => [...prev, funnelName]);
            }
          }}
        />
      )}
    </div>
  );
}

// Add Funnel Modal Component
function AddFunnelModal({ onClose, onAdd }: { onClose: () => void; onAdd: (funnelName: string) => void }) {
  const [funnelName, setFunnelName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (funnelName.trim()) {
      onAdd(funnelName.trim());
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="glass rounded-2xl p-8 border border-white/10 w-full max-w-md">
        <h3 className="text-xl font-bold text-white mb-6">Add New Funnel</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Funnel Name</label>
            <input
              type="text"
              value={funnelName}
              onChange={(e) => setFunnelName(e.target.value)}
              className="w-full px-4 py-3 glass border border-white/10 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-pink-500 focus:border-pink-500/50 transition-all"
              placeholder="e.g., Q1 2024 Messenger Campaign"
              required
              autoFocus
            />
          </div>
          <div className="flex space-x-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-white/10 text-white rounded-xl hover:bg-white/10 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-3 text-white rounded-xl transition-all"
              style={{background: 'var(--gradient-2)'}}
            >
              Add Funnel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';

type DailyAdMetrics = {
  date: string; // YYYY-MM-DD
  adspend?: number;
  profileViews?: number;
  followers?: number;
  messagesSent?: number;
  calls15Booked?: number;
  calls15Taken?: number;
  calls60Booked?: number;
  calls60Taken?: number;
  newClients?: number;
  contractedRevenue?: number;
  collectedRevenue?: number;
};

function toCurrency(value: number | undefined): string {
  const n = value ?? 0;
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
}

function percent(numerator?: number, denominator?: number): string {
  if (!denominator || denominator === 0) return '0%';
  const v = ((numerator ?? 0) / denominator) * 100;
  return `${v.toFixed(2)}%`;
}

export default function AdTrackerPage() {
  const [month, setMonth] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; // YYYY-MM
  });
  const [rows, setRows] = useState<DailyAdMetrics[]>([]);
  const [form, setForm] = useState<DailyAdMetrics>(() => ({ date: new Date().toISOString().slice(0, 10) }));
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/ad-tracker?month=${month}`);
        const data = await res.json();
        if (data.success) setRows(data.data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [month]);

  const totals = useMemo(() => {
    const sum = (key: keyof DailyAdMetrics) => rows.reduce((acc, r) => acc + (Number(r[key]) || 0), 0);
    const adspend = sum('adspend');
    const profileViews = sum('profileViews');
    const followers = sum('followers');
    const messagesSent = sum('messagesSent');
    const calls15Booked = sum('calls15Booked');
    const calls15Taken = sum('calls15Taken');
    const calls60Booked = sum('calls60Booked');
    const calls60Taken = sum('calls60Taken');
    const newClients = sum('newClients');
    const contractedRevenue = sum('contractedRevenue');
    const collectedRevenue = sum('collectedRevenue');
    return {
      adspend,
      profileViews,
      followers,
      messagesSent,
      calls15Booked,
      calls15Taken,
      calls60Booked,
      calls60Taken,
      newClients,
      contractedRevenue,
      collectedRevenue,
      costPerProfileView: profileViews ? adspend / profileViews : 0,
      costPerFollower: followers ? adspend / followers : 0,
      costPerMessage: messagesSent ? adspend / messagesSent : 0,
      costPer15Booked: calls15Booked ? adspend / calls15Booked : 0,
      costPer15Taken: calls15Taken ? adspend / calls15Taken : 0,
      costPer60Booked: calls60Booked ? adspend / calls60Booked : 0,
      costPer60Taken: calls60Taken ? adspend / calls60Taken : 0,
      costPerNewClient: newClients ? adspend / newClients : 0,
      sup15: percent(calls15Taken, calls15Booked),
      sup60: percent(calls60Taken, calls60Booked),
      messageConversionRate: percent(newClients, messagesSent),
      callClosingRate: percent(newClients, calls60Taken || calls15Taken),
      contractedROI: percent(contractedRevenue, adspend || 0),
      collectedROI: percent(collectedRevenue, adspend || 0),
    };
  }, [rows]);

  const handleChange = (key: keyof DailyAdMetrics, value: string) => {
    setForm((prev) => ({ ...prev, [key]: key === 'date' ? value : Number(value) }));
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/ad-tracker', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        // refresh month
        const res2 = await fetch(`/api/ad-tracker?month=${month}`);
        const d2 = await res2.json();
        if (d2.success) setRows(d2.data);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-[var(--foreground)] text-2xl font-semibold">IG Ad Tracker</h1>
          <p className="text-[var(--muted-foreground)] text-sm">Enter daily metrics; totals and costs mirror your spreadsheet.</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-[var(--muted-foreground)] text-sm">Month</label>
          <input
            type="month"
            className="glass border border-[var(--border)]/50 rounded-xl px-3 py-2 text-[var(--foreground)] bg-[var(--input)]"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </div>
      </div>

      {/* Entry form */}
      <div className="glass rounded-2xl border border-[var(--border)]/50 p-6">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <div className="col-span-2">
            <label className="text-[var(--muted-foreground)] text-xs">Date</label>
            <input type="date" className="w-full rounded-xl glass border border-[var(--border)]/50 px-3 py-2 text-[var(--foreground)] bg-[var(--input)]" value={form.date}
              onChange={(e) => handleChange('date', e.target.value)} />
          </div>
          {[
            ['adspend', 'Adspend (USD)'],
            ['profileViews', 'Profile Views'],
            ['followers', 'Followers'],
            ['messagesSent', 'Messages Sent'],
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
                onChange={(e) => handleChange(key as keyof DailyAdMetrics, e.target.value)}
              />
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-end">
          <button onClick={save} disabled={saving} className="text-[var(--primary-foreground)] px-5 py-2 rounded-xl disabled:opacity-50" style={{background: 'var(--gradient-2)'}}>
            {saving ? 'Saving…' : 'Save Day'}
          </button>
        </div>
      </div>

      {/* Monthly totals */}
      <div className="glass rounded-2xl border border-[var(--border)]/50 p-6">
        <h2 className="text-[var(--foreground)] font-medium mb-4">Monthly Summary</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 text-sm">
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Adspend: <span className="text-[var(--foreground)] font-semibold">{toCurrency(totals.adspend)}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Profile Views: <span className="text-[var(--foreground)] font-semibold">{totals.profileViews}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Followers: <span className="text-[var(--foreground)] font-semibold">{totals.followers}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Messages: <span className="text-[var(--foreground)] font-semibold">{totals.messagesSent}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">15 Booked: <span className="text-[var(--foreground)] font-semibold">{totals.calls15Booked}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">15 Taken: <span className="text-[var(--foreground)] font-semibold">{totals.calls15Taken}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">60 Booked: <span className="text-[var(--foreground)] font-semibold">{totals.calls60Booked}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">60 Taken: <span className="text-[var(--foreground)] font-semibold">{totals.calls60Taken}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">New Clients: <span className="text-[var(--foreground)] font-semibold">{totals.newClients}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Contracted Rev: <span className="text-[var(--foreground)] font-semibold">{toCurrency(totals.contractedRevenue)}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Collected Rev: <span className="text-[var(--foreground)] font-semibold">{toCurrency(totals.collectedRevenue)}</span></div>
        </div>

        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 text-sm">
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Cost/Profile View: <span className="text-[var(--foreground)] font-semibold">{toCurrency(totals.costPerProfileView)}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Cost/Follower: <span className="text-[var(--foreground)] font-semibold">{toCurrency(totals.costPerFollower)}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Cost/Message: <span className="text-[var(--foreground)] font-semibold">{toCurrency(totals.costPerMessage)}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Cost per 15 Booked: <span className="text-[var(--foreground)] font-semibold">{toCurrency(totals.costPer15Booked)}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Cost per 15 Taken: <span className="text-[var(--foreground)] font-semibold">{toCurrency(totals.costPer15Taken)}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">15 SUP-%: <span className="text-[var(--foreground)] font-semibold">{totals.sup15}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Cost per 60 Booked: <span className="text-[var(--foreground)] font-semibold">{toCurrency(totals.costPer60Booked)}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Cost per 60 Taken: <span className="text-[var(--foreground)] font-semibold">{toCurrency(totals.costPer60Taken)}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">60 SUP-%: <span className="text-[var(--foreground)] font-semibold">{totals.sup60}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Call Closing Rate: <span className="text-[var(--foreground)] font-semibold">{totals.callClosingRate}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Messages Conversion Rate: <span className="text-[var(--foreground)] font-semibold">{totals.messageConversionRate}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Cost/New Client: <span className="text-[var(--foreground)] font-semibold">{toCurrency(totals.costPerNewClient)}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Contracted ROI: <span className="text-[var(--foreground)] font-semibold">{totals.contractedROI}</span></div>
          <div className="p-3 rounded-xl bg-[var(--muted)]/20 text-[var(--muted-foreground)]">Collected ROI: <span className="text-[var(--foreground)] font-semibold">{totals.collectedROI}</span></div>
        </div>
      </div>

      {/* Daily table */}
      <div className="glass rounded-2xl border border-[var(--border)]/50 p-6">
        <h2 className="text-[var(--foreground)] font-medium mb-4">Days in {month}</h2>
        {loading ? (
          <p className="text-[var(--muted-foreground)]">Loading…</p>
        ) : (
          <div className="overflow-auto">
            <table className="min-w-full text-sm">
              <thead className="text-[var(--muted-foreground)]">
                <tr>
                  {['Date','Adspend','Profile Views','Followers','Messages','15 Booked','15 Taken','60 Booked','60 Taken','New Clients','Contracted Rev','Collected Rev'].map(h => (
                    <th key={h} className="px-3 py-2 text-left whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-[var(--muted-foreground)]">
                {rows.sort((a,b)=>a.date.localeCompare(b.date)).map((r) => (
                  <tr key={r.date} className="border-t border-[var(--border)]/50">
                    <td className="px-3 py-2">{r.date}</td>
                    <td className="px-3 py-2">{toCurrency(r.adspend)}</td>
                    <td className="px-3 py-2">{r.profileViews ?? 0}</td>
                    <td className="px-3 py-2">{r.followers ?? 0}</td>
                    <td className="px-3 py-2">{r.messagesSent ?? 0}</td>
                    <td className="px-3 py-2">{r.calls15Booked ?? 0}</td>
                    <td className="px-3 py-2">{r.calls15Taken ?? 0}</td>
                    <td className="px-3 py-2">{r.calls60Booked ?? 0}</td>
                    <td className="px-3 py-2">{r.calls60Taken ?? 0}</td>
                    <td className="px-3 py-2">{r.newClients ?? 0}</td>
                    <td className="px-3 py-2">{toCurrency(r.contractedRevenue)}</td>
                    <td className="px-3 py-2">{toCurrency(r.collectedRevenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}



export type DailyMessengerAdMetrics = {
  date: string; // YYYY-MM-DD
  adSpend?: number; // Daily ad spend (calculated automatically)
  totalAdSpend?: number; // Cumulative total ad spend
  impressions?: number;
  linkClicks?: number;
  messages?: number;
  calls15Booked?: number;
  calls15Taken?: number;
  calls60Booked?: number;
  calls60Taken?: number;
  newClients?: number;
  contractedRevenue?: number;
  collectedRevenue?: number;
  keywords?: string; // Optional text field
  notes?: string; // Optional text field
  funnel?: string; // Campaign/funnel name for tracking attribution
};

export type MessengerAdKPIs = {
  // Raw totals
  adSpend: number;
  impressions: number;
  linkClicks: number;
  messages: number;
  calls15Booked: number;
  calls15Taken: number;
  calls60Booked: number;
  calls60Taken: number;
  newClients: number;
  contractedRevenue: number;
  collectedRevenue: number;
  
  // Calculated KPIs
  costPerImpression: number;
  ctr: number; // Click-through rate (percentage)
  costPerClick: number;
  costPerMessage: number;
  costPer15CallBooked: number;
  costPer15CallTaken: number;
  costPer60CallBooked: number;
  costPer60CallTaken: number;
  sup15: number; // 15-min show-up rate (percentage)
  sup60: number; // 60-min show-up rate (percentage)
  callClosingRate: number; // Percentage
  messagesConversionRate: number; // Percentage
  costPerNewClient: number;
  contractedROI: number; // Percentage
  collectedROI: number; // Percentage
};

export type KPITarget = {
  metric: keyof MessengerAdKPIs;
  name: string;
  target: number; // Minimum acceptable value
  max?: number; // Maximum before it's considered poor
  unit: 'currency' | 'percentage' | 'number';
  comparison: 'greater' | 'less'; // Whether target should be greater than or less than the value
  guidance?: string; // Advice when outside target range
};

export const KPI_TARGETS: KPITarget[] = [
  {
    metric: 'costPerImpression',
    name: 'Cost per Impression',
    target: 30,
    comparison: 'less',
    unit: 'currency',
    guidance: 'Reduce audience size or improve ad relevance'
  },
  {
    metric: 'ctr',
    name: 'Click-Through Rate (CTR)',
    target: 1,
    comparison: 'greater',
    unit: 'percentage',
    guidance: 'Improve creative or copy first; if still low, consider revising the offer'
  },
  {
    metric: 'costPerClick',
    name: 'Cost per Click (CPC)',
    target: 4,
    comparison: 'less',
    unit: 'currency',
    guidance: 'Optimize targeting or improve ad creative'
  },
  {
    metric: 'costPerMessage',
    name: 'Cost per Message',
    target: 10,
    max: 30,
    comparison: 'less',
    unit: 'currency',
    guidance: 'Improve landing page or offer relevance'
  },
  {
    metric: 'costPer15CallBooked',
    name: 'Cost per 15-min Call Booked',
    target: 100,
    max: 200,
    comparison: 'less',
    unit: 'currency',
    guidance: 'Optimize message-to-call conversion'
  },
  {
    metric: 'costPer15CallTaken',
    name: 'Cost per 15-min Call Taken',
    target: 150,
    max: 300,
    comparison: 'less',
    unit: 'currency',
    guidance: 'Improve show-up rate or booking process'
  },
  {
    metric: 'costPer60CallBooked',
    name: 'Cost per 60-min Call Booked',
    target: 200,
    max: 400,
    comparison: 'less',
    unit: 'currency',
    guidance: 'Optimize call booking funnel'
  },
  {
    metric: 'costPer60CallTaken',
    name: 'Cost per 60-min Call Taken',
    target: 250,
    max: 500,
    comparison: 'less',
    unit: 'currency',
    guidance: 'Improve show-up rate or booking quality'
  },
  {
    metric: 'sup15',
    name: '15-min Show-Up Rate',
    target: 65,
    comparison: 'greater',
    unit: 'percentage',
    guidance: 'Improve booking confirmation and reminder process'
  },
  {
    metric: 'sup60',
    name: '60-min Show-Up Rate',
    target: 75,
    comparison: 'greater',
    unit: 'percentage',
    guidance: 'Enhance pre-call engagement and value communication'
  },
  {
    metric: 'callClosingRate',
    name: 'Call Closing Rate',
    target: 30,
    comparison: 'greater',
    unit: 'percentage',
    guidance: 'Improve sales process or lead qualification'
  },
  {
    metric: 'costPerNewClient',
    name: 'Cost per New Client',
    target: 750,
    max: 1500,
    comparison: 'less',
    unit: 'currency',
    guidance: 'Optimize entire funnel from ad to close'
  },
  {
    metric: 'contractedROI',
    name: 'Contracted ROI',
    target: 400,
    comparison: 'greater',
    unit: 'percentage',
    guidance: 'Increase contract values or reduce acquisition costs'
  },
  {
    metric: 'collectedROI',
    name: 'Collected ROI',
    target: 200,
    comparison: 'greater',
    unit: 'percentage',
    guidance: 'Improve payment collection or reduce acquisition costs'
  }
];

// Calculate daily ad spend from cumulative totals
export function calculateDailyAdSpend(rows: DailyMessengerAdMetrics[]): DailyMessengerAdMetrics[] {
  // Sort by date to ensure proper calculation
  const sortedRows = [...rows].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  
  return sortedRows.map((row, index) => {
    if (!row.totalAdSpend) return row;
    
    // Calculate daily spend as difference from previous day
    const previousTotal = index > 0 ? sortedRows[index - 1].totalAdSpend || 0 : 0;
    const dailySpend = row.totalAdSpend - previousTotal;
    
    return {
      ...row,
      adSpend: Math.max(0, dailySpend) // Ensure non-negative
    };
  });
}

export function calculateKPIs(rows: DailyMessengerAdMetrics[]): MessengerAdKPIs {
  // First calculate daily ad spend from cumulative totals
  const rowsWithDailySpend = calculateDailyAdSpend(rows);
  
  const sum = (key: keyof DailyMessengerAdMetrics) => 
    rowsWithDailySpend.reduce((acc, r) => acc + (Number(r[key]) || 0), 0);

  const adSpend = sum('adSpend');
  const impressions = sum('impressions');
  const linkClicks = sum('linkClicks');
  const messages = sum('messages');
  const calls15Booked = sum('calls15Booked');
  const calls15Taken = sum('calls15Taken');
  const calls60Booked = sum('calls60Booked');
  const calls60Taken = sum('calls60Taken');
  const newClients = sum('newClients');
  const contractedRevenue = sum('contractedRevenue');
  const collectedRevenue = sum('collectedRevenue');

  return {
    // Raw totals
    adSpend,
    impressions,
    linkClicks,
    messages,
    calls15Booked,
    calls15Taken,
    calls60Booked,
    calls60Taken,
    newClients,
    contractedRevenue,
    collectedRevenue,
    
    // Calculated KPIs
    costPerImpression: impressions ? adSpend / impressions : 0,
    ctr: impressions ? (linkClicks / impressions) * 100 : 0,
    costPerClick: linkClicks ? adSpend / linkClicks : 0,
    costPerMessage: messages ? adSpend / messages : 0,
    costPer15CallBooked: calls15Booked ? adSpend / calls15Booked : 0,
    costPer15CallTaken: calls15Taken ? adSpend / calls15Taken : 0,
    costPer60CallBooked: calls60Booked ? adSpend / calls60Booked : 0,
    costPer60CallTaken: calls60Taken ? adSpend / calls60Taken : 0,
    sup15: calls15Booked ? (calls15Taken / calls15Booked) * 100 : 0,
    sup60: calls60Booked ? (calls60Taken / calls60Booked) * 100 : 0,
    callClosingRate: calls60Taken ? (newClients / calls60Taken) * 100 : 0,
    messagesConversionRate: messages ? (newClients / messages) * 100 : 0,
    costPerNewClient: newClients ? adSpend / newClients : 0,
    contractedROI: adSpend ? (contractedRevenue / adSpend) * 100 : 0,
    collectedROI: adSpend ? (collectedRevenue / adSpend) * 100 : 0,
  };
}

export function formatValue(value: number, unit: 'currency' | 'percentage' | 'number'): string {
  if (value === 0 || !isFinite(value)) return unit === 'currency' ? '$0.00' : '0';
  
  switch (unit) {
    case 'currency':
      return value.toLocaleString(undefined, { 
        style: 'currency', 
        currency: 'USD', 
        maximumFractionDigits: 2 
      });
    case 'percentage':
      return `${value.toFixed(2)}%`;
    case 'number':
      return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
    default:
      return value.toString();
  }
}

export function getKPIStatus(value: number, target: KPITarget): 'good' | 'warning' | 'poor' {
  if (!isFinite(value) || value === 0) return 'poor';
  
  if (target.comparison === 'greater') {
    if (value >= target.target) return 'good';
    return 'poor';
  } else {
    if (value <= target.target) return 'good';
    if (target.max && value <= target.max) return 'warning';
    return 'poor';
  }
}

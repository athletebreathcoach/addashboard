export interface FeeTypeInfo {
  name: string;
  category: string;
  description: string;
  explanation: string;
  triggers: string[];
  isAvoidable: boolean;
}

export const STRIPE_FEE_TYPES: Record<string, FeeTypeInfo> = {
  // Payment Processing Fees
  stripe_fee: {
    name: "Payment Processing Fee",
    category: "Payment Processing",
    description: "Standard Stripe processing fee for card payments",
    explanation: "This is Stripe's main revenue - charged on every successful card payment",
    triggers: ["Credit card payments", "Debit card payments", "Digital wallet payments"],
    isAvoidable: false,
  },
  
  // International & Currency Fees
  international_fee: {
    name: "International Card Fee",
    category: "International",
    description: "Additional fee for cards issued outside the US",
    explanation: "Extra 1% fee when customers use non-US issued cards",
    triggers: ["Non-US issued cards", "International customers"],
    isAvoidable: false,
  },
  
  currency_conversion: {
    name: "Currency Conversion Fee",
    category: "International",
    description: "Fee for converting between currencies",
    explanation: "1% fee when accepting payments in currencies other than your settlement currency",
    triggers: ["Multi-currency payments", "Foreign currency transactions"],
    isAvoidable: true, // Can avoid by setting up multi-currency
  },
  
  // Subscription & Billing Fees
  invoice_fee: {
    name: "Invoice Fee",
    category: "Invoicing",
    description: "Fee for using Stripe Invoicing",
    explanation: "0.4% fee for invoices sent through Stripe's invoicing system",
    triggers: ["Stripe Invoicing", "Emailed invoices", "Invoice payment links"],
    isAvoidable: true,
  },
  
  // Dispute & Risk Fees
  chargeback_fee: {
    name: "Chargeback Fee",
    category: "Disputes",
    description: "Fee charged when a customer disputes a payment",
    explanation: "$15 fee per chargeback, even if you win the dispute",
    triggers: ["Customer disputes", "Bank chargebacks", "Fraudulent claims"],
    isAvoidable: true, // Can be reduced with better practices
  },
  
  // Platform & Connect Fees
  application_fee: {
    name: "Platform Application Fee",
    category: "Connect/Marketplace",
    description: "Fee taken by a platform or marketplace",
    explanation: "Fees set by platforms when processing payments for connected accounts",
    triggers: ["Stripe Connect platforms", "Marketplace transactions"],
    isAvoidable: false, // Set by platform
  },
  
  connect_fee: {
    name: "Connect Platform Fee",
    category: "Connect/Marketplace",
    description: "Additional fee for Stripe Connect usage",
    explanation: "Extra fee for using Stripe Connect to process payments for others",
    triggers: ["Multi-party payments", "Platform businesses", "Marketplace transactions"],
    isAvoidable: false,
  },
  
  // Tax & Government Fees
  tax: {
    name: "Sales Tax",
    category: "Tax",
    description: "Sales tax on Stripe services and usage fees",
    explanation: "Government-required tax on Stripe's services and platform usage fees (varies by location). Often appears as tax on daily usage billing.",
    triggers: ["Location-based tax requirements", "Tax on usage fees", "Service usage tax"],
    isAvoidable: false,
  },
  
  // Radar & Fraud Prevention
  radar_fee: {
    name: "Radar Fraud Prevention",
    category: "Fraud Prevention",
    description: "Fee for advanced fraud protection",
    explanation: "0.05¢ per transaction for enhanced fraud screening",
    triggers: ["Radar for Fraud Teams", "Advanced fraud rules"],
    isAvoidable: true,
  },
  
  // Terminal & In-Person
  terminal_fee: {
    name: "Terminal Processing Fee",
    category: "In-Person",
    description: "Fee for in-person card reader transactions",
    explanation: "Different rates for in-person vs online transactions",
    triggers: ["Stripe Terminal", "Card readers", "In-person payments"],
    isAvoidable: false,
  },
  
  // Premium Features
  sigma_fee: {
    name: "Sigma Query Fee",
    category: "Analytics",
    description: "Fee for custom SQL queries on your data",
    explanation: "Usage fee for Stripe Sigma custom reporting queries",
    triggers: ["Custom SQL queries", "Advanced reporting"],
    isAvoidable: true,
  },
  
  // Other Service Fees
  usage_fee: {
    name: "Platform Usage Fee",
    category: "Platform Usage",
    description: "Stripe platform usage and service fees",
    explanation: "Daily billing for Stripe platform usage, premium features, API calls, and service consumption. These appear as negative balance transactions.",
    triggers: ["API usage over free tier", "Premium feature usage", "Platform service consumption", "Daily billing cycles"],
    isAvoidable: true,
  },
  
  instant_payout_fee: {
    name: "Instant Payout Fee",
    category: "Payouts",
    description: "Fee for instant bank transfers",
    explanation: "1% fee (min $0.50) for getting your money instantly instead of waiting 2 days",
    triggers: ["Instant payouts", "Same-day transfers"],
    isAvoidable: true,
  },
  
  ach_return_fee: {
    name: "ACH Return Fee",
    category: "Banking",
    description: "Fee when ACH transfers are returned",
    explanation: "$5 fee when bank transfers fail or are returned",
    triggers: ["Failed bank transfers", "Insufficient funds", "Invalid account info"],
    isAvoidable: true,
  },
};

export function getFeeTypeInfo(feeType: string): FeeTypeInfo {
  return STRIPE_FEE_TYPES[feeType] || {
    name: formatFeeTypeName(feeType),
    category: "Other",
    description: "Unknown fee type",
    explanation: "This fee type is not yet documented in our system",
    triggers: ["Unknown triggers"],
    isAvoidable: false,
  };
}

export function formatFeeTypeName(type: string): string {
  return type.split('_').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ');
}

export function categorizeFees(feesByType: Record<string, any>) {
  const categories: Record<string, {
    totalAmount: number;
    fees: Array<{ type: string; amount: number; info: FeeTypeInfo }>;
  }> = {};

  Object.entries(feesByType).forEach(([type, data]) => {
    const info = getFeeTypeInfo(type);
    
    if (!categories[info.category]) {
      categories[info.category] = {
        totalAmount: 0,
        fees: [],
      };
    }
    
    categories[info.category].totalAmount += data.amount;
    categories[info.category].fees.push({
      type,
      amount: data.amount,
      info,
    });
  });

  return categories;
} 
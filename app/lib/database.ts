import fs from 'fs';
import path from 'path';
import { getWritableDataDir, ensureDir } from './serverPaths';

export const runtime = 'nodejs';

// Database file paths
const DB_DIR = getWritableDataDir();
const CUSTOMERS_FILE = path.join(DB_DIR, 'customers.json');
const SUBSCRIPTIONS_FILE = path.join(DB_DIR, 'subscriptions.json');
const PRODUCTS_FILE = path.join(DB_DIR, 'products.json');
const INVOICES_FILE = path.join(DB_DIR, 'invoices.json');

// Ensure data directory exists
ensureDir(DB_DIR);

// Initialize empty files if they don't exist
const initializeFile = (filePath: string) => {
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify([], null, 2));
  }
};

initializeFile(CUSTOMERS_FILE);
initializeFile(SUBSCRIPTIONS_FILE);
initializeFile(PRODUCTS_FILE);
initializeFile(INVOICES_FILE);

// Types
export interface Customer {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    postal_code?: string;
    country?: string;
  };
  created: number;
  updated: number;
  metadata?: Record<string, any>;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  active: boolean;
  created: number;
  updated: number;
  metadata?: Record<string, any>;
  prices?: Price[];
}

export interface Price {
  id: string;
  product_id: string;
  nickname: string;
  unit_amount: number; // in cents
  currency: string;
  recurring?: {
    interval: 'day' | 'week' | 'month' | 'year';
    interval_count: number;
  };
  active: boolean;
  created: number;
  updated: number;
}

export interface Subscription {
  id: string;
  customer_id: string;
  status: 'active' | 'canceled' | 'past_due' | 'unpaid' | 'trialing';
  current_period_start: number;
  current_period_end: number;
  created: number;
  updated: number;
  canceled_at?: number;
  trial_start?: number;
  trial_end?: number;
  items: Array<{
    id: string;
    price_id: string;
    quantity: number;
  }>;
  metadata?: Record<string, any>;
}

export interface Invoice {
  id: string;
  customer_id: string;
  subscription_id?: string;
  status: 'draft' | 'open' | 'paid' | 'uncollectible' | 'void';
  amount_due: number; // in cents
  amount_paid: number; // in cents
  currency: string;
  created: number;
  due_date: number;
  paid_at?: number;
  items: Array<{
    id: string;
    price_id: string;
    quantity: number;
    amount: number; // in cents
  }>;
  metadata?: Record<string, any>;
}

// Database operations
export class Database {
  // Customer operations
  static async getCustomers(): Promise<Customer[]> {
    const data = fs.readFileSync(CUSTOMERS_FILE, 'utf8');
    return JSON.parse(data);
  }

  static async getCustomer(id: string): Promise<Customer | null> {
    const customers = await this.getCustomers();
    return customers.find(c => c.id === id) || null;
  }

  static async createCustomer(customer: Omit<Customer, 'id' | 'created' | 'updated'>): Promise<Customer> {
    const customers = await this.getCustomers();
    const newCustomer: Customer = {
      ...customer,
      id: `cust_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      created: Math.floor(Date.now() / 1000),
      updated: Math.floor(Date.now() / 1000),
    };
    customers.push(newCustomer);
    fs.writeFileSync(CUSTOMERS_FILE, JSON.stringify(customers, null, 2));
    return newCustomer;
  }

  static async updateCustomer(id: string, updates: Partial<Customer>): Promise<Customer | null> {
    const customers = await this.getCustomers();
    const index = customers.findIndex(c => c.id === id);
    if (index === -1) return null;
    
    customers[index] = {
      ...customers[index],
      ...updates,
      updated: Math.floor(Date.now() / 1000),
    };
    fs.writeFileSync(CUSTOMERS_FILE, JSON.stringify(customers, null, 2));
    return customers[index];
  }

  // Product operations
  static async getProducts(): Promise<Product[]> {
    const data = fs.readFileSync(PRODUCTS_FILE, 'utf8');
    return JSON.parse(data);
  }

  static async getProduct(id: string): Promise<Product | null> {
    const products = await this.getProducts();
    return products.find(p => p.id === id) || null;
  }

  static async createProduct(product: Omit<Product, 'id' | 'created' | 'updated'>): Promise<Product> {
    const products = await this.getProducts();
    const newProduct: Product = {
      ...product,
      id: `prod_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      created: Math.floor(Date.now() / 1000),
      updated: Math.floor(Date.now() / 1000),
    };
    products.push(newProduct);
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2));
    return newProduct;
  }

  // Price operations (stored with products for simplicity)
  static async getPrices(): Promise<Price[]> {
    const data = fs.readFileSync(PRODUCTS_FILE, 'utf8');
    const products = JSON.parse(data);
    return products.flatMap((p: any) => p.prices || []);
  }

  static async createPrice(price: Omit<Price, 'id' | 'created' | 'updated'>): Promise<Price> {
    const products = await this.getProducts();
    const productIndex = products.findIndex(p => p.id === price.product_id);
    if (productIndex === -1) throw new Error('Product not found');
    
    const newPrice: Price = {
      ...price,
      id: `price_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      created: Math.floor(Date.now() / 1000),
      updated: Math.floor(Date.now() / 1000),
    };
    
    if (!products[productIndex].prices) {
      products[productIndex].prices = [];
    }
    products[productIndex].prices.push(newPrice);
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2));
    return newPrice;
  }

  // Subscription operations
  static async getSubscriptions(): Promise<Subscription[]> {
    const data = fs.readFileSync(SUBSCRIPTIONS_FILE, 'utf8');
    return JSON.parse(data);
  }

  static async getSubscription(id: string): Promise<Subscription | null> {
    const subscriptions = await this.getSubscriptions();
    return subscriptions.find(s => s.id === id) || null;
  }

  static async createSubscription(subscription: Omit<Subscription, 'id' | 'created' | 'updated'>): Promise<Subscription> {
    const subscriptions = await this.getSubscriptions();
    const newSubscription: Subscription = {
      ...subscription,
      id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      created: Math.floor(Date.now() / 1000),
      updated: Math.floor(Date.now() / 1000),
    };
    subscriptions.push(newSubscription);
    fs.writeFileSync(SUBSCRIPTIONS_FILE, JSON.stringify(subscriptions, null, 2));
    return newSubscription;
  }

  static async updateSubscription(id: string, updates: Partial<Subscription>): Promise<Subscription | null> {
    const subscriptions = await this.getSubscriptions();
    const index = subscriptions.findIndex(s => s.id === id);
    if (index === -1) return null;
    
    subscriptions[index] = {
      ...subscriptions[index],
      ...updates,
      updated: Math.floor(Date.now() / 1000),
    };
    fs.writeFileSync(SUBSCRIPTIONS_FILE, JSON.stringify(subscriptions, null, 2));
    return subscriptions[index];
  }

  static async cancelSubscription(id: string): Promise<Subscription | null> {
    return this.updateSubscription(id, {
      status: 'canceled',
      canceled_at: Math.floor(Date.now() / 1000),
    });
  }

  // Invoice operations
  static async getInvoices(): Promise<Invoice[]> {
    const data = fs.readFileSync(INVOICES_FILE, 'utf8');
    return JSON.parse(data);
  }

  static async createInvoice(invoice: Omit<Invoice, 'id' | 'created'>): Promise<Invoice> {
    const invoices = await this.getInvoices();
    const newInvoice: Invoice = {
      ...invoice,
      id: `inv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      created: Math.floor(Date.now() / 1000),
    };
    invoices.push(newInvoice);
    fs.writeFileSync(INVOICES_FILE, JSON.stringify(invoices, null, 2));
    return newInvoice;
  }

  static async markInvoiceAsPaid(id: string): Promise<Invoice | null> {
    const invoices = await this.getInvoices();
    const index = invoices.findIndex(i => i.id === id);
    if (index === -1) return null;
    
    invoices[index] = {
      ...invoices[index],
      status: 'paid',
      amount_paid: invoices[index].amount_due,
      paid_at: Math.floor(Date.now() / 1000),
    };
    fs.writeFileSync(INVOICES_FILE, JSON.stringify(invoices, null, 2));
    return invoices[index];
  }
} 
'use client';

import { useState } from 'react';

export default function SetupPage() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const createSampleData = async () => {
    setLoading(true);
    setMessage(null);

    try {
      // Create sample customers
      const customers = [
        { name: 'John Smith', email: 'john@example.com', phone: '+1-555-0123' },
        { name: 'Sarah Johnson', email: 'sarah@example.com', phone: '+1-555-0124' },
        { name: 'Mike Wilson', email: 'mike@example.com', phone: '+1-555-0125' },
      ];

      for (const customer of customers) {
        await fetch('/api/customers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(customer),
        });
      }

      // Create sample products
      const products = [
        { name: 'Basic Plan', description: 'Essential features for small businesses' },
        { name: 'Pro Plan', description: 'Advanced features for growing businesses' },
        { name: 'Enterprise Plan', description: 'Full-featured solution for large organizations' },
      ];

      const createdProducts = [];
      for (const product of products) {
        const response = await fetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(product),
        });
        const data = await response.json();
        if (data.success) {
          createdProducts.push(data.data);
        }
      }

      // Create sample prices
      const prices = [
        { product_id: createdProducts[0].id, nickname: 'Monthly', unit_amount: 2900, currency: 'usd', recurring: { interval: 'month', interval_count: 1 } },
        { product_id: createdProducts[0].id, nickname: 'Yearly', unit_amount: 29000, currency: 'usd', recurring: { interval: 'year', interval_count: 1 } },
        { product_id: createdProducts[1].id, nickname: 'Monthly', unit_amount: 7900, currency: 'usd', recurring: { interval: 'month', interval_count: 1 } },
        { product_id: createdProducts[1].id, nickname: 'Yearly', unit_amount: 79000, currency: 'usd', recurring: { interval: 'year', interval_count: 1 } },
        { product_id: createdProducts[2].id, nickname: 'Monthly', unit_amount: 19900, currency: 'usd', recurring: { interval: 'month', interval_count: 1 } },
        { product_id: createdProducts[2].id, nickname: 'Yearly', unit_amount: 199000, currency: 'usd', recurring: { interval: 'year', interval_count: 1 } },
      ];

      for (const price of prices) {
        await fetch('/api/prices', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(price),
        });
      }

      setMessage('✅ Sample data created successfully! You can now create subscriptions.');
    } catch (error) {
      setMessage('❌ Error creating sample data: ' + error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">
          Custom Subscription System Setup
        </h1>

        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-6 mb-8">
          <h2 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-4">
            🎉 No Stripe Fees!
          </h2>
          <p className="text-blue-800 dark:text-blue-200 mb-4">
            This custom subscription system runs entirely on your own infrastructure. 
            No Stripe subscription fees, no external dependencies for subscription management.
          </p>
          <ul className="text-blue-800 dark:text-blue-200 space-y-2">
            <li>✅ All data stored locally in JSON files</li>
            <li>✅ Full subscription lifecycle management</li>
            <li>✅ Customer and product management</li>
            <li>✅ Billing period calculations</li>
            <li>✅ No monthly fees or transaction costs</li>
          </ul>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Quick Setup
          </h2>
          
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Click the button below to create sample customers, products, and pricing plans. 
            This will give you a starting point to test the subscription system.
          </p>

          <button
            onClick={createSampleData}
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-6 py-3 rounded-lg font-medium transition-colors"
          >
            {loading ? 'Creating Sample Data...' : 'Create Sample Data'}
          </button>

          {message && (
            <div className={`mt-4 p-4 rounded-lg ${
              message.includes('✅') 
                ? 'bg-green-50 border border-green-200 text-green-700' 
                : 'bg-red-50 border border-red-200 text-red-700'
            }`}>
              {message}
            </div>
          )}
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              Next Steps
            </h3>
            <ol className="text-gray-600 dark:text-gray-400 space-y-2">
              <li>1. Create sample data (above)</li>
              <li>2. Go to <a href="/subscriptions" className="text-blue-600 hover:underline">Subscriptions</a></li>
              <li>3. Create your first subscription</li>
              <li>4. Manage customers and products</li>
            </ol>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              Data Storage
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-3">
              All data is stored in JSON files in the <code className="bg-gray-100 px-1 rounded">data/</code> directory:
            </p>
            <ul className="text-sm text-gray-500 space-y-1">
              <li>• customers.json</li>
              <li>• products.json</li>
              <li>• subscriptions.json</li>
              <li>• invoices.json</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
} 
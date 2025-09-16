'use client';

import { useState, useEffect } from 'react';

export default function TestStripePage() {
  const [connectionStatus, setConnectionStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    testConnection();
  }, []);

  const testConnection = async () => {
    try {
      // Test Stripe connection
      const testResponse = await fetch('/api/stripe/test');
      const testData = await testResponse.json();
      
      if (testData.success) {
        setConnectionStatus('success');
        
        // Fetch customers and products from Stripe
        const [customersResponse, productsResponse] = await Promise.all([
          fetch('/api/customers'),
          fetch('/api/products')
        ]);
        
        const customersData = await customersResponse.json();
        const productsData = await productsResponse.json();
        
        if (customersData.success) {
          setCustomers(customersData.data);
        }
        
        if (productsData.success) {
          setProducts(productsData.data.products);
        }
      } else {
        setConnectionStatus('error');
        setError(testData.error || 'Connection failed');
      }
    } catch (err) {
      setConnectionStatus('error');
      setError('Failed to connect to Stripe');
    }
  };

  if (connectionStatus === 'loading') {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Testing Stripe Connection...</h1>
        <div className="animate-pulse">Loading...</div>
      </div>
    );
  }

  if (connectionStatus === 'error') {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4 text-red-600">Stripe Connection Failed</h1>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <p className="text-red-700">{error}</p>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <h3 className="font-semibold text-yellow-800 mb-2">To fix this:</h3>
          <ol className="list-decimal list-inside text-yellow-700 space-y-1">
            <li>Create a <code>.env.local</code> file in your project root</li>
            <li>Add your Stripe secret key: <code>STRIPE_SECRET_KEY=sk_test_your_key_here</code></li>
            <li>Restart your development server</li>
            <li>Refresh this page</li>
          </ol>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4 text-green-600">✅ Stripe Connection Successful!</h1>
      
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <h2 className="text-lg font-semibold text-blue-900 mb-2">Hybrid System Active</h2>
        <p className="text-blue-800">
          This system uses your existing Stripe customers and products, but manages subscriptions locally to avoid Stripe fees.
        </p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Your Stripe Customers ({customers.length})</h2>
          {customers.length > 0 ? (
            <div className="space-y-2">
              {customers.slice(0, 5).map((customer) => (
                <div key={customer.id} className="p-3 bg-gray-50 rounded">
                  <p className="font-medium">{customer.name || 'No name'}</p>
                  <p className="text-sm text-gray-600">{customer.email}</p>
                </div>
              ))}
              {customers.length > 5 && (
                <p className="text-sm text-gray-500">... and {customers.length - 5} more</p>
              )}
            </div>
          ) : (
            <p className="text-gray-500">No customers found in Stripe</p>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Your Stripe Products ({products.length})</h2>
          {products.length > 0 ? (
            <div className="space-y-2">
              {products.slice(0, 5).map((product) => (
                <div key={product.id} className="p-3 bg-gray-50 rounded">
                  <p className="font-medium">{product.name}</p>
                  <p className="text-sm text-gray-600">{product.description || 'No description'}</p>
                </div>
              ))}
              {products.length > 5 && (
                <p className="text-sm text-gray-500">... and {products.length - 5} more</p>
              )}
            </div>
          ) : (
            <p className="text-gray-500">No products found in Stripe</p>
          )}
        </div>
      </div>

      <div className="mt-6 bg-green-50 border border-green-200 rounded-lg p-4">
        <h3 className="font-semibold text-green-800 mb-2">Ready to Create Subscriptions!</h3>
        <p className="text-green-700 mb-3">
          Your Stripe connection is working. You can now create subscriptions using your existing Stripe customers and products, 
          but the subscriptions will be managed locally to avoid Stripe fees.
        </p>
        <a 
          href="/subscriptions" 
          className="inline-block bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition-colors"
        >
          Go to Subscriptions Page
        </a>
      </div>

      <div className="mt-6 bg-purple-50 border border-purple-200 rounded-lg p-4">
        <h3 className="font-semibold text-purple-800 mb-2">How This Works</h3>
        <ul className="text-purple-700 space-y-1">
          <li>✅ Uses your existing Stripe customers (no migration needed)</li>
          <li>✅ Uses your existing Stripe products and pricing</li>
          <li>✅ Creates subscriptions locally (no Stripe subscription fees)</li>
          <li>✅ Tracks billing periods and subscription status</li>
          <li>✅ You can still use Stripe for payments when needed</li>
        </ul>
      </div>
    </div>
  );
} 
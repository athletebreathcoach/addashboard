'use client';

import { useState, useEffect } from 'react';
import CustomCreateSubscriptionModal from './CustomCreateSubscriptionModal';

interface Customer {
  id: string;
  name: string;
  email: string;
  phone?: string;
  created: number;
  updated: number;
}

interface Price {
  id: string;
  product_id: string;
  nickname: string;
  unit_amount: number;
  currency: string;
  recurring?: {
    interval: 'day' | 'week' | 'month' | 'year';
    interval_count: number;
  };
  active: boolean;
}

interface Subscription {
  id: string;
  customer_id: string;
  customer?: Customer;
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
    price?: Price;
    quantity: number;
  }>;
  metadata?: Record<string, any>;
}

export default function CustomSubscriptionManager() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    fetchSubscriptions();
    fetchCustomers();
  }, [selectedStatus]);

  const fetchSubscriptions = async () => {
    try {
      setLoading(true);
      const statusParam = selectedStatus === 'all' ? '' : selectedStatus;
      const response = await fetch(`/api/subscriptions?status=${statusParam}`);
      const data = await response.json();
      
      if (data.success) {
        setSubscriptions(data.data);
      } else {
        setError(data.error || 'Failed to fetch subscriptions');
        console.error('Subscription fetch error:', data);
      }
    } catch (err) {
      setError('Error fetching subscriptions');
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const response = await fetch('/api/customers');
      const data = await response.json();
      
      if (data.success) {
        setCustomers(data.data);
      }
    } catch (err) {
      console.error('Error fetching customers:', err);
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleDateString();
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amount / 100);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'canceled':
        return 'bg-red-100 text-red-800';
      case 'past_due':
        return 'bg-yellow-100 text-yellow-800';
      case 'unpaid':
        return 'bg-orange-100 text-orange-800';
      case 'trialing':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleCancelSubscription = async (subscriptionId: string) => {
    try {
      const response = await fetch(`/api/subscriptions/${subscriptionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'cancel' }),
      });

      const data = await response.json();
      if (data.success) {
        fetchSubscriptions();
      } else {
        setError(data.error || 'Failed to cancel subscription');
      }
    } catch (err) {
      setError('Error canceling subscription');
    }
  };

  const handleReactivateSubscription = async (subscriptionId: string) => {
    try {
      const response = await fetch(`/api/subscriptions/${subscriptionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'reactivate' }),
      });

      const data = await response.json();
      if (data.success) {
        fetchSubscriptions();
      } else {
        setError(data.error || 'Failed to reactivate subscription');
      }
    } catch (err) {
      setError('Error reactivating subscription');
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Custom Subscription Management
        </h2>
        <div className="flex gap-2">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="canceled">Canceled</option>
            <option value="past_due">Past Due</option>
            <option value="unpaid">Unpaid</option>
            <option value="trialing">Trialing</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {subscriptions.map((subscription) => (
          <div
            key={subscription.id}
            className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <div className="flex justify-between items-start mb-3">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white">
                  {subscription.customer?.name || 'Unknown Customer'}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Subscription {subscription.id.slice(-8)} • {subscription.customer?.email || 'No email'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(subscription.status)}`}>
                  {subscription.status}
                </span>
                <div className="flex gap-1">
                  {subscription.status === 'active' && (
                    <button
                      onClick={() => handleCancelSubscription(subscription.id)}
                      className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
                    >
                      Cancel
                    </button>
                  )}
                  {subscription.status === 'canceled' && (
                    <button
                      onClick={() => handleReactivateSubscription(subscription.id)}
                      className="px-2 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200"
                    >
                      Reactivate
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-gray-500 dark:text-gray-400">Current Period:</span>
                <p className="font-medium">
                  {formatDate(subscription.current_period_start)} - {formatDate(subscription.current_period_end)}
                </p>
              </div>
              <div>
                <span className="text-gray-500 dark:text-gray-400">Created:</span>
                <p className="font-medium">{formatDate(subscription.created)}</p>
              </div>
              <div>
                <span className="text-gray-500 dark:text-gray-400">Items:</span>
                <div className="space-y-1">
                  {subscription.items.map((item) => (
                    <p key={item.id} className="font-medium">
                      {item.price?.nickname || 'Product'} - {formatCurrency(item.price?.unit_amount || 0, item.price?.currency || 'usd')}
                      {item.price?.recurring && ` / ${item.price.recurring.interval}`} (x{item.quantity})
                    </p>
                  ))}
                </div>
              </div>
            </div>

            {subscription.canceled_at && (
              <div className="mt-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded">
                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                  ⚠️ This subscription was canceled on {formatDate(subscription.canceled_at)}
                </p>
              </div>
            )}

            {subscription.trial_end && (
              <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  🎉 Trial ends: {formatDate(subscription.trial_end)}
                </p>
              </div>
            )}
          </div>
        ))}

        {subscriptions.length === 0 && (
          <div className="text-center py-8">
            <p className="text-gray-500 dark:text-gray-400">
              No subscriptions found with the selected status.
            </p>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold mb-3">Quick Actions</h3>
        <div className="flex gap-3">
          <button 
            onClick={() => setShowCreateModal(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
          >
            + Create New Subscription
          </button>
          <button className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors">
            📊 Export Data
          </button>
        </div>
      </div>

      <CustomCreateSubscriptionModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          fetchSubscriptions();
          setShowCreateModal(false);
        }}
      />
    </div>
  );
} 
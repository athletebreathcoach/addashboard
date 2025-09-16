'use client';

import CustomSubscriptionManager from '../components/CustomSubscriptionManager';

export default function SubscriptionsPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Custom Subscription Management
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Manage subscriptions without Stripe fees - all data stored locally
        </p>
      </div>

      {/* Custom Subscription Manager */}
      <CustomSubscriptionManager />
    </div>
  );
} 
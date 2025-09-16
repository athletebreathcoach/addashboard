'use client';

import { useState } from 'react';

interface Subscription {
  id: string;
  customer: any;
  status: string;
  current_period_start: number;
  current_period_end: number;
  created: number;
  items: Array<{
    id: string;
    price: any;
    quantity: number;
  }>;
  metadata: Record<string, string>;
  cancel_at_period_end: boolean;
  canceled_at: number | null;
  trial_start: number | null;
  trial_end: number | null;
}

interface CalendarEvent {
  date: Date;
  subscriptions: Subscription[];
  type: 'charge' | 'trial_end' | 'cancel';
  amount: number;
  currency: string;
}

interface DayDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  date: Date | null;
  events: CalendarEvent[];
}

export default function DayDetailsModal({ isOpen, onClose, date, events }: DayDetailsModalProps) {
  console.log('DayDetailsModal props:', { isOpen, date, eventsCount: events?.length });
  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amount / 100);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { 
      weekday: 'long',
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const getEventTypeLabel = (type: string) => {
    switch (type) {
      case 'charge':
        return 'Subscription Charge';
      case 'trial_end':
        return 'Trial Ends';
      case 'cancel':
        return 'Subscription Cancels';
      default:
        return type;
    }
  };

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'charge':
        return '💳';
      case 'trial_end':
        return '🎉';
      case 'cancel':
        return '❌';
      default:
        return '📅';
    }
  };

  if (!isOpen || !date) {
    console.log('Modal not showing because:', { isOpen, hasDate: !!date });
    return null;
  }

  const totalAmount = events.reduce((sum, event) => sum + event.amount, 0);
  const isPast = date < new Date();

  console.log('Rendering modal with:', { date, eventsCount: events.length, totalAmount });

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999]">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-2xl mx-4 max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            {formatDate(date)}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
          >
            ✕
          </button>
        </div>

        {/* Summary Card */}
        <div className={`mb-6 p-4 rounded-lg border ${
          isPast 
            ? 'bg-gray-50 dark:bg-gray-900/20 border-gray-200 dark:border-gray-700' 
            : 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-700'
        }`}>
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">
                {isPast ? 'Past Events' : 'Upcoming Events'}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {events.length} event{events.length !== 1 ? 's' : ''} on this day
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {formatCurrency(totalAmount, 'usd')}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Total Amount
              </div>
            </div>
          </div>
        </div>

        {/* Events List */}
        <div className="space-y-4">
          {events.map((event, eventIndex) => (
            <div
              key={eventIndex}
              className={`p-4 rounded-lg border ${
                event.type === 'charge' && !isPast
                  ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-700'
                  : event.type === 'trial_end'
                  ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-700'
                  : 'bg-gray-50 dark:bg-gray-900/20 border-gray-200 dark:border-gray-700'
              }`}
            >
              <div className="flex items-center gap-3 mb-3">
                <span className="text-2xl">{getEventIcon(event.type)}</span>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white">
                    {getEventTypeLabel(event.type)}
                  </h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {event.subscriptions.length} subscription{event.subscriptions.length !== 1 ? 's' : ''}
                  </p>
                </div>
                <div className="ml-auto text-right">
                  <div className="font-bold text-gray-900 dark:text-white">
                    {formatCurrency(event.amount, event.currency)}
                  </div>
                </div>
              </div>

              {/* Subscription Details */}
              <div className="space-y-3">
                {event.subscriptions.map((subscription, subIndex) => (
                  <div
                    key={subIndex}
                    className="bg-white dark:bg-gray-700 rounded-lg p-3 border border-gray-200 dark:border-gray-600"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h5 className="font-medium text-gray-900 dark:text-white">
                          {subscription.customer?.name || 'Unknown Customer'}
                        </h5>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {subscription.customer?.email || 'No email'}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          Sub #{subscription.id.slice(-8)}
                        </div>
                      </div>
                    </div>

                    {/* Subscription Items */}
                    <div className="space-y-2">
                      {subscription.items.map((item, itemIndex) => (
                        <div
                          key={itemIndex}
                          className="flex justify-between items-center text-sm"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-gray-600 dark:text-gray-400">
                              {item.price?.nickname || 'Product'}
                            </span>
                            <span className="text-gray-500 dark:text-gray-500">
                              (x{item.quantity})
                            </span>
                          </div>
                          <div className="font-medium text-gray-900 dark:text-white">
                            {formatCurrency((item.price?.unit_amount || 0) * item.quantity, item.price?.currency || 'usd')}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Subscription Status */}
                    <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-600">
                      <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
                        <span>Status: {subscription.status}</span>
                        <span>Created: {new Date(subscription.created * 1000).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Close Button */}
        <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="w-full bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
} 
'use client';

import { useState, useEffect } from 'react';
import DayDetailsModal from './DayDetailsModal';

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

export default function SubscriptionCalendar() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedEvents, setSelectedEvents] = useState<CalendarEvent[]>([]);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchSubscriptions();
  }, []);

  useEffect(() => {
    if (subscriptions.length > 0) {
      generateCalendarEvents();
    }
  }, [subscriptions, currentDate]);

  const fetchSubscriptions = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/stripe/subscriptions');
      const data = await response.json();
      
      if (data.success) {
        setSubscriptions(data.data);
      } else {
        setError('Failed to fetch subscriptions');
      }
    } catch (err) {
      setError('Error fetching subscriptions');
    } finally {
      setLoading(false);
    }
  };

  const generateCalendarEvents = () => {
    console.log('Generating calendar events for', subscriptions.length, 'subscriptions');
    const events: CalendarEvent[] = [];
    const chargeDates = new Map<string, CalendarEvent>();

    subscriptions.forEach(subscription => {
      if (subscription.status === 'active') {
        // Calculate all charge dates - past and future
        const currentPeriodEnd = new Date(subscription.current_period_end * 1000);
        const subscriptionStart = new Date(subscription.created * 1000);
        
        // Calculate how many billing cycles have occurred
        const now = new Date();
        const monthsSinceStart = Math.floor((now.getTime() - subscriptionStart.getTime()) / (1000 * 60 * 60 * 24 * 30));
        
        // Add past charges (up to 12 months back)
        for (let i = Math.max(0, monthsSinceStart - 12); i <= monthsSinceStart; i++) {
          const chargeDate = new Date(subscriptionStart);
          chargeDate.setMonth(chargeDate.getMonth() + i);
          
          const dateKey = chargeDate.toISOString().split('T')[0];
          
          if (!chargeDates.has(dateKey)) {
            chargeDates.set(dateKey, {
              date: chargeDate,
              subscriptions: [],
              type: 'charge',
              amount: 0,
              currency: 'usd'
            });
          }
          
          const event = chargeDates.get(dateKey)!;
          event.subscriptions.push(subscription);
          
          // Calculate total amount for this date
          subscription.items.forEach(item => {
            event.amount += (item.price?.unit_amount || 0) * item.quantity;
            event.currency = item.price?.currency || 'usd';
          });
        }
        
        // Add future charges (next 6 months)
        for (let i = 1; i <= 6; i++) {
          const chargeDate = new Date(currentPeriodEnd);
          chargeDate.setMonth(chargeDate.getMonth() + i);
          
          const dateKey = chargeDate.toISOString().split('T')[0];
          
          if (!chargeDates.has(dateKey)) {
            chargeDates.set(dateKey, {
              date: chargeDate,
              subscriptions: [],
              type: 'charge',
              amount: 0,
              currency: 'usd'
            });
          }
          
          const event = chargeDates.get(dateKey)!;
          event.subscriptions.push(subscription);
          
          // Calculate total amount for this date
          subscription.items.forEach(item => {
            event.amount += (item.price?.unit_amount || 0) * item.quantity;
            event.currency = item.price?.currency || 'usd';
          });
        }

        // Add trial end events
        if (subscription.trial_end) {
          const trialEndDate = new Date(subscription.trial_end * 1000);
          const dateKey = trialEndDate.toISOString().split('T')[0];
          
          if (!chargeDates.has(dateKey)) {
            chargeDates.set(dateKey, {
              date: trialEndDate,
              subscriptions: [],
              type: 'trial_end',
              amount: 0,
              currency: 'usd'
            });
          }
          
          const event = chargeDates.get(dateKey)!;
          event.subscriptions.push(subscription);
        }
      }
    });

    const finalEvents = Array.from(chargeDates.values());
    console.log('Generated', finalEvents.length, 'calendar events');
    setCalendarEvents(finalEvents);
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amount / 100);
  };

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const getEventsForDate = (date: Date) => {
    const dateKey = date.toISOString().split('T')[0];
    const events = calendarEvents.filter(event => 
      event.date.toISOString().split('T')[0] === dateKey
    );
    if (events.length > 0) {
      console.log('Events for', dateKey, ':', events.length);
    }
    return events;
  };

  const getEventColor = (type: string, date: Date) => {
    const now = new Date();
    const isPast = date < now;
    
    switch (type) {
      case 'charge':
        return isPast 
          ? 'bg-gray-100 text-gray-800 border-gray-200' 
          : 'bg-blue-100 text-blue-800 border-blue-200';
      case 'trial_end':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'cancel':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    if (direction === 'prev') {
      newDate.setMonth(newDate.getMonth() - 1);
    } else {
      newDate.setMonth(newDate.getMonth() + 1);
    }
    setCurrentDate(newDate);
  };

  const handleDayClick = (date: Date, events: CalendarEvent[]) => {
    console.log('Day clicked:', date, 'Events:', events);
    if (events.length > 0) {
      setSelectedDate(date);
      setSelectedEvents(events);
      setShowModal(true);
      console.log('Modal should be opening...');
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 35 }).map((_, i) => (
              <div key={i} className="h-20 bg-gray-200 rounded"></div>
            ))}
                  </div>
      </div>

      {/* Day Details Modal */}
      <DayDetailsModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        date={selectedDate}
        events={selectedEvents}
      />
    </div>
  );
}

  const daysInMonth = getDaysInMonth(currentDate);
  const firstDayOfMonth = getFirstDayOfMonth(currentDate);
  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Subscription Calendar
        </h2>
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigateMonth('prev')}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            ←
          </button>
          <span className="text-lg font-semibold text-gray-900 dark:text-white">
            {monthName}
          </span>
          <button
            onClick={() => navigateMonth('next')}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            →
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1 mb-4">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="p-2 text-center text-sm font-medium text-gray-500 dark:text-gray-400">
            {day}
          </div>
        ))}
        
        {/* Empty cells for days before the first day of the month */}
        {Array.from({ length: firstDayOfMonth }).map((_, i) => (
          <div key={`empty-${i}`} className="h-24 bg-gray-50 dark:bg-gray-900 rounded"></div>
        ))}
        
                 {/* Days of the month */}
         {Array.from({ length: daysInMonth }).map((_, i) => {
           const day = i + 1;
           const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
           const events = getEventsForDate(date);
           const isToday = date.toDateString() === new Date().toDateString();
           const hasEvents = events.length > 0;
           
           return (
             <div
               key={day}
               className={`h-24 p-1 border border-gray-200 dark:border-gray-700 rounded ${
                 isToday ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-300' : ''
               } ${hasEvents ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors' : ''}`}
               onClick={() => hasEvents && handleDayClick(date, events)}
             >
               <div className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                 {day}
               </div>
               <div className="space-y-1">
                 {events.map((event, eventIndex) => (
                   <div
                     key={eventIndex}
                     className={`text-xs p-1 rounded border ${getEventColor(event.type, event.date)}`}
                     title={`${event.type === 'charge' ? 'Charge' : 'Trial End'}: ${event.subscriptions.map(s => s.customer?.name).join(', ')} - ${formatCurrency(event.amount, event.currency)}`}
                   >
                     <div className="font-medium">
                       {event.type === 'charge' ? '💳' : '🎉'} {event.subscriptions.length} sub{event.subscriptions.length > 1 ? 's' : ''}
                     </div>
                     <div className="text-xs">
                       {formatCurrency(event.amount, event.currency)}
                     </div>
                   </div>
                 ))}
               </div>
             </div>
           );
         })}
      </div>

      {/* Legend */}
      <div className="flex gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-blue-100 border border-blue-200 rounded"></div>
          <span>Upcoming Charges</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-gray-100 border border-gray-200 rounded"></div>
          <span>Past Charges</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-yellow-100 border border-yellow-200 rounded"></div>
          <span>Trial Ends</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-blue-50 border border-blue-300 rounded"></div>
          <span>Today</span>
        </div>
      </div>

      {/* Summary */}
      <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold mb-2">This Month's Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded">
            <div className="text-sm text-blue-600 dark:text-blue-400">Upcoming Charges</div>
            <div className="text-xl font-bold text-blue-900 dark:text-blue-100">
              {formatCurrency(
                calendarEvents
                  .filter(e => e.type === 'charge' && e.date.getMonth() === currentDate.getMonth() && e.date > new Date())
                  .reduce((sum, e) => sum + e.amount, 0),
                'usd'
              )}
            </div>
          </div>
          <div className="bg-gray-50 dark:bg-gray-900/20 p-3 rounded">
            <div className="text-sm text-gray-600 dark:text-gray-400">Past Charges</div>
            <div className="text-xl font-bold text-gray-900 dark:text-gray-100">
              {formatCurrency(
                calendarEvents
                  .filter(e => e.type === 'charge' && e.date.getMonth() === currentDate.getMonth() && e.date <= new Date())
                  .reduce((sum, e) => sum + e.amount, 0),
                'usd'
              )}
            </div>
          </div>
          <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded">
            <div className="text-sm text-green-600 dark:text-green-400">Active Subscriptions</div>
            <div className="text-xl font-bold text-green-900 dark:text-green-100">
              {subscriptions.filter(s => s.status === 'active').length}
            </div>
          </div>
          <div className="bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded">
            <div className="text-sm text-yellow-600 dark:text-yellow-400">Trial Ends</div>
            <div className="text-xl font-bold text-yellow-900 dark:text-yellow-100">
              {calendarEvents.filter(e => e.type === 'trial_end' && e.date.getMonth() === currentDate.getMonth()).length}
            </div>
          </div>
        </div>
      </div>

      {/* Day Details Modal */}
      <DayDetailsModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        date={selectedDate}
        events={selectedEvents}
      />
    </div>
  );
} 
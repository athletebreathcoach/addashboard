'use client';

import { useState, useEffect } from 'react';

interface InstagramUser {
  id: string;
  username: string;
  fullName: string;
  profilePic: string;
  lastMessage: string;
  lastMessageTime: string;
  messageCount: number;
  status: 'active' | 'inactive' | 'pending';
  tags: string[];
  notes: string;
  funnel: string;
}

// Utility function to format date and time
const formatDateTime = (dateString: string): string => {
  if (!dateString) return 'No date';
  
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid date';
    
    // Format: "Jan 15, 2024 at 2:30 PM"
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }) + ' at ' + date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  } catch (error) {
    return 'Invalid date';
  }
};

export default function InstagramDMsPage() {
  const [users, setUsers] = useState<InstagramUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterFunnel, setFilterFunnel] = useState<string>('all');
  const [selectedUser, setSelectedUser] = useState<InstagramUser | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [activeFunnel, setActiveFunnel] = useState<string>('');
  const [showFunnelModal, setShowFunnelModal] = useState(false);

  // Time-based summaries for messages/conversations by lastMessageTime
  const timeSummaries = (() => {
    const toDate = (s?: string) => (s ? new Date(s) : null);
    const now = new Date();
    const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
    const startOfToday = startOfDay(now);
    const startOfTomorrow = addDays(startOfToday, 1);
    const startOfYesterday = addDays(startOfToday, -1);
    // Week starts on Sunday for simplicity
    const day = startOfToday.getDay();
    const startOfWeek = addDays(startOfToday, -day);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const inRange = (d: Date | null, from: Date, to?: Date) => {
      if (!d || isNaN(d.getTime())) return false;
      if (to) return d >= from && d < to;
      return d >= from; // open-ended upper bound
    };

    const todayConvs = users.filter(u => inRange(toDate(u.lastMessageTime), startOfToday, startOfTomorrow)).length;
    const yesterdayConvs = users.filter(u => inRange(toDate(u.lastMessageTime), startOfYesterday, startOfToday)).length;
    const weekConvs = users.filter(u => inRange(toDate(u.lastMessageTime), startOfWeek, undefined)).length;
    const monthConvs = users.filter(u => inRange(toDate(u.lastMessageTime), startOfMonth, undefined)).length;

    return {
      today: todayConvs,
      yesterday: yesterdayConvs,
      week: weekConvs,
      month: monthConvs,
    };
  })();

  // Fetch data from API
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await fetch('/api/instagram-dms');
        if (response.ok) {
          const data = await response.json();
          // Clean up the data to fix any corrupted fullName fields
          const cleanedData = data.map((user: InstagramUser) => ({
            ...user,
            fullName: user.fullName && user.fullName !== user.username ? user.fullName.replace(user.username, '').trim() : user.fullName
          }));
          setUsers(cleanedData);
        } else {
          console.error('Failed to fetch users');
          // Fallback to mock data if API fails
          const mockUsers: InstagramUser[] = [
            {
              id: '1',
              username: 'john_doe',
              fullName: 'John Doe',
              profilePic: '',
              lastMessage: 'Hey, how are you doing?',
              lastMessageTime: '2024-01-15T14:30:00.000Z',
              messageCount: 15,
              status: 'active',
              tags: ['friend', 'business'],
              notes: 'Met at conference last month',
              funnel: ''
            },
            {
              id: '2',
              username: 'jane_smith',
              fullName: 'Jane Smith',
              profilePic: '',
              lastMessage: 'Thanks for the info!',
              lastMessageTime: '2024-01-14T09:15:00.000Z',
              messageCount: 8,
              status: 'inactive',
              tags: ['client'],
              notes: 'Potential client for web design',
              funnel: ''
            },
            {
              id: '3',
              username: 'mike_wilson',
              fullName: 'Mike Wilson',
              profilePic: '',
              lastMessage: 'Can we schedule a call?',
              lastMessageTime: '2024-01-12T16:45:00.000Z',
              messageCount: 23,
              status: 'pending',
              tags: ['prospect'],
              notes: 'Interested in our services',
              funnel: ''
            }
          ];
          // Clean up the mock data as well
          const cleanedMockUsers = mockUsers.map((user: InstagramUser) => ({
            ...user,
            fullName: user.fullName && user.fullName !== user.username ? user.fullName.replace(user.username, '').trim() : user.fullName
          }));
          setUsers(cleanedMockUsers);
        }
      } catch (error) {
        console.error('Error fetching users:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  // Get unique funnels from users
  const uniqueFunnels = Array.from(new Set(users.map(user => user.funnel).filter(funnel => funnel)));

  // Auto-filter by active funnel if one is selected
  const effectiveFilterFunnel = activeFunnel ? activeFunnel : filterFunnel;

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.fullName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || user.status === filterStatus;
    const matchesFunnel = effectiveFilterFunnel === 'all' || user.funnel === effectiveFilterFunnel;
    return matchesSearch && matchesStatus && matchesFunnel;
  });

  // Get funnel-specific users for statistics (when active funnel is selected)
  const statsUsers = activeFunnel ? users.filter(user => user.funnel === activeFunnel) : users;

  const addNewUser = async (userData: Omit<InstagramUser, 'id'>) => {
    try {
      const response = await fetch('/api/instagram-dms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      if (response.ok) {
        const result = await response.json();
        const newUser: InstagramUser = {
          ...userData,
          id: result.id
        };
        setUsers([newUser, ...users]);
        setShowAddModal(false);
      } else {
        console.error('Failed to add user');
      }
    } catch (error) {
      console.error('Error adding user:', error);
    }
  };

  const setActiveFunnelName = async (funnelName: string) => {
    console.log('🎯 Dashboard: Setting active funnel to:', funnelName);
    setActiveFunnel(funnelName);
    localStorage.setItem('activeFunnel', funnelName);
    
    // Also save to API so Chrome extension can access it
    try {
      console.log('📡 Dashboard: Sending funnel to API:', funnelName);
      const response = await fetch('/api/instagram-dms/active-funnel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ funnel: funnelName }),
      });
      
      console.log('🌐 Dashboard: API response status:', response.status);
      
      if (response.ok) {
        const result = await response.json();
        console.log('✅ Active funnel saved to API successfully:', result);
      } else {
        const errorText = await response.text();
        console.error('❌ API responded with error:', response.status, errorText);
      }
    } catch (error) {
      console.error('❌ Failed to save active funnel to API:', error);
    }
  };

  // Load active funnel from localStorage and API on mount
  useEffect(() => {
    const loadActiveFunnel = async () => {
      // First try localStorage
      const savedActiveFunnel = localStorage.getItem('activeFunnel');
      if (savedActiveFunnel) {
        setActiveFunnel(savedActiveFunnel);
      }

      // Then sync with API
      try {
        const response = await fetch('/api/instagram-dms/active-funnel');
        if (response.ok) {
          const data = await response.json();
          if (data.activeFunnel) {
            setActiveFunnel(data.activeFunnel);
            localStorage.setItem('activeFunnel', data.activeFunnel);
            console.log('✅ Active funnel synced from API:', data.activeFunnel);
          }
        }
      } catch (error) {
        console.log('ℹ️ Could not sync active funnel from API (using localStorage):', error);
      }
    };

    loadActiveFunnel();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2" style={{borderColor: 'var(--primary)'}}></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-bold text-[var(--foreground)] gradient-text mb-2">
            Instagram DMs
          </h1>
          <p className="text-[var(--muted-foreground)] text-lg">
            Track and manage your Instagram conversations
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          {/* Active Funnel Selector */}
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-[var(--muted-foreground)] whitespace-nowrap">
              Active Funnel:
            </label>
            <div className="flex items-center gap-2">
              <select
                value={activeFunnel}
                onChange={(e) => setActiveFunnelName(e.target.value)}
                className="px-4 py-2 glass border border-[var(--border)]/50 rounded-xl text-[var(--foreground)] bg-transparent focus:ring-2 focus:ring-[var(--primary)] focus:border-[var(--primary)]/50 transition-all min-w-[200px]"
              >
                <option value="">No Active Funnel</option>
                {uniqueFunnels.map(funnel => (
                  <option key={funnel} value={funnel}>
                    {funnel}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setShowFunnelModal(true)}
                className="p-2 text-[var(--primary)] hover:bg-[var(--primary)]/10 rounded-lg transition-all"
                title="Add New Funnel"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
            </div>
          </div>
          
        </div>
      </div>

      {/* Main Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass rounded-3xl p-6 border border-[var(--border)]/50 shadow-2xl hover:shadow-green-500/25 hover:scale-105 transition-all duration-500 glow group">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-gradient-to-br from-green-400/30 to-green-600/30 p-3 rounded-2xl backdrop-blur-sm border border-green-400/20 group-hover:scale-110 transition-transform">
              <svg className="w-6 h-6 text-green-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <div className="text-right">
              <p className="text-[var(--muted-foreground)] text-sm font-medium mb-1">
                {activeFunnel ? `${activeFunnel} Conversations` : 'Total Conversations'}
              </p>
              <p className="text-3xl font-bold bg-gradient-to-r from-green-400 to-green-300 bg-clip-text text-transparent">
                {statsUsers.length}
              </p>
            </div>
          </div>
        </div>

        <div className="glass rounded-3xl p-6 border border-[var(--border)]/50 shadow-2xl hover:shadow-blue-500/25 hover:scale-105 transition-all duration-500 glow group">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-gradient-to-br from-blue-400/30 to-blue-600/30 p-3 rounded-2xl backdrop-blur-sm border border-blue-400/20 group-hover:scale-110 transition-transform">
              <svg className="w-6 h-6 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="text-right">
              <p className="text-[var(--muted-foreground)] text-sm font-medium mb-1">Active Chats</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-blue-300 bg-clip-text text-transparent">
                {statsUsers.filter(u => u.status === 'active').length}
              </p>
            </div>
          </div>
        </div>

        <div className="glass rounded-3xl p-6 border border-[var(--border)]/50 shadow-2xl hover:shadow-orange-500/25 hover:scale-105 transition-all duration-500 glow group">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-gradient-to-br from-orange-400/30 to-orange-600/30 p-3 rounded-2xl backdrop-blur-sm border border-orange-400/20 group-hover:scale-110 transition-transform">
              <svg className="w-6 h-6 text-orange-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="text-right">
              <p className="text-[var(--muted-foreground)] text-sm font-medium mb-1">Pending</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-orange-400 to-orange-300 bg-clip-text text-transparent">
                {statsUsers.filter(u => u.status === 'pending').length}
              </p>
            </div>
          </div>
        </div>

        <div className="glass rounded-3xl p-6 border border-[var(--border)]/50 shadow-2xl hover:shadow-purple-500/25 hover:scale-105 transition-all duration-500 glow group">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-gradient-to-br from-purple-400/30 to-purple-600/30 p-3 rounded-2xl backdrop-blur-sm border border-purple-400/20 group-hover:scale-110 transition-transform">
              <svg className="w-6 h-6 text-purple-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
              </svg>
            </div>
            <div className="text-right">
              <p className="text-[var(--muted-foreground)] text-sm font-medium mb-1">Total Messages</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-purple-300 bg-clip-text text-transparent">
                {statsUsers.reduce((sum, user) => sum + user.messageCount, 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Active Funnel Summary Card */}
      {activeFunnel && (
        <div className="glass rounded-3xl p-6 border border-[var(--border)]/50 shadow-2xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[var(--muted-foreground)] text-sm font-medium mb-2">Active Funnel</p>
              <p className="text-2xl font-bold text-[var(--foreground)]">{activeFunnel}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{background: 'var(--gradient-2)'}}>
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* Timeframe Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass rounded-3xl p-6 border border-[var(--border)]/50 shadow-2xl hover:shadow-blue-500/25 hover:scale-105 transition-all duration-500 glow group">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-gradient-to-br from-blue-400/30 to-blue-600/30 p-3 rounded-2xl backdrop-blur-sm border border-blue-400/20 group-hover:scale-110 transition-transform">
              <svg className="w-6 h-6 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="text-right">
              <p className="text-[var(--muted-foreground)] text-sm font-medium mb-1">Today</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-blue-300 bg-clip-text text-transparent">
                {timeSummaries.today}
              </p>
            </div>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">Conversations with messages today</p>
        </div>

        <div className="glass rounded-3xl p-6 border border-[var(--border)]/50 shadow-2xl hover:shadow-green-500/25 hover:scale-105 transition-all duration-500 glow group">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-gradient-to-br from-green-400/30 to-green-600/30 p-3 rounded-2xl backdrop-blur-sm border border-green-400/20 group-hover:scale-110 transition-transform">
              <svg className="w-6 h-6 text-green-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="text-right">
              <p className="text-[var(--muted-foreground)] text-sm font-medium mb-1">Yesterday</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-green-400 to-green-300 bg-clip-text text-transparent">
                {timeSummaries.yesterday}
              </p>
            </div>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">Conversations with messages yesterday</p>
        </div>

        <div className="glass rounded-3xl p-6 border border-[var(--border)]/50 shadow-2xl hover:shadow-purple-500/25 hover:scale-105 transition-all duration-500 glow group">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-gradient-to-br from-purple-400/30 to-purple-600/30 p-3 rounded-2xl backdrop-blur-sm border border-purple-400/20 group-hover:scale-110 transition-transform">
              <svg className="w-6 h-6 text-purple-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div className="text-right">
              <p className="text-[var(--muted-foreground)] text-sm font-medium mb-1">This Week</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-purple-300 bg-clip-text text-transparent">
                {timeSummaries.week}
              </p>
            </div>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">Conversations with messages this week</p>
        </div>

        <div className="glass rounded-3xl p-6 border border-[var(--border)]/50 shadow-2xl hover:shadow-orange-500/25 hover:scale-105 transition-all duration-500 glow group">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-gradient-to-br from-orange-400/30 to-orange-600/30 p-3 rounded-2xl backdrop-blur-sm border border-orange-400/20 group-hover:scale-110 transition-transform">
              <svg className="w-6 h-6 text-orange-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="text-right">
              <p className="text-[var(--muted-foreground)] text-sm font-medium mb-1">This Month</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-orange-400 to-orange-300 bg-clip-text text-transparent">
                {timeSummaries.month}
              </p>
            </div>
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">Conversations with messages this month</p>
        </div>
      </div>



      {/* Filters and Search */}
      <div className="glass rounded-3xl p-6 border border-[var(--border)]/50 shadow-2xl">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-[var(--muted-foreground)] mb-2">
              Search Conversations
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="Search by username or name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 glass border border-[var(--border)]/50 rounded-xl text-[var(--foreground)] placeholder-[var(--muted-foreground)] focus:ring-2 focus:ring-[var(--primary)] focus:border-[var(--primary)]/50 transition-all"
              />
              <svg className="w-5 h-5 text-[var(--muted-foreground)] absolute left-4 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="min-w-[160px]">
              <label className="block text-sm font-medium text-[var(--muted-foreground)] mb-2">
                Status Filter
              </label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-4 py-3 glass border border-[var(--border)]/50 rounded-xl text-[var(--foreground)] bg-transparent focus:ring-2 focus:ring-[var(--primary)] focus:border-[var(--primary)]/50 transition-all"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="pending">Pending</option>
              </select>
            </div>
            
            <div className="min-w-[160px]">
              <label className="block text-sm font-medium text-[var(--muted-foreground)] mb-2">
                Funnel Filter
              </label>
              <select
                value={effectiveFilterFunnel}
                onChange={(e) => setFilterFunnel(e.target.value)}
                disabled={!!activeFunnel}
                className={`w-full px-4 py-3 glass border border-[var(--border)]/50 rounded-xl text-[var(--foreground)] bg-transparent focus:ring-2 focus:ring-[var(--primary)] focus:border-[var(--primary)]/50 transition-all ${activeFunnel ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <option value="all">
                  {activeFunnel ? `Filtered by: ${activeFunnel}` : 'All Funnels'}
                </option>
                {!activeFunnel && uniqueFunnels.map(funnel => (
                  <option key={funnel} value={funnel}>
                    {funnel}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Conversations List */}
      <div className="glass rounded-3xl border border-[var(--border)]/50 overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-[var(--border)]/50 bg-gradient-to-r from-[var(--muted)]/20 to-transparent">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold text-[var(--foreground)]">Conversations</h3>
            {activeFunnel && (
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-[var(--primary)]/10 text-[var(--primary)] border border-[var(--primary)]/20">
                  🎯 {activeFunnel}
                </span>
                <span className="text-sm text-[var(--muted-foreground)]">
                  {filteredUsers.length} contact{filteredUsers.length !== 1 ? 's' : ''}
                </span>
              </div>
            )}
          </div>
        </div>
        
        <div className="divide-y divide-[var(--border)]/30">
          {filteredUsers.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[var(--muted)]/20 flex items-center justify-center">
                <svg className="w-8 h-8 text-[var(--muted-foreground)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <h4 className="text-lg font-medium text-[var(--foreground)] mb-2">No conversations found</h4>
              <p className="text-[var(--muted-foreground)] mb-4">Try adjusting your filters or add a new conversation</p>
              <button
                onClick={() => setShowAddModal(true)}
                className="px-6 py-3 rounded-xl text-sm font-medium text-white shadow-lg hover:scale-105 transition-all glow"
                style={{background: 'var(--gradient-2)'}}
              >
                Add First Conversation
              </button>
            </div>
          ) : (
            filteredUsers.map((user) => (
              <div
                key={user.id}
                onClick={() => setSelectedUser(user)}
                className="p-6 hover:bg-[var(--muted)]/10 cursor-pointer transition-all group"
              >
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-semibold text-lg shadow-lg" style={{background: 'var(--gradient-3)'}}>
                    {user.fullName ? user.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '@'}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h4 className="text-[var(--foreground)] font-semibold text-lg">@{user.username}</h4>
                        {user.fullName && user.fullName !== user.username && (
                          <p className="text-[var(--muted-foreground)] text-sm">{user.fullName}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-[var(--muted-foreground)] text-sm">{formatDateTime(user.lastMessageTime)}</p>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium mt-1 ${
                          user.status === 'active' ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
                          user.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' :
                          'bg-gray-500/20 text-gray-400 border border-gray-500/30'
                        }`}>
                          {user.status}
                        </span>
                      </div>
                    </div>
                    
                    <p className="text-[var(--muted-foreground)] text-sm mb-3 line-clamp-2">{user.lastMessage}</p>
                    
                    {/* Tags and Funnel */}
                    <div className="flex items-center gap-2 mb-3 flex-wrap">
                      {user.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--primary)]/10 text-[var(--primary)] border border-[var(--primary)]/20"
                        >
                          {tag}
                        </span>
                      ))}
                      {user.funnel && (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--primary)]/10 text-[var(--primary)] border border-[var(--primary)]/20">
                          🎯 {user.funnel}
                        </span>
                      )}
                    </div>
                    
                    {/* Action buttons and message count */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[var(--muted-foreground)]">{user.messageCount} messages</span>
                      <div className="flex items-center gap-2">
                        <a
                          href={`https://www.instagram.com/direct/t/${user.username}/`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium border transition-all hover:scale-105 shadow-sm bg-[var(--primary)]/10 text-[var(--primary)] border-[var(--primary)]/20 hover:bg-[var(--primary)]/20"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                          </svg>
                          Message
                        </a>
                        <a
                          href={`https://www.instagram.com/${user.username}/`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-medium border transition-all hover:scale-105 shadow-sm bg-[var(--accent)]/10 text-[var(--accent-foreground)] border-[var(--accent)]/20 hover:bg-[var(--accent)]/20"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                          Profile
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Add User Modal */}
      {showAddModal && (
        <AddUserModal
          onClose={() => setShowAddModal(false)}
          onAdd={addNewUser}
          activeFunnel={activeFunnel}
        />
      )}

      {/* User Details Modal */}
      {selectedUser && (
        <UserDetailsModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onUpdate={async (updatedUser) => {
            try {
              const response = await fetch('/api/instagram-dms', {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify(updatedUser),
              });

              if (response.ok) {
                setUsers(users.map(u => u.id === updatedUser.id ? updatedUser : u));
                setSelectedUser(null);
              } else {
                console.error('Failed to update user');
              }
            } catch (error) {
              console.error('Error updating user:', error);
            }
          }}
        />
      )}

      {/* Add Funnel Modal */}
      {showFunnelModal && (
        <AddFunnelModal
          onClose={() => setShowFunnelModal(false)}
          onAdd={(funnelName: string) => {
            setActiveFunnelName(funnelName);
            setShowFunnelModal(false);
          }}
        />
      )}
    </div>
  );
}

// Add Funnel Modal Component
function AddFunnelModal({ onClose, onAdd }: { onClose: () => void; onAdd: (funnelName: string) => void }) {
  const [funnelName, setFunnelName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (funnelName.trim()) {
      onAdd(funnelName.trim());
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="glass rounded-2xl p-8 border border-white/10 w-full max-w-md">
        <h3 className="text-xl font-bold text-white mb-6">Add New Funnel</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Funnel Name</label>
            <input
              type="text"
              value={funnelName}
              onChange={(e) => setFunnelName(e.target.value)}
              className="w-full px-4 py-3 glass border border-white/10 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-pink-500 focus:border-pink-500/50 transition-all"
              placeholder="e.g., Q1 2024 Instagram Campaign"
              required
              autoFocus
            />
          </div>
          <div className="flex space-x-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-white/10 text-white rounded-xl hover:bg-white/10 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-3 text-white rounded-xl transition-all"
              style={{background: 'var(--gradient-2)'}}
            >
              Add Funnel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Add User Modal Component
function AddUserModal({ onClose, onAdd, activeFunnel }: { onClose: () => void; onAdd: (user: Omit<InstagramUser, 'id'>) => void; activeFunnel?: string }) {
  const [formData, setFormData] = useState({
    username: '',
    fullName: '',
    profilePic: '', // Keep this for interface compatibility but don't use it
    lastMessage: '',
    lastMessageTime: new Date().toISOString(),
    messageCount: 1,
    status: 'active' as const,
    tags: [] as string[],
    notes: '',
    funnel: activeFunnel || ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="glass rounded-2xl p-8 border border-white/10 w-full max-w-md">
        <h3 className="text-xl font-bold text-white mb-6">Add New User</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Username</label>
            <input
              type="text"
              value={formData.username}
              onChange={(e) => setFormData({...formData, username: e.target.value})}
              className="w-full px-4 py-3 glass border border-white/10 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-pink-500 focus:border-pink-500/50 transition-all"
              placeholder="@username"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Full Name</label>
            <input
              type="text"
              value={formData.fullName}
              onChange={(e) => setFormData({...formData, fullName: e.target.value})}
              className="w-full px-4 py-3 glass border border-white/10 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-pink-500 focus:border-pink-500/50 transition-all"
              placeholder="Full Name"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({...formData, status: e.target.value as any})}
              className="w-full px-4 py-3 glass border border-white/10 rounded-xl text-white bg-transparent focus:ring-2 focus:ring-pink-500 focus:border-pink-500/50 transition-all"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="pending">Pending</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Last Message</label>
            <input
              type="text"
              value={formData.lastMessage}
              onChange={(e) => setFormData({...formData, lastMessage: e.target.value})}
              className="w-full px-4 py-3 glass border border-white/10 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-pink-500 focus:border-pink-500/50 transition-all"
              placeholder="Last message content"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Last Message Time</label>
            <input
              type="datetime-local"
              value={formData.lastMessageTime ? new Date(formData.lastMessageTime).toISOString().slice(0, 16) : ''}
              onChange={(e) => setFormData({...formData, lastMessageTime: e.target.value ? new Date(e.target.value).toISOString() : new Date().toISOString()})}
              className="w-full px-4 py-3 glass border border-white/10 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-pink-500 focus:border-pink-500/50 transition-all"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Message Count</label>
            <input
              type="number"
              value={formData.messageCount}
              onChange={(e) => setFormData({...formData, messageCount: parseInt(e.target.value) || 1})}
              className="w-full px-4 py-3 glass border border-white/10 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-pink-500 focus:border-pink-500/50 transition-all"
              min="1"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Tags (comma-separated)</label>
            <input
              type="text"
              value={formData.tags.join(', ')}
              onChange={(e) => setFormData({...formData, tags: e.target.value.split(',').map(tag => tag.trim()).filter(tag => tag)})}
              className="w-full px-4 py-3 glass border border-white/10 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-pink-500 focus:border-pink-500/50 transition-all"
              placeholder="friend, business, client"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Funnel {activeFunnel && <span className="text-[var(--primary)]">(Auto-filled from active funnel)</span>}
            </label>
            <input
              type="text"
              value={formData.funnel}
              onChange={(e) => setFormData({...formData, funnel: e.target.value})}
              className={`w-full px-4 py-3 glass border border-white/10 rounded-xl text-white placeholder-[var(--muted-foreground)] focus:ring-2 focus:ring-[var(--primary)] focus:border-[var(--primary)]/50 transition-all ${activeFunnel ? '' : ''}`}
              placeholder="e.g., Q1 2024 Instagram Campaign"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({...formData, notes: e.target.value})}
              className="w-full px-4 py-3 glass border border-white/10 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-pink-500 focus:border-pink-500/50 transition-all"
              placeholder="Add notes about this user..."
              rows={3}
            />
          </div>
          <div className="flex space-x-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-white/10 text-white rounded-xl hover:bg-white/10 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-3 text-white rounded-xl transition-all"
              style={{background: 'var(--gradient-2)'}}
            >
              Add User
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// User Details Modal Component
function UserDetailsModal({ user, onClose, onUpdate }: { user: InstagramUser; onClose: () => void; onUpdate: (user: InstagramUser) => void }) {
  const [formData, setFormData] = useState(user);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="glass rounded-2xl p-8 border border-white/10 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-white">User Details</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
                 <div className="flex items-center space-x-4 mb-6">
           <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-semibold text-2xl">
             {formData.fullName ? formData.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '@'}
           </div>
           <div className="flex-1">
             <h4 className="text-white font-medium text-lg">@{formData.username}</h4>
             {formData.fullName && formData.fullName !== formData.username && (
               <p className="text-gray-400 mb-2">{formData.fullName}</p>
             )}
             <p className="text-gray-500 text-sm mb-3">Last message: {formatDateTime(formData.lastMessageTime)}</p>
             <div className="flex items-center space-x-3">
               <a
                 href={`https://www.instagram.com/direct/t/${formData.username}/`}
                 target="_blank"
                 rel="noopener noreferrer"
                 className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-purple-300 hover:from-purple-500/30 hover:to-pink-500/30 border border-purple-500/20 hover:border-purple-400/30 transition-all hover:scale-105 shadow-lg"
               >
                 💬 Open Conversation
               </a>
               <a
                 href={`https://www.instagram.com/${formData.username}/`}
                 target="_blank"
                 rel="noopener noreferrer"
                 className="inline-flex items-center px-4 py-2 rounded-lg text-sm font-medium bg-gradient-to-r from-blue-500/20 to-cyan-500/20 text-blue-300 hover:from-blue-500/30 hover:to-cyan-500/30 border border-blue-500/20 hover:border-blue-400/30 transition-all hover:scale-105 shadow-lg"
               >
                 👤 View Profile
               </a>
             </div>
           </div>
         </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({...formData, status: e.target.value as any})}
                className="w-full px-4 py-3 glass border border-white/10 rounded-xl text-white bg-transparent focus:ring-2 focus:ring-pink-500 focus:border-pink-500/50 transition-all"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="pending">Pending</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Message Count</label>
              <input
                type="number"
                value={formData.messageCount}
                onChange={(e) => setFormData({...formData, messageCount: parseInt(e.target.value)})}
                className="w-full px-4 py-3 glass border border-white/10 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-pink-500 focus:border-pink-500/50 transition-all"
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Last Message</label>
            <input
              type="text"
              value={formData.lastMessage}
              onChange={(e) => setFormData({...formData, lastMessage: e.target.value})}
              className="w-full px-4 py-3 glass border border-white/10 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-pink-500 focus:border-pink-500/50 transition-all"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({...formData, notes: e.target.value})}
              className="w-full px-4 py-3 glass border border-white/10 rounded-xl text-white placeholder-gray-400 focus:ring-2 focus:ring-pink-500 focus:border-pink-500/50 transition-all"
              rows={4}
            />
          </div>

          <div className="flex space-x-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-white/10 text-white rounded-xl hover:bg-white/10 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-xl hover:from-pink-600 hover:to-purple-700 transition-all"
            >
              Update User
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

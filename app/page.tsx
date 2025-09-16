import StripeBalanceCard from './components/StripeBalanceCard';
import StripeFeesSummary from './components/StripeFeesSummary';
import StripeChargesList from './components/StripeChargesList';
import UpcomingChargesWidget from './components/UpcomingChargesWidget';

export default function Home() {
  return (
    <div className="space-y-8 relative">
      {/* Floating decorative elements */}
      <div className="absolute -top-20 -right-20 w-40 h-40 rounded-full blur-3xl animate-pulse" style={{background: 'var(--gradient-2)', opacity: 0.12}}></div>
      <div className="absolute top-1/3 -left-20 w-32 h-32 rounded-full blur-3xl animate-pulse delay-1000" style={{background: 'var(--gradient-4)', opacity: 0.1}}></div>
      
      {/* Header */}
      <div className="mb-12 relative z-10">
        <h1 className="text-4xl font-bold text-[var(--foreground)] mb-4 gradient-text">
          Dashboard Overview
        </h1>
        <p className="text-[var(--muted-foreground)] text-lg">
          Monitor your Stripe account performance and transactions
        </p>
      </div>

      {/* Main Balance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12 relative z-10">
        <div className="glass border border-[var(--border)]/50 rounded-3xl p-6 text-[var(--foreground)] shadow-2xl hover:shadow-green-500/25 hover:scale-105 transition-all duration-500 glow group min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-gradient-to-br from-green-400/30 to-green-600/30 p-3 rounded-2xl backdrop-blur-sm border border-green-400/20 group-hover:scale-110 transition-transform flex-shrink-0">
              <svg className="w-6 h-6 text-green-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
            </div>
            <div className="text-right min-w-0 flex-1 ml-3">
              <p className="text-[var(--muted-foreground)] text-xs mb-1 font-medium truncate">Available Balance</p>
              <p className="text-xl sm:text-2xl lg:text-3xl font-bold bg-gradient-to-r from-green-400 to-green-300 bg-clip-text text-transparent break-words leading-tight">$24,571.93</p>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--muted-foreground)] truncate">Valid thru: 08/21</span>
            <span className="text-[var(--muted-foreground)] truncate ml-2">Card Holder: Admin</span>
          </div>
        </div>

        <div className="glass border border-[var(--border)]/50 rounded-3xl p-6 text-[var(--foreground)] shadow-2xl hover:shadow-orange-500/25 hover:scale-105 transition-all duration-500 glow group min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-gradient-to-br from-orange-400/30 to-orange-600/30 p-3 rounded-2xl backdrop-blur-sm border border-orange-400/20 group-hover:scale-110 transition-transform flex-shrink-0">
              <svg className="w-6 h-6 text-orange-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div className="text-right min-w-0 flex-1 ml-3">
              <p className="text-[var(--muted-foreground)] text-xs mb-1 font-medium truncate">Monthly Revenue</p>
              <p className="text-xl sm:text-2xl lg:text-3xl font-bold bg-gradient-to-r from-orange-400 to-orange-300 bg-clip-text text-transparent break-words leading-tight">$12,523.56</p>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--muted-foreground)] truncate">This month</span>
            <span className="text-green-400 font-semibold truncate ml-2">+12.5%</span>
          </div>
        </div>

        <div className="glass border border-[var(--border)]/50 rounded-3xl p-6 text-[var(--foreground)] shadow-2xl hover:shadow-blue-500/25 hover:scale-105 transition-all duration-500 glow group min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-2xl backdrop-blur-sm border group-hover:scale-110 transition-transform flex-shrink-0" style={{background: 'rgba(58,90,64,0.15)', borderColor: 'rgba(58,90,64,0.25)'}}>
              <svg className="w-6 h-6" style={{color: 'var(--accent)'}} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div className="text-right min-w-0 flex-1 ml-3">
              <p className="text-[var(--muted-foreground)] text-xs mb-1 font-medium truncate">Total Fees</p>
              <p className="text-xl sm:text-2xl lg:text-3xl font-bold" style={{background: 'linear-gradient(90deg, #9bbd90, #3a5a40)', WebkitBackgroundClip: 'text', color: 'transparent'}}>$445.23</p>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--muted-foreground)] truncate">This month</span>
            <span className="text-[var(--muted-foreground)] font-semibold truncate ml-2">2.9% avg</span>
          </div>
        </div>

        <div className="glass border border-[var(--border)]/50 rounded-3xl p-6 text-[var(--foreground)] shadow-2xl hover:shadow-purple-500/25 hover:scale-105 transition-all duration-500 glow group min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-gradient-to-br from-purple-400/30 to-purple-600/30 p-3 rounded-2xl backdrop-blur-sm border border-purple-400/20 group-hover:scale-110 transition-transform flex-shrink-0">
              <svg className="w-6 h-6 text-purple-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div className="text-right min-w-0 flex-1 ml-3">
              <p className="text-[var(--muted-foreground)] text-xs mb-1 font-medium truncate">Active Customers</p>
              <p className="text-xl sm:text-2xl lg:text-3xl font-bold bg-gradient-to-r from-purple-400 to-purple-300 bg-clip-text text-transparent break-words leading-tight">1,247</p>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--muted-foreground)] truncate">Total active</span>
            <span className="text-green-400 font-semibold truncate ml-2">+8.2%</span>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative z-10">
        {/* Left Column - Balance and Fees */}
        <div className="lg:col-span-2 space-y-8">
          {/* Balance Card */}
          <div className="glass border border-[var(--border)]/50 rounded-3xl shadow-2xl hover:shadow-indigo-500/10 transition-all duration-500">
            <StripeBalanceCard />
          </div>
          
          {/* Recent Charges */}
          <div className="glass border border-[var(--border)]/50 rounded-3xl shadow-2xl hover:shadow-blue-500/10 transition-all duration-500">
            <StripeChargesList />
          </div>
        </div>

        {/* Right Column - Fees and Upcoming */}
        <div className="space-y-8">
          {/* Fees Summary */}
          <div className="glass border border-[var(--border)]/50 rounded-3xl shadow-2xl hover:shadow-purple-500/10 transition-all duration-500">
            <StripeFeesSummary />
          </div>
          
          {/* Upcoming Charges */}
          <div className="glass border border-[var(--border)]/50 rounded-3xl shadow-2xl hover:shadow-cyan-500/10 transition-all duration-500">
            <UpcomingChargesWidget />
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="glass border border-[var(--border)]/50 rounded-3xl shadow-2xl p-8 relative z-10">
        <h2 className="text-2xl font-bold text-[var(--foreground)] mb-8 gradient-text">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <a
            href="/fees"
            className="group glass p-8 rounded-2xl transition-all duration-500 hover:scale-105 glow-hover"
            style={{borderColor: 'rgba(58,90,64,0.25)'}}
          >
            <div className="flex items-center mb-4">
              <div className="p-3 rounded-2xl backdrop-blur-sm border group-hover:scale-110 transition-transform" style={{background: 'rgba(58,90,64,0.15)', borderColor: 'rgba(58,90,64,0.25)'}}>
                <span className="text-xl filter drop-shadow-lg" style={{color: 'var(--accent)'}}>📊</span>
              </div>
              <h3 className="ml-4 font-semibold text-[var(--foreground)]">Fee Analysis</h3>
            </div>
            <p className="text-sm text-[var(--muted-foreground)]">
              Deep dive into your transaction fees and costs
            </p>
          </a>

          <a
            href="/subscriptions"
            className="group glass border border-green-400/20 hover:border-green-400/40 p-8 rounded-2xl transition-all duration-500 hover:shadow-green-500/25 hover:scale-105 glow-hover"
          >
            <div className="flex items-center mb-4">
              <div className="bg-gradient-to-br from-green-500/30 to-green-600/30 p-3 rounded-2xl backdrop-blur-sm border border-green-400/20 group-hover:scale-110 transition-transform">
                <span className="text-green-300 text-xl filter drop-shadow-lg">🔄</span>
              </div>
              <h3 className="ml-4 font-semibold text-[var(--foreground)]">Subscriptions</h3>
            </div>
            <p className="text-sm text-[var(--muted-foreground)]">
              Manage recurring billing and subscriptions
            </p>
          </a>

          <a
            href="/calendar"
            className="group glass p-8 rounded-2xl transition-all duration-500 hover:scale-105 glow-hover"
            style={{borderColor: 'color-mix(in srgb, var(--primary) 25%, transparent)'}}
          >
            <div className="flex items-center mb-4">
              <div className="p-3 rounded-2xl backdrop-blur-sm border group-hover:scale-110 transition-transform" style={{background: 'color-mix(in srgb, var(--primary) 15%, transparent)', borderColor: 'color-mix(in srgb, var(--primary) 25%, transparent)'}}>
                <span className="text-xl filter drop-shadow-lg" style={{color: 'var(--primary)'}}>📅</span>
              </div>
              <h3 className="ml-4 font-semibold text-[var(--foreground)]">Calendar</h3>
            </div>
            <p className="text-sm text-[var(--muted-foreground)]">
              View scheduled payments and billing dates
            </p>
          </a>
        </div>
      </div>

      {/* Status Info */}
      <div className="glass border border-[var(--border)]/50 rounded-3xl p-8 shadow-2xl relative z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="w-3 h-3 bg-green-400 rounded-full pulse-soft mr-4 shadow-lg shadow-green-400/50"></div>
            <div>
              <p className="font-bold text-[var(--foreground)] text-lg">System Status: All Systems Operational</p>
              <p className="text-sm text-[var(--muted-foreground)] mt-1">
                Connected to Stripe API • Last updated: {new Date().toLocaleTimeString()}
              </p>
            </div>
          </div>
          <div className="hidden sm:block">
            <div className="glass border border-[var(--border)]/50 px-6 py-3 rounded-2xl shadow-lg">
              <span className="text-sm font-medium text-[var(--foreground)]">Live Mode</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

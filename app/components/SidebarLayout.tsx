'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from '../contexts/ThemeContext';

interface SidebarLayoutProps {
  children: React.ReactNode;
}

export default function SidebarLayout({ children }: SidebarLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarMinimized, setSidebarMinimized] = useState(false);
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();

  const navigation = [
    {
      name: 'Dashboard',
      href: '/',
      icon: '📊',
      description: 'Overview'
    },
    {
      name: 'Subscriptions',
      href: '/subscriptions',
      icon: '🔄',
      description: 'Manage subscriptions'
    },
    {
      name: 'Fee Analysis',
      href: '/fees',
      icon: '💰',
      description: 'Fee breakdown'
    },
    {
      name: 'Calendar',
      href: '/calendar',
      icon: '📅',
      description: 'Schedule view'
    },
    {
      name: 'Instagram DMs',
      href: '/instagram-dms',
      icon: '💬',
      description: 'Track conversations'
    }
    ,{
      name: 'IG Ad Tracker',
      href: '/ad-tracker',
      icon: '📈',
      description: 'Track IG ads metrics'
    },
    {
      name: 'FB Messenger Ads',
      href: '/messenger-ads',
      icon: '📱',
      description: 'Track FB Messenger campaigns'
    }
  ];

  const isActive = (href: string) => {
    if (href === '/') {
      return pathname === '/';
    }
    return pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen bg-[var(--background)] relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-32 w-96 h-96 rounded-full blur-3xl animate-pulse" style={{background: 'var(--gradient-1)', opacity: 0.18}}></div>
        <div className="absolute -bottom-40 -left-32 w-96 h-96 rounded-full blur-3xl animate-pulse delay-1000" style={{background: 'var(--gradient-4)', opacity: 0.16}}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full blur-3xl animate-pulse delay-2000" style={{background: 'var(--gradient-2)', opacity: 0.12}}></div>
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex h-screen relative z-10">
        {/* Sidebar */}
        <div className={`fixed inset-y-0 left-0 z-50 glass border-r border-white/10 transform transition-all duration-500 ease-out lg:translate-x-0 lg:relative lg:inset-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } ${
          sidebarMinimized ? 'w-20' : 'w-80'
        }`}>
          <div className="flex flex-col h-full">
            {/* Mobile close button */}
            <div className="lg:hidden flex justify-end p-4 flex-shrink-0 border-b border-[var(--border)]/70">
              <button
                onClick={() => setSidebarOpen(false)}
                className="p-2 rounded-xl text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)]/50 transition-all"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Scrollable content area */}
            <div className="flex-1 overflow-y-auto">
              {/* Navigation */}
              <nav className={`py-8 ${sidebarMinimized ? 'px-2' : 'px-6'}`}>
                <div className="space-y-3">
                  {!sidebarMinimized ? (
                    <div className="flex items-center justify-between px-4 mb-6">
                      <p className="text-xs font-semibold text-[var(--muted-foreground)] uppercase tracking-wider">
                        Main Menu
                      </p>
                      <button
                        onClick={() => setSidebarMinimized(!sidebarMinimized)}
                        className="p-1 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)]/50 transition-all"
                        title="Minimize sidebar"
                      >
                        <svg 
                          className="w-4 h-4 transition-transform duration-200" 
                          fill="none" 
                          stroke="currentColor" 
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                        </svg>
                      </button>
                    </div>
                  ) : (
                    <div className="flex justify-center mb-6">
                      <button
                        onClick={() => setSidebarMinimized(!sidebarMinimized)}
                        className="p-2 rounded-lg text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)]/50 transition-all"
                        title="Expand sidebar"
                      >
                        <svg 
                          className="w-4 h-4 transition-transform duration-200 rotate-180" 
                          fill="none" 
                          stroke="currentColor" 
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                        </svg>
                      </button>
                    </div>
                  )}
                  {navigation.map((item) => (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={`group flex items-center rounded-2xl transition-all duration-300 hover:scale-105 ${
                        sidebarMinimized ? 'px-3 py-4 justify-center' : 'px-4 py-4'
                      } ${
                        isActive(item.href)
                          ? 'text-[var(--foreground)] shadow-2xl border glow'
                          : 'text-[var(--muted-foreground)] hover:bg-[var(--muted)]/20 hover:text-[var(--foreground)] hover:shadow-lg'
                      }`}
                      onClick={() => setSidebarOpen(false)}
                      title={sidebarMinimized ? item.name : undefined}
                    >
                      <span className="text-xl filter drop-shadow-lg">{item.icon}</span>
                      {!sidebarMinimized && (
                        <>
                          <span className="ml-4"></span>
                          <div className="flex-1">
                            <div className="font-medium">{item.name}</div>
                            <div className={`text-xs ${isActive(item.href) ? 'text-[var(--primary)]' : 'text-[var(--muted-foreground)]' }`}>
                              {item.description}
                            </div>
                          </div>
                          {isActive(item.href) && (<div className="w-2 h-2 rounded-full pulse-soft" style={{backgroundColor: 'var(--primary)'}}></div>)}
                        </>
                      )}
                    </Link>
                  ))}
                </div>
              </nav>

              {/* Settings section */}
              <div className={`py-4 border-t border-[var(--border)]/70 ${sidebarMinimized ? 'px-2' : 'px-6'}`}>
                <div className="space-y-2">
                  {!sidebarMinimized && (
                    <p className="text-xs font-semibold text-[var(--muted-foreground)] uppercase tracking-wider px-4 mb-3">
                      Settings
                    </p>
                  )}
                  <button
                    onClick={async () => {
                      try {
                        await fetch('/api/auth/logout', { method: 'POST' });
                        window.location.reload();
                      } catch (error) {
                        console.error('Logout failed:', error);
                      }
                    }}
                    className={`w-full group flex items-center text-sm font-medium rounded-2xl transition-all duration-300 hover:scale-105 text-[var(--destructive)] hover:bg-[var(--destructive)]/10 hover:shadow-lg ${
                      sidebarMinimized ? 'px-3 py-3 justify-center' : 'px-4 py-3'
                    }`}
                    title={sidebarMinimized ? 'Logout' : undefined}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    {!sidebarMinimized && <span className="ml-3">Logout</span>}
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top bar */}
          <div className="sticky top-0 z-30 glass backdrop-blur-2xl border-b border-[var(--border)]/70">
            <div className="flex items-center justify-between h-20 px-8">
              <div className="flex items-center">
                <button
                  onClick={() => setSidebarOpen(true)}
                  className="lg:hidden p-2 rounded-xl text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)]/50 transition-all"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
                
                <div className="ml-6 lg:ml-0">
                  <h2 className="text-2xl font-bold text-[var(--foreground)] gradient-text display-font">
                    {navigation.find(item => isActive(item.href))?.name || 'Dashboard'}
                  </h2>
                </div>
              </div>
              
              <div className="flex items-center space-x-6">
                {/* Theme Toggle */}
                <button
                  onClick={toggleTheme}
                  className="p-3 text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--muted)]/50 rounded-xl transition-all"
                  title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                >
                  {theme === 'dark' ? (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                  ) : (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                    </svg>
                  )}
                </button>

                {/* Search */}
                <div className="hidden sm:block relative">
                  <input
                    type="text"
                    placeholder="Search here..."
                    className="w-72 pl-12 pr-4 py-3 glass border border-[var(--border)]/70 rounded-2xl text-sm text-[var(--foreground)] placeholder-[var(--muted-foreground)] focus:ring-2 focus:ring-[var(--primary)] focus:border-[var(--primary)] transition-all"
                  />
                  <svg className="w-5 h-5 text-[var(--muted-foreground)] absolute left-4 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>


                {/* New Invoice Button */}
                <button className="text-[var(--primary-foreground)] px-6 py-3 rounded-2xl text-sm font-medium flex items-center space-x-3 shadow-2xl hover:scale-105 transition-all glow" style={{background: 'var(--gradient-2)'}}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span>New Invoice</span>
                </button>
              </div>
            </div>
          </div>

          {/* Page content */}
          <main className="flex-1 p-8 overflow-auto relative">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
} 
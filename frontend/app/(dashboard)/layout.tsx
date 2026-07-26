'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useStore } from '@/store/useStore';
import { authApi } from '@/services/auth';
import {
  LayoutDashboard, Package, Users, Warehouse, ShoppingCart, ShoppingBag,
  ArrowRightLeft, SlidersHorizontal, RotateCcw, BarChart3, UserCheck, Settings, LogOut, Store
} from 'lucide-react';

const NAV_ITEMS = [
  { label: 'Overview', href: '/overview', icon: LayoutDashboard },
  { label: 'Catalog', href: '/catalog', icon: Package },
  { label: 'Partners', href: '/partners', icon: Users },
  { label: 'Inventory', href: '/inventory', icon: Warehouse },
  { label: 'Purchase Orders', href: '/purchase-orders', icon: ShoppingCart },
  { label: 'Sales Orders', href: '/sales-orders', icon: ShoppingBag },
  { label: 'Transfers', href: '/transfers', icon: ArrowRightLeft },
  { label: 'Adjustments', href: '/adjustments', icon: SlidersHorizontal },
  { label: 'RMA (Returns)', href: '/rma', icon: RotateCcw },
  { label: 'Reports', href: '/reports', icon: BarChart3 },
  { label: 'Users & Roles', href: '/users', icon: UserCheck },
  { label: 'Stores', href: '/stores', icon: Store },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, memberships, activeStore, stores, setActiveStore, logout, initSession } = useStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      authApi.getMe()
        .then((data) => {
          initSession({ user: data.user, memberships: data.memberships, token: '' });
          setLoading(false);
        })
        .catch(() => {
          router.push('/login');
        });
    } else {
      setLoading(false);
    }
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">
        Loading organization session...
      </div>
    );
  }

  const activeMembership = memberships[0];

  return (
    <div className="min-h-screen flex bg-slate-950 text-slate-100">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between shrink-0">
        <div>
          <div className="p-5 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-lg text-blue-400">StockSphere</h2>
              <p className="text-xs text-slate-400 font-medium">Inventory, in full view.</p>
              <p className="text-[11px] text-slate-500 truncate max-w-[170px] mt-0.5">
                {activeMembership?.organization_name || 'Organization'}
              </p>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <div className="truncate">
              <p className="text-sm font-medium text-slate-200 truncate">{user?.full_name || user?.email}</p>
              <p className="text-xs text-slate-400">{activeMembership?.role_name || 'Member'}</p>
            </div>
            <button
              onClick={() => {
                logout();
                router.push('/login');
              }}
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header with Active Store Switcher */}
        <header className="h-16 bg-slate-900/60 backdrop-blur-md border-b border-slate-800 px-6 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">Active Location:</span>
            <select
              value={activeStore?.id || ''}
              onChange={(e) => {
                const selected = stores.find((s) => s.id === e.target.value);
                if (selected) setActiveStore(selected);
              }}
              className="bg-slate-800 border border-slate-700 text-slate-200 text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:border-blue-500"
            >
              {stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name} ({store.location_type})
                </option>
              ))}
              {stores.length === 0 && <option value="">All Locations</option>}
            </select>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Live System
            </span>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

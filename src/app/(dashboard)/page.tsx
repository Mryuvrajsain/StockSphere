'use client';

import React, { useEffect, useState } from 'react';
import { KPICards, KPIMetrics } from '@/features/dashboard/components/kpi-cards';
import { StockChart } from '@/features/dashboard/components/stock-chart';
import { StockTable } from '@/features/dashboard/components/stock-table';
import { createClient } from '@/shared/lib/supabase/client';
import { Activity, Radio } from 'lucide-react';

export default function ExecutiveDashboardPage() {
  const [isRealtimeActive, setIsRealtimeActive] = useState(false);
  const [metrics, setMetrics] = useState<KPIMetrics>({
    totalActiveSkus: 1420,
    lowStockAlerts: 7,
    inboundToday: 38,
    outboundToday: 24,
  });

  useEffect(() => {
    // Supabase Realtime Subscription Listener for stock level updates
    const supabase = createClient();

    const channel = supabase
      .channel('realtime_inventory_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'inventory_items' },
        (payload: Record<string, unknown>) => {
          console.log('Realtime inventory payload received:', payload);
          // Increment counters live
          setMetrics((prev) => ({
            ...prev,
            totalActiveSkus: prev.totalActiveSkus + 1,
          }));
        }
      )
      .subscribe((status: string) => {
        if (status === 'SUBSCRIBED') {
          setIsRealtimeActive(true);
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <main className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-3">
            Plant Executive KPI Dashboard
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Manufacturing Operations • Real-time Stock Levels & Movement Tracking
          </p>
        </div>

        {/* Realtime Status Indicator */}
        <div className="flex items-center gap-3 bg-slate-900 border border-slate-700 px-4 py-2 rounded-xl">
          <div className="relative flex items-center justify-center">
            <span
              className={`w-3 h-3 rounded-full ${
                isRealtimeActive ? 'bg-emerald-500 animate-ping absolute' : 'bg-amber-500'
              }`}
            />
            <span
              className={`w-3 h-3 rounded-full relative ${
                isRealtimeActive ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Radio className="w-4 h-4 text-emerald-400" />
            {isRealtimeActive ? 'Supabase Realtime Live' : 'Connecting Stream...'}
          </span>
        </div>
      </div>

      {/* 1. KPI Cards */}
      <KPICards metrics={metrics} />

      {/* 2. Stock Analytics Chart */}
      <StockChart />

      {/* 3. Interactive Stock Table */}
      <StockTable />
    </main>
  );
}

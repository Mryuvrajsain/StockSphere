'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '@/services/analytics';
import { useStore } from '@/store/useStore';
import ReorderWidget from '@/components/dashboard/ReorderWidget';
import { Package, AlertTriangle, ShoppingCart, ShoppingBag, ArrowUpRight } from 'lucide-react';
import { formatINR, formatIndianDate, formatIndianNumber } from '@/utils/format';
import { useRouter } from 'next/navigation';

export default function OverviewPage() {
  const router = useRouter();
  const activeOrgId = useStore((state) => state.activeOrgId);
  const activeStore = useStore((state) => state.activeStore);

  const { data: metrics, isLoading } = useQuery({
    queryKey: ['dashboard-metrics', activeOrgId],
    queryFn: () => analyticsApi.getDashboardMetrics(activeOrgId!),
    enabled: !!activeOrgId,
  });

  const { data: aiSuggestions } = useQuery({
    queryKey: ['ai-suggestions', activeOrgId, activeStore?.id],
    queryFn: () => analyticsApi.getAISuggestions(activeOrgId!, activeStore?.id),
    enabled: !!activeOrgId,
  });

  if (isLoading) {
    return <div className="text-slate-400">Loading overview analytics...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Executive Overview</h1>
        <p className="text-slate-400 text-sm">Real-time inventory levels, valuation, and order flow metrics</p>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
            <span>Total Valuation</span>
            <span className="font-bold text-emerald-400 text-sm">₹</span>
          </div>
          <p className="text-2xl font-bold text-emerald-400 mt-2">
            {formatINR(metrics?.total_valuation)}
          </p>
          <span className="text-xs text-slate-500 mt-1 block">Based on cost price</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
            <span>Catalog Items</span>
            <Package className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-slate-100 mt-2">{metrics?.total_products || 0}</p>
          <span className="text-xs text-slate-500 mt-1 block">Active product SKUs</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
            <span>Low Stock Alerts</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-amber-400 mt-2">{metrics?.low_stock_count || 0}</p>
          <span className="text-xs text-slate-500 mt-1 block">Below safety threshold</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
            <span>Order Pipeline</span>
            <ShoppingCart className="w-4 h-4 text-purple-400" />
          </div>
          <div className="flex items-center gap-4 mt-2">
            <div>
              <span className="text-xs text-slate-400 block">POs</span>
              <span className="text-lg font-bold text-purple-400">{metrics?.pending_pos || 0}</span>
            </div>
            <div className="border-r border-slate-800 h-8" />
            <div>
              <span className="text-xs text-slate-400 block">SOs</span>
              <span className="text-lg font-bold text-blue-400">{metrics?.active_sos || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* AI Forecasting Widget */}
      <ReorderWidget
        suggestions={aiSuggestions?.suggestions || []}
      />

      {/* Recent Ledger Movements Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
        <h3 className="font-bold text-slate-100 mb-4">Recent Ledger Activity</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-800/60 text-xs uppercase text-slate-400 font-semibold border-b border-slate-700">
              <tr>
                <th className="p-3">SKU / Product</th>
                <th className="p-3">Location</th>
                <th className="p-3">Movement</th>
                <th className="p-3">Reason</th>
                <th className="p-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {metrics?.recent_movements?.map((m: any) => (
                <tr key={m.id} className="hover:bg-slate-800/40">
                  <td className="p-3 font-medium text-slate-200">
                    {m.product_name} <span className="text-xs text-slate-500">({m.sku})</span>
                  </td>
                  <td className="p-3">{m.location_name}</td>
                  <td className="p-3">
                    <span
                      className={`font-semibold ${
                        m.delta > 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {m.delta > 0 ? `+${m.delta}` : m.delta}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded text-xs bg-slate-800 border border-slate-700 text-slate-300">
                      {m.reason}
                    </span>
                  </td>
                  <td className="p-3 text-xs text-slate-400">
                    {formatIndianDate(m.created_at)}
                  </td>
                </tr>
              ))}
              {(!metrics?.recent_movements || metrics.recent_movements.length === 0) && (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-slate-500">
                    No ledger entries recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

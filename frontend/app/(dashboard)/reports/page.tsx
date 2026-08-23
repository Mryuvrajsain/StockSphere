'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '@/services/analytics';
import { useStore } from '@/store/useStore';
import { BarChart3, AlertCircle } from 'lucide-react';
import { formatIndianNumber } from '@/utils/format';

export default function ReportsPage() {
  const activeOrgId = useStore((state) => state.activeOrgId);

  const { data: lowStockItems } = useQuery({
    queryKey: ['low-stock', activeOrgId],
    queryFn: () => analyticsApi.getLowStockItems(),
    enabled: !!activeOrgId,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Analytics & Reports</h1>
        <p className="text-slate-400 text-sm">Low stock inventory reports and audit logs</p>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
        <div className="flex items-center gap-2 mb-4">
          <AlertCircle className="w-5 h-5 text-amber-400" />
          <h3 className="font-bold text-slate-100">Low Stock Reorder Exception Report</h3>
        </div>

        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-800/60 text-xs uppercase text-slate-400 font-semibold border-b border-slate-700">
            <tr>
              <th className="p-3">Product Name</th>
              <th className="p-3">SKU</th>
              <th className="p-3">Location</th>
              <th className="p-3">On Hand</th>
              <th className="p-3">Threshold</th>
              <th className="p-3">Deficit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {lowStockItems?.map((item: any) => (
              <tr key={item.id} className="hover:bg-slate-800/40">
                <td className="p-3 font-semibold text-slate-100">{item.product_name}</td>
                <td className="p-3 text-xs font-mono text-blue-400">{item.sku}</td>
                <td className="p-3">{item.location_name}</td>
                <td className="p-3 font-bold text-amber-400">{formatIndianNumber(item.quantity_on_hand)}</td>
                <td className="p-3 text-slate-400">{formatIndianNumber(item.threshold)}</td>
                <td className="p-3 font-bold text-red-400">
                  {formatIndianNumber(Math.max(0, item.threshold - item.quantity_on_hand))}
                </td>
              </tr>
            ))}
            {(!lowStockItems || lowStockItems.length === 0) && (
              <tr>
                <td colSpan={6} className="p-4 text-center text-slate-500">
                  All inventory levels are optimal. No stock deficits detected.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

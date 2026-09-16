'use client';

import React, { useState, useMemo } from 'react';
import { Search, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { MOCK_INVENTORY } from '@/shared/constants/mock-data';

export type StockCategory = 'RAW_MATERIAL' | 'WIP' | 'FINISHED_GOOD';
export type StockStatus = 'OK' | 'LOW_STOCK' | 'CRITICAL';

export interface InventoryItem {
  id: string;
  sku: string;
  itemName: string;
  category: StockCategory;
  location: string;
  lotNumber: string;
  quantity: number;
  reorderPoint: number;
  uom: string;
  status: StockStatus;
}

export function StockTable({ initialData = MOCK_INVENTORY }: { initialData?: InventoryItem[] }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const filteredItems = useMemo(() => {
    return initialData.filter((item) => {
      const matchesSearch =
        item.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.lotNumber.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory =
        selectedCategory === 'ALL' || item.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [initialData, searchTerm, selectedCategory]);

  return (
    <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 shadow-lg dark:shadow-xl transition-colors">
      {/* Search & Filter Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Live Inventory Stock Levels</h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">Real-time bin locations & minimum reorder threshold monitors</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Search Input */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search SKU, Name, Lot..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 text-sm focus:outline-none focus:border-sky-400"
            />
          </div>

          {/* Category Filter Dropdown */}
          <div className="relative">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-sm font-semibold focus:outline-none focus:border-sky-400"
            >
              <option value="ALL">All Categories</option>
              <option value="RAW_MATERIAL">Raw Materials</option>
              <option value="WIP">Work-In-Progress (WIP)</option>
              <option value="FINISHED_GOOD">Finished Goods</option>
            </select>
          </div>
        </div>
      </div>

      {/* Stock Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
          <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 uppercase tracking-wider text-xs font-bold border-b border-slate-200 dark:border-slate-700">
            <tr>
              <th className="py-3.5 px-4">Item SKU</th>
              <th className="py-3.5 px-4">Item Name</th>
              <th className="py-3.5 px-4">Category</th>
              <th className="py-3.5 px-4">Location</th>
              <th className="py-3.5 px-4">Lot #</th>
              <th className="py-3.5 px-4 text-right">Quantity</th>
              <th className="py-3.5 px-4 text-right">Reorder Pt</th>
              <th className="py-3.5 px-4 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-slate-500 font-medium">
                  No inventory items matching filter criteria.
                </td>
              </tr>
            ) : (
              filteredItems.map((item) => {
                const isCritical = item.status === 'CRITICAL';
                const isLow = item.status === 'LOW_STOCK';

                return (
                  <tr
                    key={item.id}
                    className={`transition-colors hover:bg-slate-100/60 dark:hover:bg-slate-800/60 ${
                      isCritical
                        ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100 font-semibold'
                        : isLow
                        ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-100 font-medium'
                        : ''
                    }`}
                  >
                    <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">{item.sku}</td>
                    <td className="py-3.5 px-4 max-w-xs truncate">{item.itemName}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-300">
                        {item.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">{item.location}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-sky-700 dark:text-sky-400 font-bold">{item.lotNumber}</td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-slate-900 dark:text-white text-base">
                      {item.quantity} <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">{item.uom}</span>
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-500 dark:text-slate-400 font-mono">
                      {item.reorderPoint}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {isCritical ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-extrabold bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800">
                          <ShieldAlert className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                          CRITICAL
                        </span>
                      ) : isLow ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-extrabold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          LOW STOCK
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          OK
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

'use client';

import React from 'react';
import { Search, Filter, Barcode, RefreshCw } from 'lucide-react';

interface StockFiltersProps {
  search: string;
  onSearchChange: (val: string) => void;
  category: string;
  onCategoryChange: (val: string) => void;
  stockHealth: string;
  onStockHealthChange: (val: string) => void;
  onRefresh: () => void;
  isScanning?: boolean;
}

export function StockFilters({
  search,
  onSearchChange,
  category,
  onCategoryChange,
  stockHealth,
  onStockHealthChange,
  onRefresh,
  isScanning,
}: StockFiltersProps) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4 shadow-md">
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search Bar with Barcode Scanner Indicator */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search SKU, Item Name, Bin Location, or Scan Barcode..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-12 py-2.5 text-sm text-white placeholder-slate-500 font-medium focus:outline-none focus:ring-2 focus:ring-sky-500 transition-all"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
            <span
              className={`p-1 rounded-md ${
                isScanning ? 'bg-amber-500/20 text-amber-400 animate-pulse' : 'text-slate-600'
              }`}
              title="Hardware Gun Listener Active"
            >
              <Barcode className="w-4 h-4" />
            </span>
          </div>
        </div>

        {/* Filters & Refresh */}
        <div className="flex items-center gap-2 overflow-x-auto">
          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <select
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-slate-900 text-white">All Categories</option>
              <option value="RAW_MATERIAL" className="bg-slate-900 text-white">Raw Material</option>
              <option value="WIP" className="bg-slate-900 text-white">WIP (Work In Progress)</option>
              <option value="FINISHED_GOOD" className="bg-slate-900 text-white">Finished Goods</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5">
            <select
              value={stockHealth}
              onChange={(e) => onStockHealthChange(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-slate-900 text-white">All Stock Health</option>
              <option value="CRITICAL" className="bg-slate-900 text-white">Critical Stock</option>
              <option value="LOW_STOCK" className="bg-slate-900 text-white">Low Stock</option>
              <option value="OPTIMAL" className="bg-slate-900 text-white">Optimal Stock</option>
            </select>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all shrink-0"
            title="Refresh Stock View"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

// ponytail: Multi-level filter bar with hardware barcode gun state indicator.

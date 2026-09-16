'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Layers, Sparkles, Barcode, ShieldAlert, PackageCheck, AlertCircle } from 'lucide-react';
import { getStockOverview, StockOverviewItem } from '@/features/inventory/actions/stock-actions';
import { StockFilters } from '@/features/stock-view/components/stock-filters';
import { StockGrid } from '@/features/stock-view/components/stock-grid';
import { LotDetailsDrawer } from '@/features/stock-view/components/lot-details-drawer';
import { FefoTransferForm } from '@/features/transfers/components/fefo-transfer-form';
import { useHardwareScanner } from '@/shared/hooks/use-hardware-scanner';

export default function StockViewPage() {
  const [items, setItems] = useState<StockOverviewItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [stockHealth, setStockHealth] = useState('ALL');
  const [selectedItem, setSelectedItem] = useState<StockOverviewItem | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [showFefoForm, setShowFefoForm] = useState(false);
  const [lastScannedBarcode, setLastScannedBarcode] = useState<string | null>(null);

  const fetchStock = useCallback(async () => {
    setIsLoading(true);
    const res = await getStockOverview({
      category,
      stockHealth,
      search,
      page: 1,
      pageSize: 50,
    });
    if (res.data) {
      setItems(res.data);
    }
    setIsLoading(false);
  }, [category, stockHealth, search]);

  useEffect(() => {
    fetchStock();
  }, [fetchStock]);

  // Hardware Scanner Gun Integration
  useHardwareScanner({
    onScan: (barcode) => {
      setLastScannedBarcode(barcode);
      setSearch(barcode);
    },
    maxIntervalMs: 30,
    minLength: 3,
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
              <Layers className="w-7 h-7 text-sky-500" />
              Plant Stock Visibility & Lot Monitoring
            </h1>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-black uppercase tracking-wider">
              Real-time
            </span>
          </div>
          <p className="text-xs text-slate-400 font-medium">
            Aggregated plant inventory with quality control guards, FEFO rules, and hardware scanner support.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowFefoForm(!showFefoForm)}
            className="px-4 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg hover:shadow-amber-500/20 transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>{showFefoForm ? 'Hide FEFO Form' : 'Issue Stock (FEFO Rule)'}</span>
          </button>
        </div>
      </div>

      {/* Hardware Scanner Active Notification Pill */}
      {lastScannedBarcode && (
        <div className="p-4 rounded-xl bg-sky-950/80 border border-sky-800 text-sky-300 flex items-center justify-between font-bold text-xs">
          <div className="flex items-center gap-2">
            <Barcode className="w-4 h-4 text-sky-400" />
            <span>Scanned Barcode Gun Input: <strong className="font-mono text-white text-sm ml-1">{lastScannedBarcode}</strong></span>
          </div>
          <button
            onClick={() => {
              setLastScannedBarcode(null);
              setSearch('');
            }}
            className="text-sky-400 hover:underline text-xs"
          >
            Clear Search
          </button>
        </div>
      )}

      {/* FEFO Transfer Form Collapsible */}
      {showFefoForm && (
        <div className="animate-in fade-in duration-200">
          <FefoTransferForm onSuccess={fetchStock} />
        </div>
      )}

      {/* Multi-Level Filters */}
      <StockFilters
        search={search}
        onSearchChange={setSearch}
        category={category}
        onCategoryChange={setCategory}
        stockHealth={stockHealth}
        onStockHealthChange={setStockHealth}
        onRefresh={fetchStock}
        isScanning={Boolean(lastScannedBarcode)}
      />

      {/* Real-time High-Density Grid */}
      <StockGrid
        items={items}
        isLoading={isLoading}
        onSelectRow={(item) => {
          setSelectedItem(item);
          setIsDrawerOpen(true);
        }}
      />

      {/* Lot Details Slide-Over Drawer */}
      <LotDetailsDrawer
        item={selectedItem}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
      />
    </div>
  );
}

// ponytail: Production Stock View page combining real-time aggregation, filters, lot details drawer, and FEFO form.

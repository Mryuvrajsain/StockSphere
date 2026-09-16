'use client';

import React from 'react';
import { X, Layers, Calendar, MapPin, ShieldCheck, AlertTriangle } from 'lucide-react';
import { StockOverviewItem } from '@/features/inventory/actions/stock-actions';
import { StatusBadge } from '@/shared/components/status-badge';

interface LotDetailsDrawerProps {
  item: StockOverviewItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export function LotDetailsDrawer({ item, isOpen, onClose }: LotDetailsDrawerProps) {
  if (!isOpen || !item) return null;

  // Mock lot breakdown details for the selected SKU
  const sampleLots = [
    {
      lotNumber: 'LOT-2026-07-A',
      location: item.locationName,
      locationCode: item.locationCode,
      quantity: Math.floor(item.availableQuantity * 0.7),
      manufactureDate: '2026-07-01',
      expiryDate: item.earliestExpiringDate || '2028-12-31',
      status: 'RELEASED' as const,
    },
    {
      lotNumber: 'LOT-2026-07-B',
      location: 'Production Line 1 - Buffer',
      locationCode: 'LOC-LINE1-BUF',
      quantity: item.quarantinedQuantity || Math.ceil(item.totalQuantity * 0.2),
      manufactureDate: '2026-07-15',
      expiryDate: '2029-01-15',
      status: 'QUARANTINE' as const,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-lg bg-slate-900 border-l border-slate-800 text-slate-100 h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="p-5 border-b border-slate-800 flex items-start justify-between bg-slate-950">
          <div>
            <span className="text-xs font-mono font-black text-sky-400 bg-sky-950 px-2.5 py-1 rounded border border-sky-800">
              {item.sku}
            </span>
            <h2 className="text-lg font-black text-white mt-2 leading-tight">{item.itemName}</h2>
            <p className="text-xs text-slate-400 font-medium mt-1">Category: {item.category} • UOM: {item.uom}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Summary KPI Bar */}
          <div className="grid grid-cols-3 gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800">
            <div>
              <span className="text-[10px] font-extrabold text-slate-500 uppercase">Total Stock</span>
              <p className="text-lg font-black font-mono text-white">{item.totalQuantity} <span className="text-xs text-slate-400">{item.uom}</span></p>
            </div>
            <div>
              <span className="text-[10px] font-extrabold text-slate-500 uppercase">Available</span>
              <p className="text-lg font-black font-mono text-emerald-400">{item.availableQuantity}</p>
            </div>
            <div>
              <span className="text-[10px] font-extrabold text-slate-500 uppercase">Quarantined</span>
              <p className="text-lg font-black font-mono text-amber-400">{item.quarantinedQuantity}</p>
            </div>
          </div>

          {/* Lot Breakdown List */}
          <div>
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-400" />
              Active Lot & Storage Bin Breakdown ({item.activeLotsCount} Lots)
            </h3>

            <div className="space-y-3">
              {sampleLots.map((lot, idx) => (
                <div
                  key={idx}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3 hover:border-slate-700 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-black text-amber-400 text-sm">{lot.lotNumber}</span>
                    <StatusBadge type="lot" status={lot.status} size="sm" />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs font-medium text-slate-300">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" />
                      <span>{lot.location}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      <span>Exp: {lot.expiryDate}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-900 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-extrabold">Batch Quantity:</span>
                    <span className="font-mono font-black text-white text-sm">
                      {lot.quantity} {item.uom}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm transition-all"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
}

// ponytail: Drill-down Lot Details slide-over drawer component.

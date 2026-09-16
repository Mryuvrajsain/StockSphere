'use client';

import React from 'react';
import { ChevronRight, ShieldCheck, AlertTriangle, Layers } from 'lucide-react';
import { StockOverviewItem } from '@/features/inventory/actions/stock-actions';
import { StatusBadge } from '@/shared/components/status-badge';

interface StockGridProps {
  items: StockOverviewItem[];
  onSelectRow: (item: StockOverviewItem) => void;
  isLoading?: boolean;
}

export function StockGrid({ items, onSelectRow, isLoading }: StockGridProps) {
  if (isLoading) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-400 font-bold space-y-3">
        <div className="w-8 h-8 border-4 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p>Loading real-time stock overview from database...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 font-bold space-y-2">
        <Layers className="w-10 h-10 text-slate-600 mx-auto" />
        <p className="text-white text-base font-extrabold">No Stock Items Found</p>
        <p className="text-xs text-slate-500">Try adjusting search query or multi-level category filters.</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-200">
          <thead className="bg-slate-950 text-[11px] font-black uppercase text-slate-400 tracking-wider border-b border-slate-800 select-none">
            <tr>
              <th className="py-4 px-4">Item SKU & Name</th>
              <th className="py-4 px-4">Category</th>
              <th className="py-4 px-4">Primary Location</th>
              <th className="py-4 px-4 text-right">Total Stock</th>
              <th className="py-4 px-4 text-right">Available (QC)</th>
              <th className="py-4 px-4 text-right">Quarantined</th>
              <th className="py-4 px-4 text-center">Earliest Expiry</th>
              <th className="py-4 px-4 text-center">Stock Health</th>
              <th className="py-4 px-4 text-center">Lot Drilldown</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-800 font-medium">
            {items.map((item) => (
              <tr
                key={`${item.itemId}-${item.locationId}`}
                onClick={() => onSelectRow(item)}
                className="hover:bg-slate-800/60 cursor-pointer transition-colors group"
              >
                {/* SKU & Name */}
                <td className="py-4 px-4">
                  <div className="flex flex-col">
                    <span className="font-mono font-black text-sky-400 text-sm group-hover:underline">
                      {item.sku}
                    </span>
                    <span className="text-slate-200 font-bold truncate max-w-[200px]">{item.itemName}</span>
                  </div>
                </td>

                {/* Category */}
                <td className="py-4 px-4">
                  <span className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 text-[11px] font-extrabold text-slate-300">
                    {item.category}
                  </span>
                </td>

                {/* Location */}
                <td className="py-4 px-4 text-slate-300 text-xs font-semibold">
                  <div className="truncate max-w-[160px]" title={item.locationName}>
                    {item.locationName}
                  </div>
                </td>

                {/* Total Stock */}
                <td className="py-4 px-4 text-right font-mono font-black text-white text-base">
                  {item.totalQuantity.toLocaleString()}{' '}
                  <span className="text-xs text-slate-400 font-sans font-normal">{item.uom}</span>
                </td>

                {/* Available Stock */}
                <td className="py-4 px-4 text-right font-mono font-black text-emerald-400 text-base">
                  {item.availableQuantity.toLocaleString()}
                </td>

                {/* Quarantined Stock */}
                <td className="py-4 px-4 text-right font-mono font-bold text-amber-400 text-sm">
                  {item.quarantinedQuantity > 0 ? item.quarantinedQuantity.toLocaleString() : '-'}
                </td>

                {/* Earliest Expiry */}
                <td className="py-4 px-4 text-center font-mono text-xs text-slate-300">
                  {item.earliestExpiringDate || 'N/A'}
                </td>

                {/* Stock Health Badge */}
                <td className="py-4 px-4 text-center">
                  <StatusBadge type="health" status={item.stockHealth} size="sm" />
                </td>

                {/* Action */}
                <td className="py-4 px-4 text-center">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectRow(item);
                    }}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-sky-600 hover:text-white text-slate-400 transition-all inline-flex items-center gap-1 text-xs font-bold"
                  >
                    <span>{item.activeLotsCount} Lots</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ponytail: High-density plant-floor stock grid table component.

'use client';

import React from 'react';
import { Sparkles, ShoppingCart } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { formatIndianNumber } from '@/utils/format';

interface Suggestion {
  product_variant_id: string;
  sku: string;
  product_name: string;
  location_name: string;
  current_stock: number;
  avg_daily_consumption: number;
  days_until_stockout: number;
  suggested_reorder_qty: number;
}

export default function ReorderWidget({
  suggestions,
}: {
  suggestions: Suggestion[];
}) {
  const router = useRouter();
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-400" />
          <h3 className="font-bold text-slate-100">AI Reorder Forecasting</h3>
        </div>
        <span className="text-xs bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-1 rounded-full font-medium">
          FastAPI Microservice
        </span>
      </div>

      {suggestions.length === 0 ? (
        <p className="text-sm text-slate-400 py-4 text-center">
          Stock levels optimal. No urgent reorder recommendations at this time.
        </p>
      ) : (
        <div className="space-y-3">
          {suggestions.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between p-3.5 bg-slate-800/60 border border-slate-700/50 rounded-lg text-sm"
            >
              <div>
                <p className="font-semibold text-slate-200">{item.product_name}</p>
                <p className="text-xs text-slate-400">
                  SKU: {item.sku} | Location: {item.location_name}
                </p>
                <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                  <span>Stock: <strong className="text-amber-400">{formatIndianNumber(item.current_stock)}</strong></span>
                  <span>Daily Rate: <strong>{formatIndianNumber(item.avg_daily_consumption)}/day</strong></span>
                  <span>Stockout in: <strong className="text-red-400">{item.days_until_stockout} days</strong></span>
                </div>
              </div>

              <button
                onClick={() => router.push(`/purchase-orders?variant_id=${item.product_variant_id}&qty=${item.suggested_reorder_qty}`)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold shadow transition-colors"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                Draft PO (+{formatIndianNumber(item.suggested_reorder_qty)})
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

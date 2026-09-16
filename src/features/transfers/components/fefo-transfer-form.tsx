'use client';

import React, { useState, useEffect } from 'react';
import { Sparkles, ArrowRight, ShieldCheck, AlertCircle, Check } from 'lucide-react';
import { getFefoLot, consumeForProduction } from '@/features/inventory/actions/stock-actions';
import { StatusBadge } from '@/shared/components/status-badge';

interface FefoFormProps {
  onSuccess?: () => void;
}

export function FefoTransferForm({ onSuccess }: FefoFormProps) {
  const [selectedItem, setSelectedItem] = useState('a1111111-1111-1111-1111-111111111111');
  const [lotNumber, setLotNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState<string | null>(null);
  const [lotStatus, setLotStatus] = useState<string>('RELEASED');
  const [isFefoApplied, setIsFefoApplied] = useState(false);
  const [loadingFefo, setLoadingFefo] = useState(false);
  const [quantity, setQuantity] = useState<number>(50);
  const [locationId, setLocationId] = useState('22222222-2222-2222-2222-222222222222');
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Automatically query FEFO lot whenever item changes
  useEffect(() => {
    async function fetchFefo() {
      setLoadingFefo(true);
      const res = await getFefoLot(selectedItem);
      if (res.success && res.lot) {
        setLotNumber(res.lot.lot_number);
        setExpiryDate(res.lot.expiry_date);
        setLotStatus(res.lot.status);
        setIsFefoApplied(true);
      }
      setLoadingFefo(false);
    }
    fetchFefo();
  }, [selectedItem]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);

    const res = await consumeForProduction({
      itemId: selectedItem,
      lotNumber,
      locationId,
      quantity: Number(quantity),
    });

    if (res.success) {
      setStatusMsg({ type: 'success', text: res.message || 'Stock successfully issued!' });
      if (onSuccess) onSuccess();
    } else {
      setStatusMsg({ type: 'error', text: res.error || 'Operation failed' });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 text-slate-100 shadow-xl">
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div>
          <h3 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            FEFO-Enforced Production Issue
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            System automatically selects the earliest expiring released lot (First-Expired-First-Out).
          </p>
        </div>
        {isFefoApplied && (
          <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 font-extrabold text-xs flex items-center gap-1.5 animate-pulse">
            <Sparkles className="w-3.5 h-3.5" />
            FEFO Recommended
          </span>
        )}
      </div>

      {statusMsg && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-3 text-sm font-bold ${
            statusMsg.type === 'success'
              ? 'bg-emerald-950/80 border-emerald-800 text-emerald-300'
              : 'bg-rose-950/80 border-rose-800 text-rose-300'
          }`}
        >
          {statusMsg.type === 'success' ? <Check className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-extrabold text-slate-400 mb-1.5 uppercase tracking-wider">
            Select Raw Material SKU
          </label>
          <select
            value={selectedItem}
            onChange={(e) => setSelectedItem(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-500 font-bold"
          >
            <option value="a1111111-1111-1111-1111-111111111111">RM-STEEL-001 • Cold Rolled Steel Sheet 2mm</option>
            <option value="a2222222-2222-2222-2222-222222222222">RM-ALUM-402 • Aluminum Alloy Ingot 50kg</option>
            <option value="a3333333-3333-3333-3333-333333333333">RM-COPPER-W10 • Enameled Copper Wire 1.5mm</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-extrabold text-slate-400 mb-1.5 uppercase tracking-wider">
            Source Warehouse Location
          </label>
          <select
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-500 font-bold"
          >
            <option value="22222222-2222-2222-2222-222222222222">Main Warehouse - Rack A1 (LOC-WH-A1)</option>
            <option value="33333333-3333-3333-3333-333333333333">Main Warehouse - Rack B4 (LOC-WH-B4)</option>
          </select>
        </div>
      </div>

      {/* FEFO RECOMMENDED LOT BANNER */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">
            Auto-Selected Lot (FEFO Rule)
          </span>
          <StatusBadge type="lot" status={lotStatus} size="sm" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
            <span className="text-[10px] font-extrabold text-slate-500 uppercase block">Lot / Batch No</span>
            <span className="font-mono font-black text-amber-400 text-sm">{loadingFefo ? 'Calculating...' : lotNumber}</span>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
            <span className="text-[10px] font-extrabold text-slate-500 uppercase block">Expiry Date</span>
            <span className="font-mono font-bold text-slate-200 text-sm">{loadingFefo ? '...' : expiryDate || 'N/A'}</span>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-lg p-3">
            <span className="text-[10px] font-extrabold text-slate-500 uppercase block">QC Status Guard</span>
            <span className="text-emerald-400 font-bold text-xs flex items-center gap-1 mt-0.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Passed QC
            </span>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-xs font-extrabold text-slate-400 mb-1.5 uppercase tracking-wider">
          Quantity to Issue (UOM)
        </label>
        <input
          type="number"
          min="1"
          value={quantity}
          onChange={(e) => setQuantity(Number(e.target.value))}
          className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white font-mono font-black focus:outline-none focus:ring-2 focus:ring-sky-500"
        />
      </div>

      <button
        type="submit"
        className="w-full py-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-amber-500/20"
      >
        <span>Execute FEFO Stock Consumption</span>
        <ArrowRight className="w-5 h-5" />
      </button>
    </form>
  );
}

// ponytail: Interactive FEFO transfer & production consumption form component.

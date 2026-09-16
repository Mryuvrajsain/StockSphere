import React from 'react';
import { Metadata } from 'next';
import { ArrowLeftRight, CheckCircle2, MapPin } from 'lucide-react';
import { transferStock } from '@/features/transfers/actions/transfer-stock';

export const metadata: Metadata = {
  title: 'Stock Transfers | Plant Inventory System',
  description: 'Bin-to-Bin stock transfers and warehouse to line movements.',
};

export default function TransfersPage() {
  return (
    <main className="max-w-4xl mx-auto space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <ArrowLeftRight className="w-6 h-6 text-emerald-400" />
            Bin-to-Bin & Line Replenishment Transfers
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Execute stock movements across plant bin locations with automated validation
          </p>
        </div>
      </header>

      {/* Stock Transfer Form Card */}
      <div className="bg-slate-900 border-2 border-slate-700 rounded-2xl p-6 shadow-2xl">
        <form
          action={async (formData: FormData) => {
            'use server';
            const itemSku = formData.get('itemSku') as string;
            const lotNumber = formData.get('lotNumber') as string;
            const sourceBinId = formData.get('sourceBinId') as string;
            const targetBinId = formData.get('targetBinId') as string;
            const quantity = Number(formData.get('quantity'));

            await transferStock({
              itemSku,
              lotNumber,
              sourceBinId,
              targetBinId,
              quantity,
              transferredBy: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
            });
          }}
          className="space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider mb-2">
                Item SKU
              </label>
              <input
                type="text"
                name="itemSku"
                required
                placeholder="e.g. RM-STEEL-001"
                className="w-full min-h-[48px] px-4 rounded-xl bg-slate-800 border border-slate-600 text-white font-medium text-lg focus:outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider mb-2">
                Lot / Batch Number
              </label>
              <input
                type="text"
                name="lotNumber"
                required
                placeholder="e.g. LOT-2026-07-A"
                className="w-full min-h-[48px] px-4 rounded-xl bg-slate-800 border border-slate-600 text-white font-medium text-lg focus:outline-none focus:border-sky-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider mb-2">
                Source Location / Bin
              </label>
              <input
                type="text"
                name="sourceBinId"
                required
                placeholder="e.g. BIN-WAREHOUSE-A1"
                className="w-full min-h-[48px] px-4 rounded-xl bg-slate-800 border border-slate-600 text-white font-medium text-lg focus:outline-none focus:border-sky-400"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider mb-2">
                Target Location / Bin
              </label>
              <input
                type="text"
                name="targetBinId"
                required
                placeholder="e.g. BIN-LINE-REPLENISH-2"
                className="w-full min-h-[48px] px-4 rounded-xl bg-slate-800 border border-slate-600 text-white font-medium text-lg focus:outline-none focus:border-sky-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider mb-2">
              Transfer Quantity
            </label>
            <input
              type="number"
              name="quantity"
              required
              min={1}
              defaultValue={10}
              className="w-full min-h-[48px] px-4 rounded-xl bg-slate-800 border border-slate-600 text-white font-bold text-xl focus:outline-none focus:border-sky-400"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[56px] rounded-xl font-bold bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xl border border-emerald-400 shadow-xl transition-all flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-6 h-6" />
            Execute Stock Movement
          </button>
        </form>
      </div>
    </main>
  );
}

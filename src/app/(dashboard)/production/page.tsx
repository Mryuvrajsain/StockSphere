import React from 'react';
import { Metadata } from 'next';
import { Factory, Cpu, Layers, CheckCircle } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Production & WIP | Plant Inventory System',
  description: 'Work Order assembly production output and automated BOM deduction.',
};

export default function ProductionPage() {
  return (
    <main className="max-w-4xl mx-auto space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Factory className="w-6 h-6 text-amber-400" />
            Production Output & Bill of Materials (BOM) Issue
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Record completed finished goods and execute automated raw material consumption
          </p>
        </div>
      </header>

      {/* Production Form */}
      <div className="bg-slate-900 border-2 border-slate-700 rounded-2xl p-6 shadow-2xl space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider mb-2">
              Work Order Number
            </label>
            <input
              type="text"
              defaultValue="WO-2026-8801"
              className="w-full min-h-[48px] px-4 rounded-xl bg-slate-800 border border-slate-600 text-white font-medium text-lg focus:outline-none focus:border-sky-400"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider mb-2">
              Finished Good SKU
            </label>
            <input
              type="text"
              defaultValue="FG-MOTOR-500"
              className="w-full min-h-[48px] px-4 rounded-xl bg-slate-800 border border-slate-600 text-white font-medium text-lg focus:outline-none focus:border-sky-400"
            />
          </div>
        </div>

        {/* BOM Breakdown Preview */}
        <div className="p-4 rounded-xl bg-slate-800 border border-slate-700">
          <h3 className="text-sm font-bold text-amber-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <Layers className="w-4 h-4" />
            Active BOM Material Deductions
          </h3>
          <ul className="space-y-2 text-sm text-slate-300">
            <li className="flex justify-between border-b border-slate-700 pb-2">
              <span>RM-STEEL-001 (Steel Sheet 2mm)</span>
              <span className="font-mono text-sky-400 font-bold">2.5 KG / unit</span>
            </li>
            <li className="flex justify-between border-b border-slate-700 pb-2">
              <span>RM-COPPER-W10 (Copper Wire)</span>
              <span className="font-mono text-sky-400 font-bold">0.8 SPOOL / unit</span>
            </li>
          </ul>
        </div>

        <button
          type="button"
          className="w-full min-h-[56px] rounded-xl font-bold bg-amber-600 hover:bg-amber-500 active:bg-amber-700 text-white text-xl border border-amber-400 shadow-xl flex items-center justify-center gap-2 transition-all"
        >
          <CheckCircle className="w-6 h-6" />
          Complete Assembly & Deduct BOM Stock
        </button>
      </div>
    </main>
  );
}

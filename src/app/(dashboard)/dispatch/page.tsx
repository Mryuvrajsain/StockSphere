import React from 'react';
import { Metadata } from 'next';
import { Truck, ShieldCheck, CheckCircle2, UserCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Dispatch & Shipping | Plant Inventory System',
  description: 'Sales Order picking, Quality inspection sign-off & truck load dispatch.',
};

export default function DispatchPage() {
  return (
    <main className="max-w-4xl mx-auto space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Truck className="w-6 h-6 text-indigo-400" />
            Outbound Dispatch & Quality Sign-off
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Pick finished goods, verify quality inspector approvals, and sign off truck loadings
          </p>
        </div>
      </header>

      {/* Dispatch Form Card */}
      <div className="bg-slate-900 border-2 border-slate-700 rounded-2xl p-6 shadow-2xl space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider mb-2">
              Sales Order Number
            </label>
            <input
              type="text"
              defaultValue="SO-2026-9901"
              className="w-full min-h-[48px] px-4 rounded-xl bg-slate-800 border border-slate-600 text-white font-medium text-lg focus:outline-none focus:border-sky-400"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider mb-2">
              Customer Name
            </label>
            <input
              type="text"
              defaultValue="Global Energy Systems Inc"
              className="w-full min-h-[48px] px-4 rounded-xl bg-slate-800 border border-slate-600 text-white font-medium text-lg focus:outline-none focus:border-sky-400"
            />
          </div>
        </div>

        {/* Quality Approval Checkbox */}
        <div className="p-4 rounded-xl bg-indigo-950/60 border border-indigo-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-indigo-400 shrink-0" />
            <div>
              <p className="font-bold text-indigo-200 text-sm">Quality Inspector Sign-Off Verified</p>
              <p className="text-xs text-indigo-300">Inspector ID #881 approved batch lot #LOT-FG-881</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-md bg-emerald-950 border border-emerald-800 text-emerald-300 text-xs font-bold">
            APPROVED
          </span>
        </div>

        <button
          type="button"
          className="w-full min-h-[56px] rounded-xl font-bold bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-xl border border-indigo-400 shadow-xl flex items-center justify-center gap-2 transition-all"
        >
          <CheckCircle2 className="w-6 h-6" />
          Authorize Shipping & Close Order
        </button>
      </div>
    </main>
  );
}

import React from 'react';
import { ReceivingForm } from '@/features/receiving/components/receiving-form';
import { processReceiving } from '@/features/receiving/actions/process-receiving';

export default function ReceivingPage() {
  return (
    <main className="max-w-4xl mx-auto p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Inbound Goods Receiving</h1>
          <p className="text-slate-400 text-sm">Scan raw materials, enter lot data & register stock inward</p>
        </div>
        <a
          href="/"
          className="px-4 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-sm font-semibold"
        >
          &larr; Back to Plant Dashboard
        </a>
      </div>

      <ReceivingForm
        onSubmitReceipt={async (data) => {
          'use server';
          return await processReceiving(data);
        }}
      />
    </main>
  );
}

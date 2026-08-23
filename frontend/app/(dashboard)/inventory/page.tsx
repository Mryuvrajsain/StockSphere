'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryApi } from '@/services/inventory';
import { useStore } from '@/store/useStore';
import { Plus, Warehouse, History } from 'lucide-react';
import { formatIndianNumber, formatIndianDate } from '@/utils/format';

export default function InventoryPage() {
  const queryClient = useQueryClient();
  const activeOrgId = useStore((state) => state.activeOrgId);
  const activeStore = useStore((state) => state.activeStore);
  const [tab, setTab] = useState<'levels' | 'ledger'>('levels');
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [loadData, setLoadData] = useState({
    product_variant_id: '',
    quantity: 10,
  });

  const { data: stockItems } = useQuery({
    queryKey: ['stock-items', activeOrgId, activeStore?.id],
    queryFn: () => inventoryApi.getStockItems({ location: activeStore?.id }),
    enabled: !!activeOrgId,
  });

  const { data: ledgerEntries } = useQuery({
    queryKey: ['stock-ledger', activeOrgId, activeStore?.id],
    queryFn: () => inventoryApi.getLedger({ location: activeStore?.id }),
    enabled: !!activeOrgId && tab === 'ledger',
  });

  const { data: products } = useQuery({
    queryKey: ['products', activeOrgId],
    queryFn: () => inventoryApi.getProducts(),
    enabled: !!activeOrgId && showLoadModal,
  });

  const initialLoadMutation = useMutation({
    mutationFn: (data: any) => inventoryApi.initialLoadStock(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-items'] });
      setShowLoadModal(false);
    },
  });

  const handleLoadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore?.id) return;
    initialLoadMutation.mutate({
      product_variant_id: loadData.product_variant_id,
      location_id: activeStore.id,
      quantity: Number(loadData.quantity),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Inventory & Stock Ledger</h1>
          <p className="text-slate-400 text-sm">Real-time stock balance and immutable audit ledger</p>
        </div>
        <button
          onClick={() => setShowLoadModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg shadow transition-colors"
        >
          <Plus className="w-4 h-4" /> Initial Stock Load
        </button>
      </div>

      <div className="flex border-b border-slate-800 gap-4">
        <button
          onClick={() => setTab('levels')}
          className={`pb-3 px-2 font-medium text-sm border-b-2 transition-colors ${
            tab === 'levels' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Stock Levels
        </button>
        <button
          onClick={() => setTab('ledger')}
          className={`pb-3 px-2 font-medium text-sm border-b-2 transition-colors ${
            tab === 'ledger' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Audit Ledger History
        </button>
      </div>

      {tab === 'levels' ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-800/60 text-xs uppercase text-slate-400 font-semibold border-b border-slate-700">
              <tr>
                <th className="p-4">Product Name</th>
                <th className="p-4">SKU</th>
                <th className="p-4">Location</th>
                <th className="p-4">On Hand</th>
                <th className="p-4">Reserved</th>
                <th className="p-4">Available</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {stockItems?.results?.map((item: any) => (
                <tr key={item.id} className="hover:bg-slate-800/40">
                  <td className="p-4 font-semibold text-slate-100">{item.product_name}</td>
                  <td className="p-4 text-xs font-mono text-blue-400">{item.sku}</td>
                  <td className="p-4">{item.location_name}</td>
                  <td className="p-4 font-bold text-slate-100">{formatIndianNumber(item.quantity_on_hand)}</td>
                  <td className="p-4 text-amber-400">{formatIndianNumber(item.quantity_reserved)}</td>
                  <td className="p-4 text-emerald-400 font-bold">{formatIndianNumber(item.quantity_available)}</td>
                </tr>
              ))}
              {(!stockItems?.results || stockItems.results.length === 0) && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    No stock records found for active location. Perform initial stock load or receive a PO.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-800/60 text-xs uppercase text-slate-400 font-semibold border-b border-slate-700">
              <tr>
                <th className="p-4">Product / SKU</th>
                <th className="p-4">Delta</th>
                <th className="p-4">New Balance</th>
                <th className="p-4">Reason</th>
                <th className="p-4">Ref Order</th>
                <th className="p-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {ledgerEntries?.results?.map((entry: any) => (
                <tr key={entry.id} className="hover:bg-slate-800/40">
                  <td className="p-4 font-medium text-slate-100">
                    {entry.product_name} <span className="text-xs text-slate-500">({entry.sku})</span>
                  </td>
                  <td className="p-4">
                    <span className={`font-bold ${entry.delta > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {entry.delta > 0 ? `+${formatIndianNumber(entry.delta)}` : formatIndianNumber(entry.delta)}
                    </span>
                  </td>
                  <td className="p-4 font-semibold text-slate-200">{formatIndianNumber(entry.quantity_after)}</td>
                  <td className="p-4">
                    <span className="px-2 py-0.5 rounded text-xs bg-slate-800 border border-slate-700 text-slate-300">
                      {entry.reason}
                    </span>
                  </td>
                  <td className="p-4 text-xs font-mono text-slate-400">{entry.ref_order_id || 'N/A'}</td>
                  <td className="p-4 text-xs text-slate-400">{formatIndianDate(entry.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showLoadModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold text-slate-100 mb-4">Initial Stock Load</h2>
            <form onSubmit={handleLoadSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Select Product</label>
                <select
                  required
                  value={loadData.product_variant_id}
                  onChange={(e) => setLoadData({ ...loadData, product_variant_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                >
                  <option value="">-- Choose Product --</option>
                  {products?.results?.map((p: any) => (
                    <option key={p.variants?.[0]?.id || p.id} value={p.variants?.[0]?.id || p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Initial Quantity</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={loadData.quantity}
                  onChange={(e) => setLoadData({ ...loadData, quantity: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowLoadModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={initialLoadMutation.isPending}
                  className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg"
                >
                  {initialLoadMutation.isPending ? 'Loading Stock...' : 'Load Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

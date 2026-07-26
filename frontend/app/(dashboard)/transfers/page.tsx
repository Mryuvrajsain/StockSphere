'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryApi } from '@/services/inventory';
import { useStore } from '@/store/useStore';
import { Plus, ArrowRightLeft, CheckCircle } from 'lucide-react';

export default function TransfersPage() {
  const queryClient = useQueryClient();
  const activeOrgId = useStore((state) => state.activeOrgId);
  const stores = useStore((state) => state.stores);

  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    from_location_id: '',
    to_location_id: '',
    notes: 'Inter-store transfer',
    product_variant_id: '',
    quantity: 10,
  });

  const { data: transfers } = useQuery({
    queryKey: ['transfers', activeOrgId],
    queryFn: () => inventoryApi.getTransfers(),
    enabled: !!activeOrgId,
  });

  const { data: products } = useQuery({
    queryKey: ['products', activeOrgId],
    queryFn: () => inventoryApi.getProducts(),
    enabled: !!activeOrgId && showModal,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => inventoryApi.createTransfer(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transfers'] });
      setShowModal(false);
    },
  });

  const transitionMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => inventoryApi.transitionTransfer(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transfers'] });
      queryClient.invalidateQueries({ queryKey: ['stock-items'] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      from_location_id: formData.from_location_id,
      to_location_id: formData.to_location_id,
      notes: formData.notes,
      lines: [
        {
          product_variant_id: formData.product_variant_id,
          quantity: Number(formData.quantity),
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Stock Transfers</h1>
          <p className="text-slate-400 text-sm">Move inventory safely between stores and warehouses</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg shadow transition-colors"
        >
          <Plus className="w-4 h-4" /> New Transfer
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-800/60 text-xs uppercase text-slate-400 font-semibold border-b border-slate-700">
            <tr>
              <th className="p-4">Transfer Number</th>
              <th className="p-4">From Location</th>
              <th className="p-4">To Location</th>
              <th className="p-4">Status</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {transfers?.results?.map((t: any) => (
              <tr key={t.id} className="hover:bg-slate-800/40">
                <td className="p-4 font-mono font-bold text-blue-400">{t.transfer_number}</td>
                <td className="p-4 text-slate-200">{t.from_location_name}</td>
                <td className="p-4 text-slate-200">{t.to_location_name}</td>
                <td className="p-4">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${t.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-slate-800 text-slate-300 border border-slate-700'}`}>
                    {t.status}
                  </span>
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    {t.status === 'draft' && (
                      <button
                        onClick={() => transitionMutation.mutate({ id: t.id, status: 'in_transit' })}
                        className="px-2.5 py-1 bg-amber-600/20 text-amber-400 hover:bg-amber-600/30 rounded text-xs font-semibold"
                      >
                        Dispatch
                      </button>
                    )}
                    {t.status === 'in_transit' && (
                      <button
                        onClick={() => transitionMutation.mutate({ id: t.id, status: 'completed' })}
                        className="px-2.5 py-1 bg-emerald-600 text-white hover:bg-emerald-500 rounded text-xs font-semibold flex items-center gap-1 shadow"
                      >
                        <CheckCircle className="w-3.5 h-3.5" /> Complete Transfer
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {(!transfers?.results || transfers.results.length === 0) && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-500">
                  No stock transfers found. Create a transfer to move stock between locations.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 w-full max-w-lg shadow-2xl">
            <h2 className="text-xl font-bold text-slate-100 mb-4">Create Stock Transfer</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">From Location</label>
                  <select
                    required
                    value={formData.from_location_id}
                    onChange={(e) => setFormData({ ...formData, from_location_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                  >
                    <option value="">-- Origin --</option>
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">To Location</label>
                  <select
                    required
                    value={formData.to_location_id}
                    onChange={(e) => setFormData({ ...formData, to_location_id: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                  >
                    <option value="">-- Destination --</option>
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Product Variant</label>
                <select
                  required
                  value={formData.product_variant_id}
                  onChange={(e) => setFormData({ ...formData, product_variant_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                >
                  <option value="">-- Choose Item --</option>
                  {products?.results?.map((p: any) => (
                    <option key={p.variants?.[0]?.id || p.id} value={p.variants?.[0]?.id || p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Quantity to Transfer</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={formData.quantity}
                  onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg"
                >
                  {createMutation.isPending ? 'Creating...' : 'Create Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

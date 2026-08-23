'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { rmaApi } from '@/services/rma';
import { ordersApi } from '@/services/orders';
import { inventoryApi } from '@/services/inventory';
import { useStore } from '@/store/useStore';
import { Plus, RotateCcw, Check, RefreshCw } from 'lucide-react';
import { formatINR } from '@/utils/format';

export default function RMAPage() {
  const queryClient = useQueryClient();
  const activeOrgId = useStore((state) => state.activeOrgId);

  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    origin_order_id: '',
    product_variant_id: '',
    quantity: 1,
    reason: 'Defective item',
    notes: '',
  });

  const { data: rmas } = useQuery({
    queryKey: ['rmas', activeOrgId],
    queryFn: () => rmaApi.getRMAs(),
    enabled: !!activeOrgId,
  });

  const { data: orders } = useQuery({
    queryKey: ['orders-all', activeOrgId],
    queryFn: () => ordersApi.getOrders(),
    enabled: !!activeOrgId && showModal,
  });

  const { data: products } = useQuery({
    queryKey: ['products', activeOrgId],
    queryFn: () => inventoryApi.getProducts(),
    enabled: !!activeOrgId && showModal,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => rmaApi.createRMA(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rmas'] });
      setShowModal(false);
    },
  });

  const transitionMutation = useMutation({
    mutationFn: (data: { id: string; status: string; resolution?: string; restock_condition?: string }) =>
      rmaApi.transitionRMA(data.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rmas'] });
      queryClient.invalidateQueries({ queryKey: ['stock-items'] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      origin_order_id: formData.origin_order_id,
      notes: formData.notes,
      lines: [
        {
          product_variant_id: formData.product_variant_id,
          quantity: Number(formData.quantity),
          reason: formData.reason,
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">RMA & Returns Management</h1>
          <p className="text-slate-400 text-sm">Handle customer returns, warranty inspections, and restocking</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg shadow transition-colors"
        >
          <Plus className="w-4 h-4" /> Raise RMA Claim
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-800/60 text-xs uppercase text-slate-400 font-semibold border-b border-slate-700">
            <tr>
              <th className="p-4">RMA Number</th>
              <th className="p-4">Origin Order</th>
              <th className="p-4">Status</th>
              <th className="p-4">Resolution</th>
              <th className="p-4">Condition</th>
              <th className="p-4">Workflow Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {rmas?.results?.map((rma: any) => (
              <tr key={rma.id} className="hover:bg-slate-800/40">
                <td className="p-4 font-mono font-bold text-amber-400">{rma.rma_number}</td>
                <td className="p-4 text-blue-400 font-mono">{rma.origin_order_number}</td>
                <td className="p-4">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-200">
                    {rma.status}
                  </span>
                </td>
                <td className="p-4 text-slate-300">{rma.resolution || '—'}</td>
                <td className="p-4">
                  {rma.restock_condition ? (
                    <span className={`px-2 py-0.5 rounded text-xs ${rma.restock_condition === 'restockable' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                      {rma.restock_condition}
                    </span>
                  ) : '—'}
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    {rma.status === 'requested' && (
                      <button
                        onClick={() => transitionMutation.mutate({ id: rma.id, status: 'approved' })}
                        className="px-2.5 py-1 bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30 rounded text-xs font-semibold"
                      >
                        Approve Claim
                      </button>
                    )}
                    {rma.status === 'approved' && (
                      <button
                        onClick={() => transitionMutation.mutate({ id: rma.id, status: 'item_received' })}
                        className="px-2.5 py-1 bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 rounded text-xs font-semibold"
                      >
                        Mark Item Received
                      </button>
                    )}
                    {rma.status === 'item_received' && (
                      <button
                        onClick={() => transitionMutation.mutate({ id: rma.id, status: 'inspected' })}
                        className="px-2.5 py-1 bg-purple-600/20 text-purple-400 hover:bg-purple-600/30 rounded text-xs font-semibold"
                      >
                        Mark Inspected
                      </button>
                    )}
                    {rma.status === 'inspected' && (
                      <button
                        onClick={() =>
                          transitionMutation.mutate({
                            id: rma.id,
                            status: 'resolved',
                            resolution: 'refund',
                            restock_condition: 'restockable',
                          })
                        }
                        className="px-2.5 py-1 bg-emerald-600 text-white hover:bg-emerald-500 rounded text-xs font-semibold flex items-center gap-1 shadow"
                        title="Resolves claim and restocks inventory"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Resolve & Restock
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {(!rmas?.results || rmas.results.length === 0) && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-500">
                  No RMA return claims logged.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 w-full max-w-lg shadow-2xl">
            <h2 className="text-xl font-bold text-slate-100 mb-4">Raise RMA Claim</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Origin Order</label>
                <select
                  required
                  value={formData.origin_order_id}
                  onChange={(e) => setFormData({ ...formData, origin_order_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white font-mono text-sm"
                >
                  <option value="">-- Select Order --</option>
                  {orders?.results?.map((o: any) => (
                    <option key={o.id} value={o.id}>
                      {o.order_number} ({o.partner_name} - {formatINR(o.total_amount)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Product Returned</label>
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Reason</label>
                  <input
                    type="text"
                    required
                    value={formData.reason}
                    onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                  />
                </div>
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
                  {createMutation.isPending ? 'Filing Claim...' : 'Raise RMA Claim'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

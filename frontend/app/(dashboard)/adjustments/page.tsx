'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryApi } from '@/services/inventory';
import { useStore } from '@/store/useStore';
import { Plus, SlidersHorizontal, CheckCircle } from 'lucide-react';

export default function AdjustmentsPage() {
  const queryClient = useQueryClient();
  const activeOrgId = useStore((state) => state.activeOrgId);
  const activeStore = useStore((state) => state.activeStore);

  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    reason: 'audit_discrepancy',
    notes: 'Audit stock adjustment',
    product_variant_id: '',
    quantity_delta: 5,
  });

  const { data: adjustments } = useQuery({
    queryKey: ['adjustments', activeOrgId],
    queryFn: () => inventoryApi.getAdjustments(),
    enabled: !!activeOrgId,
  });

  const { data: products } = useQuery({
    queryKey: ['products', activeOrgId],
    queryFn: () => inventoryApi.getProducts(),
    enabled: !!activeOrgId && showModal,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => inventoryApi.createAdjustment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adjustments'] });
      setShowModal(false);
    },
  });

  const transitionMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => inventoryApi.transitionAdjustment(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adjustments'] });
      queryClient.invalidateQueries({ queryKey: ['stock-items'] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore?.id) return;
    createMutation.mutate({
      location_id: activeStore.id,
      reason: formData.reason,
      notes: formData.notes,
      lines: [
        {
          product_variant_id: formData.product_variant_id,
          quantity_delta: Number(formData.quantity_delta),
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Stock Adjustments</h1>
          <p className="text-slate-400 text-sm">Reconcile physical inventory counts and log reason codes</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg shadow transition-colors"
        >
          <Plus className="w-4 h-4" /> Log Adjustment
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-800/60 text-xs uppercase text-slate-400 font-semibold border-b border-slate-700">
            <tr>
              <th className="p-4">Adjustment Number</th>
              <th className="p-4">Location</th>
              <th className="p-4">Reason</th>
              <th className="p-4">Status</th>
              <th className="p-4">Approval Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {adjustments?.results?.map((adj: any) => (
              <tr key={adj.id} className="hover:bg-slate-800/40">
                <td className="p-4 font-mono font-bold text-blue-400">{adj.adjustment_number}</td>
                <td className="p-4 text-slate-200">{adj.location_name}</td>
                <td className="p-4">
                  <span className="px-2.5 py-0.5 rounded text-xs bg-slate-800 border border-slate-700 font-semibold">
                    {adj.reason}
                  </span>
                </td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${adj.status === 'approved' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
                    {adj.status}
                  </span>
                </td>
                <td className="p-4">
                  {adj.status === 'draft' && (
                    <button
                      onClick={() => transitionMutation.mutate({ id: adj.id, status: 'approved' })}
                      className="px-2.5 py-1 bg-emerald-600 text-white hover:bg-emerald-500 rounded text-xs font-semibold flex items-center gap-1 shadow"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Approve & Apply
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {(!adjustments?.results || adjustments.results.length === 0) && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-500">
                  No stock adjustments recorded.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold text-slate-100 mb-4">Log Stock Adjustment</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Reason Code</label>
                <select
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                >
                  <option value="audit_discrepancy">Audit Discrepancy</option>
                  <option value="damage">Damaged Stock</option>
                  <option value="spoilage">Spoilage / Expired</option>
                  <option value="found_stock">Found Stock</option>
                  <option value="other">Other</option>
                </select>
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
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Quantity Delta (+/-)</label>
                <input
                  type="number"
                  required
                  value={formData.quantity_delta}
                  onChange={(e) => setFormData({ ...formData, quantity_delta: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                  placeholder="Use negative numbers for stock loss"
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
                  {createMutation.isPending ? 'Logging...' : 'Log Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

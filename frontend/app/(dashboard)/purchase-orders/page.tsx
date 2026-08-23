'use client';

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { ordersApi } from '@/services/orders';
import { inventoryApi } from '@/services/inventory';
import { useStore } from '@/store/useStore';
import { Plus, ShoppingCart, CheckCircle, PackageCheck, XCircle } from 'lucide-react';
import { formatINR } from '@/utils/format';

export default function PurchaseOrdersPage() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const activeOrgId = useStore((state) => state.activeOrgId);
  const activeStore = useStore((state) => state.activeStore);

  const prefillVariant = searchParams.get('variant_id');
  const prefillQty = searchParams.get('qty');

  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    partner_id: '',
    notes: 'Auto-generated draft PO',
    product_variant_id: prefillVariant || '',
    quantity: prefillQty ? Number(prefillQty) : 50,
    unit_price: '25.00',
  });

  useEffect(() => {
    if (prefillVariant) {
      setShowModal(true);
    }
  }, [prefillVariant]);

  const { data: pos } = useQuery({
    queryKey: ['purchase-orders', activeOrgId, activeStore?.id],
    queryFn: () => ordersApi.getOrders({ order_type: 'purchase', location: activeStore?.id }),
    enabled: !!activeOrgId,
  });

  const { data: suppliers } = useQuery({
    queryKey: ['suppliers', activeOrgId],
    queryFn: () => inventoryApi.getPartners({ partner_type: 'supplier' }),
    enabled: !!activeOrgId && showModal,
  });

  const { data: products } = useQuery({
    queryKey: ['products', activeOrgId],
    queryFn: () => inventoryApi.getProducts(),
    enabled: !!activeOrgId && showModal,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => ordersApi.createOrder(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      setShowModal(false);
    },
  });

  const transitionMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => ordersApi.transitionOrder(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchase-orders'] });
      queryClient.invalidateQueries({ queryKey: ['stock-items'] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore?.id) return;
    createMutation.mutate({
      order_type: 'purchase',
      partner_id: formData.partner_id,
      location_id: activeStore.id,
      notes: formData.notes,
      lines: [
        {
          product_variant_id: formData.product_variant_id,
          quantity: Number(formData.quantity),
          unit_price: formData.unit_price,
        },
      ],
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'received': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case 'approved': return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
      case 'submitted': return 'bg-purple-500/10 text-purple-400 border-purple-500/30';
      case 'cancelled': return 'bg-red-500/10 text-red-400 border-red-500/30';
      default: return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Purchase Orders (PO)</h1>
          <p className="text-slate-400 text-sm">Procurement state machine and inventory receiving pipeline</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg shadow transition-colors"
        >
          <Plus className="w-4 h-4" /> Create Draft PO
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-800/60 text-xs uppercase text-slate-400 font-semibold border-b border-slate-700">
            <tr>
              <th className="p-4">PO Number</th>
              <th className="p-4">Supplier</th>
              <th className="p-4">Location</th>
              <th className="p-4">Total Value</th>
              <th className="p-4">Status</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {pos?.results?.map((po: any) => (
              <tr key={po.id} className="hover:bg-slate-800/40">
                <td className="p-4 font-mono font-bold text-blue-400">{po.order_number}</td>
                <td className="p-4 text-slate-200">{po.partner_name}</td>
                <td className="p-4">{po.location_name}</td>
                <td className="p-4 font-semibold text-slate-100">{formatINR(po.total_amount)}</td>
                <td className="p-4">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusColor(po.status)}`}>
                    {po.status}
                  </span>
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    {po.status === 'draft' && (
                      <button
                        onClick={() => transitionMutation.mutate({ id: po.id, status: 'submitted' })}
                        className="px-2.5 py-1 bg-purple-600/20 text-purple-400 hover:bg-purple-600/30 rounded text-xs font-semibold"
                      >
                        Submit
                      </button>
                    )}
                    {po.status === 'submitted' && (
                      <button
                        onClick={() => transitionMutation.mutate({ id: po.id, status: 'approved' })}
                        className="px-2.5 py-1 bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 rounded text-xs font-semibold"
                      >
                        Approve
                      </button>
                    )}
                    {po.status === 'approved' && (
                      <button
                        onClick={() => transitionMutation.mutate({ id: po.id, status: 'ordered' })}
                        className="px-2.5 py-1 bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600/30 rounded text-xs font-semibold"
                      >
                        Order Sent
                      </button>
                    )}
                    {po.status === 'ordered' && (
                      <button
                        onClick={() => transitionMutation.mutate({ id: po.id, status: 'received' })}
                        className="px-2.5 py-1 bg-emerald-600 text-white hover:bg-emerald-500 rounded text-xs font-semibold flex items-center gap-1 shadow"
                      >
                        <PackageCheck className="w-3.5 h-3.5" /> Receive Stock
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {(!pos?.results || pos.results.length === 0) && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-500">
                  No Purchase Orders found. Create a new purchase order to test the receiving flow.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 w-full max-w-lg shadow-2xl">
            <h2 className="text-xl font-bold text-slate-100 mb-4">Create Purchase Order</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Select Supplier</label>
                <select
                  required
                  value={formData.partner_id}
                  onChange={(e) => setFormData({ ...formData, partner_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                >
                  <option value="">-- Choose Supplier --</option>
                  {suppliers?.results?.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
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
                  <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Unit Cost (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.unit_price}
                    onChange={(e) => setFormData({ ...formData, unit_price: e.target.value })}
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
                  {createMutation.isPending ? 'Creating...' : 'Create Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

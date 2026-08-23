'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersApi } from '@/services/orders';
import { inventoryApi } from '@/services/inventory';
import { useStore } from '@/store/useStore';
import { Plus, ShoppingBag, Truck, CheckCircle2 } from 'lucide-react';
import { formatINR } from '@/utils/format';

export default function SalesOrdersPage() {
  const queryClient = useQueryClient();
  const activeOrgId = useStore((state) => state.activeOrgId);
  const activeStore = useStore((state) => state.activeStore);

  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    partner_id: '',
    notes: 'Customer sales order',
    product_variant_id: '',
    quantity: 2,
    unit_price: '50.00',
  });

  const { data: sos } = useQuery({
    queryKey: ['sales-orders', activeOrgId, activeStore?.id],
    queryFn: () => ordersApi.getOrders({ order_type: 'sale', location: activeStore?.id }),
    enabled: !!activeOrgId,
  });

  const { data: customers } = useQuery({
    queryKey: ['customers', activeOrgId],
    queryFn: () => inventoryApi.getPartners({ partner_type: 'customer' }),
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
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      setShowModal(false);
    },
  });

  const transitionMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => ordersApi.transitionOrder(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-orders'] });
      queryClient.invalidateQueries({ queryKey: ['stock-items'] });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStore?.id) return;
    createMutation.mutate({
      order_type: 'sale',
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
      case 'shipped': return 'bg-purple-500/10 text-purple-400 border-purple-500/30';
      case 'delivered': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case 'confirmed': return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      default: return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Sales Orders (SO)</h1>
          <p className="text-slate-400 text-sm">Stock reservation engine and order fulfillment pipeline</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg shadow transition-colors"
        >
          <Plus className="w-4 h-4" /> Create Sales Order
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-800/60 text-xs uppercase text-slate-400 font-semibold border-b border-slate-700">
            <tr>
              <th className="p-4">SO Number</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Location</th>
              <th className="p-4">Total Amount</th>
              <th className="p-4">Status</th>
              <th className="p-4">Fulfillment Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {sos?.results?.map((so: any) => (
              <tr key={so.id} className="hover:bg-slate-800/40">
                <td className="p-4 font-mono font-bold text-blue-400">{so.order_number}</td>
                <td className="p-4 text-slate-200">{so.partner_name}</td>
                <td className="p-4">{so.location_name}</td>
                <td className="p-4 font-semibold text-slate-100">{formatINR(so.total_amount)}</td>
                <td className="p-4">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusColor(so.status)}`}>
                    {so.status}
                  </span>
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    {so.status === 'draft' && (
                      <button
                        onClick={() => transitionMutation.mutate({ id: so.id, status: 'confirmed' })}
                        className="px-2.5 py-1 bg-amber-600/20 text-amber-400 hover:bg-amber-600/30 rounded text-xs font-semibold"
                        title="Reserves stock on hand"
                      >
                        Confirm & Reserve
                      </button>
                    )}
                    {so.status === 'confirmed' && (
                      <button
                        onClick={() => transitionMutation.mutate({ id: so.id, status: 'packed' })}
                        className="px-2.5 py-1 bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600/30 rounded text-xs font-semibold"
                      >
                        Mark Packed
                      </button>
                    )}
                    {so.status === 'packed' && (
                      <button
                        onClick={() => transitionMutation.mutate({ id: so.id, status: 'shipped' })}
                        className="px-2.5 py-1 bg-purple-600 text-white hover:bg-purple-500 rounded text-xs font-semibold flex items-center gap-1 shadow"
                        title="Clears reservation and updates inventory ledger"
                      >
                        <Truck className="w-3.5 h-3.5" /> Ship Order
                      </button>
                    )}
                    {so.status === 'shipped' && (
                      <button
                        onClick={() => transitionMutation.mutate({ id: so.id, status: 'delivered' })}
                        className="px-2.5 py-1 bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30 rounded text-xs font-semibold"
                      >
                        Mark Delivered
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {(!sos?.results || sos.results.length === 0) && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-slate-500">
                  No Sales Orders found. Create a sales order to test reservation & shipment.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 w-full max-w-lg shadow-2xl">
            <h2 className="text-xl font-bold text-slate-100 mb-4">Create Sales Order</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Select Customer</label>
                <select
                  required
                  value={formData.partner_id}
                  onChange={(e) => setFormData({ ...formData, partner_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                >
                  <option value="">-- Choose Customer --</option>
                  {customers?.results?.map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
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
                  <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Selling Price (₹)</label>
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
                  {createMutation.isPending ? 'Creating...' : 'Create Sales Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

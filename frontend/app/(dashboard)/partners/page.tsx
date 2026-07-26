'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryApi } from '@/services/inventory';
import { useStore } from '@/store/useStore';
import { Plus, Users, Building, Phone, Mail } from 'lucide-react';

export default function PartnersPage() {
  const queryClient = useQueryClient();
  const activeOrgId = useStore((state) => state.activeOrgId);
  const [filterType, setFilterType] = useState<string>('');
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    partner_type: 'supplier',
    email: '',
    phone: '',
    address: '',
  });

  const { data: partners } = useQuery({
    queryKey: ['partners', activeOrgId, filterType],
    queryFn: () => inventoryApi.getPartners({ partner_type: filterType || undefined }),
    enabled: !!activeOrgId,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => inventoryApi.createPartner(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partners'] });
      setShowModal(false);
      setFormData({ name: '', partner_type: 'supplier', email: '', phone: '', address: '' });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Partners Directory</h1>
          <p className="text-slate-400 text-sm">Manage suppliers for procurement and customers for sales</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg shadow transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Partner
        </button>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setFilterType('')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${!filterType ? 'bg-blue-600 text-white' : 'bg-slate-900 border border-slate-800 text-slate-400'}`}
        >
          All Partners
        </button>
        <button
          onClick={() => setFilterType('supplier')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${filterType === 'supplier' ? 'bg-blue-600 text-white' : 'bg-slate-900 border border-slate-800 text-slate-400'}`}
        >
          Suppliers
        </button>
        <button
          onClick={() => setFilterType('customer')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${filterType === 'customer' ? 'bg-blue-600 text-white' : 'bg-slate-900 border border-slate-800 text-slate-400'}`}
        >
          Customers
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-800/60 text-xs uppercase text-slate-400 font-semibold border-b border-slate-700">
            <tr>
              <th className="p-4">Partner Name</th>
              <th className="p-4">Type</th>
              <th className="p-4">Email</th>
              <th className="p-4">Phone</th>
              <th className="p-4">Address</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {partners?.results?.map((p: any) => (
              <tr key={p.id} className="hover:bg-slate-800/40">
                <td className="p-4 font-semibold text-slate-100">{p.name}</td>
                <td className="p-4">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${p.partner_type === 'supplier' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' : 'bg-blue-500/10 text-blue-400 border border-blue-500/20'}`}>
                    {p.partner_type}
                  </span>
                </td>
                <td className="p-4 text-slate-300">{p.email || '—'}</td>
                <td className="p-4 text-slate-300">{p.phone || '—'}</td>
                <td className="p-4 text-xs text-slate-400 max-w-xs truncate">{p.address || '—'}</td>
              </tr>
            ))}
            {(!partners?.results || partners.results.length === 0) && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-500">
                  No partners found. Add suppliers and customers to create purchase & sales orders.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold text-slate-100 mb-4">Add Partner</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Partner Type</label>
                <select
                  value={formData.partner_type}
                  onChange={(e) => setFormData({ ...formData, partner_type: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                >
                  <option value="supplier">Supplier</option>
                  <option value="customer">Customer</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Partner / Company Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                  placeholder="TechSupply Co."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                  placeholder="contact@supplier.com"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Phone</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                  placeholder="+1 (555) 000-1234"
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
                  {createMutation.isPending ? 'Saving...' : 'Save Partner'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

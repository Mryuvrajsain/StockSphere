'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/services/auth';
import { api } from '@/services/api';
import { useStore } from '@/store/useStore';
import { Plus, UserCheck, Mail } from 'lucide-react';

export default function UsersPage() {
  const activeOrgId = useStore((state) => state.activeOrgId);
  const [showModal, setShowModal] = useState(false);
  const [inviteData, setInviteData] = useState({
    email: '',
    role_id: '',
  });
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);

  const { data: users } = useQuery({
    queryKey: ['users', activeOrgId],
    queryFn: async () => {
      const res = await api.get('/users/');
      return res.data;
    },
    enabled: !!activeOrgId,
  });

  const { data: roles } = useQuery({
    queryKey: ['roles', activeOrgId],
    queryFn: async () => {
      const res = await api.get('/roles/');
      return res.data;
    },
    enabled: !!activeOrgId && showModal,
  });

  const inviteMutation = useMutation({
    mutationFn: (data: any) => authApi.inviteUser(data.email, data.role_id, []),
    onSuccess: (res) => {
      setGeneratedToken(res.invite_token);
    },
  });

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGeneratedToken(null);
    inviteMutation.mutate(inviteData);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Users & Roles</h1>
          <p className="text-slate-400 text-sm">Manage team members, roles, and invite new staff</p>
        </div>
        <button
          onClick={() => {
            setGeneratedToken(null);
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg shadow transition-colors"
        >
          <Mail className="w-4 h-4" /> Invite Team Member
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-800/60 text-xs uppercase text-slate-400 font-semibold border-b border-slate-700">
            <tr>
              <th className="p-4">Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {users?.results?.map((u: any) => (
              <tr key={u.id} className="hover:bg-slate-800/40">
                <td className="p-4 font-semibold text-slate-100">{u.full_name}</td>
                <td className="p-4 text-slate-300">{u.email}</td>
                <td className="p-4">
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold ${u.is_active ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                    {u.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold text-slate-100 mb-4">Invite Team Member</h2>
            <form onSubmit={handleInviteSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={inviteData.email}
                  onChange={(e) => setInviteData({ ...inviteData, email: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                  placeholder="member@organization.com"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Assigned Role</label>
                <select
                  required
                  value={inviteData.role_id}
                  onChange={(e) => setInviteData({ ...inviteData, role_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white"
                >
                  <option value="">-- Choose Role --</option>
                  {roles?.results?.map((r: any) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              {generatedToken && (
                <div className="p-3 bg-blue-950/50 border border-blue-800 rounded-lg text-xs text-blue-200">
                  <p className="font-semibold text-blue-400">Invite Generated!</p>
                  <p className="mt-1 break-all">Accept link: <code className="text-emerald-400">/accept-invite?token={generatedToken}</code></p>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={inviteMutation.isPending}
                  className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg"
                >
                  {inviteMutation.isPending ? 'Sending...' : 'Generate Invite'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

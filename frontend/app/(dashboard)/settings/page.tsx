'use client';

import React from 'react';
import { useStore } from '@/store/useStore';
import { Settings, Shield, Globe, Bell } from 'lucide-react';

export default function SettingsPage() {
  const { user, memberships } = useStore();
  const activeOrg = memberships[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-100">Organization Settings</h1>
        <p className="text-slate-400 text-sm">System preferences, currency, and multi-tenant parameters</p>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl space-y-6">
        <div>
          <h3 className="font-bold text-slate-100 mb-2">Organization Profile</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="p-3 bg-slate-800/50 rounded-lg">
              <span className="text-xs text-slate-400 block">Organization Name</span>
              <span className="font-semibold text-slate-200">{activeOrg?.organization_name || 'N/A'}</span>
            </div>
            <div className="p-3 bg-slate-800/50 rounded-lg">
              <span className="text-xs text-slate-400 block">Workspace Slug</span>
              <span className="font-semibold text-blue-400">{activeOrg?.organization_slug || 'N/A'}</span>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-4">
          <h3 className="font-bold text-slate-100 mb-2">Default Currency & Thresholds</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Base Currency</label>
              <select disabled className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-300">
                <option>INR (₹) - Indian Rupee</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Global Low Stock Threshold</label>
              <input type="number" disabled value={10} className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-slate-300" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

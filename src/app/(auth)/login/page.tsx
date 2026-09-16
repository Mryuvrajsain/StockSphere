import React from 'react';
import { Metadata } from 'next';
import { login } from '@/features/auth/actions/auth-actions';
import { Lock, User, LogIn, ShieldCheck, KeyRound } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Operator Login | Plant Inventory System',
  description: 'Authenticate plant operators and warehouse staff.',
};

export default function LoginPage() {
  return (
    <main className="min-h-screen w-full bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border-2 border-slate-700 rounded-2xl p-8 shadow-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-sky-600 border border-sky-400 flex items-center justify-center mx-auto mb-4 shadow-lg">
            <ShieldCheck className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">
            Plant Central Login
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Manufacturing Inventory & Line Operations Access
          </p>
        </div>

        {/* Demo Credentials Helper Box */}
        <div className="p-4 rounded-xl bg-slate-800 border border-slate-700 mb-6 text-xs text-slate-300 space-y-1">
          <div className="flex items-center gap-1.5 text-sky-400 font-bold mb-1">
            <KeyRound className="w-4 h-4" />
            <span>Demo Access Credentials:</span>
          </div>
          <p>
            <strong className="text-white">Email:</strong> operator@plant.com
          </p>
          <p>
            <strong className="text-white">Password:</strong> operator123
          </p>
        </div>

        {/* Login Form */}
        <form action={login} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider mb-2">
              Operator Email / ID
            </label>
            <div className="relative">
              <User className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                name="email"
                required
                defaultValue="operator@plant.com"
                placeholder="operator@plant.com"
                className="w-full min-h-[50px] pl-11 pr-4 rounded-xl bg-slate-800 border border-slate-600 text-white font-medium text-lg focus:outline-none focus:border-sky-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-300 uppercase tracking-wider mb-2">
              Access Password / PIN
            </label>
            <div className="relative">
              <Lock className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                name="password"
                required
                defaultValue="operator123"
                placeholder="••••••••"
                className="w-full min-h-[50px] pl-11 pr-4 rounded-xl bg-slate-800 border border-slate-600 text-white font-medium text-lg focus:outline-none focus:border-sky-400"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[56px] rounded-xl font-extrabold bg-sky-600 hover:bg-sky-500 active:bg-sky-700 text-white text-xl border border-sky-400 shadow-xl flex items-center justify-center gap-3 transition-all"
          >
            <LogIn className="w-6 h-6" />
            Authenticate & Launch
          </button>
        </form>

        <div className="mt-8 text-center text-xs text-slate-500 font-medium">
          Protected System • Authorized Plant Personnel Only
        </div>
      </div>
    </main>
  );
}

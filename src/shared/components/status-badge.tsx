import React from 'react';
import { ShieldCheck, AlertTriangle, XCircle, AlertCircle, CheckCircle2 } from 'lucide-react';

export type LotStatus = 'QUARANTINE' | 'RELEASED' | 'REJECTED';
export type StockHealth = 'CRITICAL' | 'LOW_STOCK' | 'OPTIMAL' | 'OK';

interface StatusBadgeProps {
  type: 'lot' | 'health';
  status: LotStatus | StockHealth | string;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

export function StatusBadge({ type, status, size = 'md', showIcon = true }: StatusBadgeProps) {
  const normStatus = (status || '').toUpperCase();

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs font-semibold gap-1',
    md: 'px-2.5 py-1 text-xs font-extrabold gap-1.5',
    lg: 'px-3 py-1.5 text-sm font-black gap-2',
  }[size];

  if (type === 'lot') {
    switch (normStatus) {
      case 'RELEASED':
        return (
          <span
            className={`inline-flex items-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 ${sizeClasses}`}
          >
            {showIcon && <ShieldCheck className="w-3.5 h-3.5 shrink-0" />}
            RELEASED
          </span>
        );
      case 'QUARANTINE':
        return (
          <span
            className={`inline-flex items-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 ${sizeClasses}`}
          >
            {showIcon && <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
            QUARANTINE
          </span>
        );
      case 'REJECTED':
        return (
          <span
            className={`inline-flex items-center rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30 ${sizeClasses}`}
          >
            {showIcon && <XCircle className="w-3.5 h-3.5 shrink-0" />}
            REJECTED
          </span>
        );
      default:
        return (
          <span
            className={`inline-flex items-center rounded-lg bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/30 ${sizeClasses}`}
          >
            {normStatus}
          </span>
        );
    }
  }

  // Stock Health
  switch (normStatus) {
    case 'CRITICAL':
      return (
        <span
          className={`inline-flex items-center rounded-lg bg-rose-600/15 text-rose-700 dark:text-rose-300 border border-rose-500/40 animate-pulse ${sizeClasses}`}
        >
          {showIcon && <XCircle className="w-3.5 h-3.5 shrink-0 text-rose-500" />}
          CRITICAL
        </span>
      );
    case 'LOW_STOCK':
      return (
        <span
          className={`inline-flex items-center rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/40 ${sizeClasses}`}
        >
          {showIcon && <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-500" />}
          LOW STOCK
        </span>
      );
    case 'OPTIMAL':
    case 'OK':
    default:
      return (
        <span
          className={`inline-flex items-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 ${sizeClasses}`}
        >
          {showIcon && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" />}
          OPTIMAL
        </span>
      );
  }
}

// ponytail: Reusable production status badge for Lot QC and Stock Health.

'use client';

import React from 'react';
import { Package, AlertTriangle, ArrowDownLeft, ArrowUpRight } from 'lucide-react';

export interface KPIMetrics {
  totalActiveSkus: number;
  lowStockAlerts: number;
  inboundToday: number;
  outboundToday: number;
}

interface KPICardsProps {
  metrics?: KPIMetrics;
}

const defaultMetrics: KPIMetrics = {
  totalActiveSkus: 1420,
  lowStockAlerts: 7,
  inboundToday: 38,
  outboundToday: 24,
};

export function KPICards({ metrics = defaultMetrics }: KPICardsProps) {
  const cards = [
    {
      title: 'Total Active SKUs',
      value: metrics.totalActiveSkus.toLocaleString(),
      badge: '+5 new items',
      badgeColor:
        'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
      icon: Package,
      iconColor: 'text-sky-600 dark:text-sky-400',
    },
    {
      title: 'Low Stock Alerts',
      value: metrics.lowStockAlerts,
      badge:
        metrics.lowStockAlerts > 0
          ? `${metrics.lowStockAlerts} Urgent Reorders`
          : 'Optimal',
      badgeColor:
        metrics.lowStockAlerts > 0
          ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800'
          : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
      icon: AlertTriangle,
      iconColor:
        metrics.lowStockAlerts > 0
          ? 'text-rose-600 dark:text-rose-400 animate-pulse'
          : 'text-emerald-600 dark:text-emerald-400',
    },
    {
      title: 'Inbound Today',
      value: metrics.inboundToday,
      badge: '+14% vs avg',
      badgeColor:
        'bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border-sky-300 dark:border-sky-800',
      icon: ArrowDownLeft,
      iconColor: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      title: 'Outbound Dispatches',
      value: metrics.outboundToday,
      badge: '98.5% On-Time',
      badgeColor:
        'bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800',
      icon: ArrowUpRight,
      iconColor: 'text-indigo-600 dark:text-indigo-400',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="p-5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 shadow-lg dark:shadow-xl flex flex-col justify-between transition-colors"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {card.title}
              </span>
              <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <Icon className={`w-5 h-5 ${card.iconColor}`} />
              </div>
            </div>

            <div className="flex items-baseline justify-between mt-2">
              <span className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {card.value}
              </span>
              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-md border ${card.badgeColor}`}
              >
                {card.badge}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

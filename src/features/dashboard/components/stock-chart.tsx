'use client';

import React from 'react';
import { TrendingUp, ArrowDownLeft, ArrowUpRight } from 'lucide-react';

export interface MovementDataPoint {
  time: string;
  inbound: number;
  outbound: number;
}

const defaultData: MovementDataPoint[] = [
  { time: '06:00', inbound: 120, outbound: 45 },
  { time: '08:00', inbound: 340, outbound: 180 },
  { time: '10:00', inbound: 510, outbound: 420 },
  { time: '12:00', inbound: 400, outbound: 610 },
  { time: '14:00', inbound: 680, outbound: 550 },
  { time: '16:00', inbound: 850, outbound: 720 },
  { time: '18:00', inbound: 920, outbound: 890 },
];

export function StockChart({ data = defaultData }: { data?: MovementDataPoint[] }) {
  const maxVal = Math.max(...data.flatMap((d) => [d.inbound, d.outbound])) * 1.15;

  return (
    <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 shadow-lg dark:shadow-xl transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            Stock Movement Analytics (Today)
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
            Real-time Inbound Receipts vs. Outbound Line Issues & Dispatches
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs font-bold">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/60 px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800">
            <ArrowDownLeft className="w-4 h-4" />
            <span>Inbound Receipts</span>
          </div>
          <div className="flex items-center gap-2 text-sky-800 dark:text-sky-400 bg-sky-100 dark:bg-sky-950/60 px-3 py-1.5 rounded-lg border border-sky-300 dark:border-sky-800">
            <ArrowUpRight className="w-4 h-4" />
            <span>Outbound Issues</span>
          </div>
        </div>
      </div>

      {/* High-Contrast Vector Chart */}
      <div className="relative h-64 w-full">
        <svg className="w-full h-full overflow-visible" viewBox="0 0 700 240" preserveAspectRatio="none">
          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => (
            <line
              key={i}
              x1="0"
              y1={240 * ratio}
              x2="700"
              y2={240 * ratio}
              stroke="currentColor"
              className="text-slate-200 dark:text-slate-800"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
          ))}

          {/* Inbound Line (Emerald) */}
          <polyline
            fill="none"
            stroke="#10b981"
            strokeWidth="3.5"
            points={data
              .map((d, i) => `${(i / (data.length - 1)) * 700},${240 - (d.inbound / maxVal) * 240}`)
              .join(' ')}
          />

          {/* Outbound Line (Sky) */}
          <polyline
            fill="none"
            stroke="#0284c7"
            strokeWidth="3.5"
            points={data
              .map((d, i) => `${(i / (data.length - 1)) * 700},${240 - (d.outbound / maxVal) * 240}`)
              .join(' ')}
          />

          {/* Data Points */}
          {data.map((d, i) => {
            const x = (i / (data.length - 1)) * 700;
            const yIn = 240 - (d.inbound / maxVal) * 240;
            const yOut = 240 - (d.outbound / maxVal) * 240;
            return (
              <g key={i}>
                <circle cx={x} cy={yIn} r="5" fill="#10b981" className="hover:scale-150 transition-transform" />
                <circle cx={x} cy={yOut} r="5" fill="#0284c7" className="hover:scale-150 transition-transform" />
              </g>
            );
          })}
        </svg>

        {/* X-Axis Labels */}
        <div className="flex justify-between mt-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
          {data.map((d) => (
            <span key={d.time}>{d.time}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

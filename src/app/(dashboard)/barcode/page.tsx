'use client';

import React, { useState } from 'react';
import { Barcode, Camera, Sparkles, CheckCircle2 } from 'lucide-react';
import { CameraScanner } from '@/shared/components/camera-scanner';
import { useHardwareScanner } from '@/shared/hooks/use-hardware-scanner';

export default function BarcodePage() {
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [lastScannedCode, setLastScannedCode] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('SKU-STEEL-9901');

  // Hardware Laser Scanner Hook
  useHardwareScanner({
    onScan: (barcode) => {
      setLastScannedCode(barcode);
    },
    enabled: !isCameraOpen,
  });

  return (
    <main className="max-w-4xl mx-auto space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Barcode className="w-6 h-6 text-rose-400" />
            Barcode Engine & Hardware Scanner Test Suite
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Test USB/Bluetooth laser barcode guns and camera scanner overlays
          </p>
        </div>
      </header>

      {/* Scanner Test Suite Card */}
      <div className="bg-slate-900 border-2 border-slate-700 rounded-2xl p-6 shadow-2xl space-y-6">
        {/* Scanned Code Display Banner */}
        <div className="p-6 rounded-xl bg-slate-800 border-2 border-slate-700 text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
            Last Detected Scan Code
          </span>
          <div className="text-3xl font-mono font-extrabold text-rose-400 tracking-wider">
            {lastScannedCode || 'Point Scanner or Trigger Camera...'}
          </div>
        </div>

        {/* Camera Trigger */}
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => setIsCameraOpen(true)}
            className="flex-1 min-h-[52px] rounded-xl font-bold bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white flex items-center justify-center gap-3 text-lg border border-rose-400 shadow-md transition-all"
          >
            <Camera className="w-6 h-6" />
            Launch Camera Scanner Overlay
          </button>
        </div>

        {/* Barcode Generator Preview */}
        <div className="p-6 rounded-xl bg-slate-800/80 border border-slate-700 space-y-4">
          <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sky-400" />
            Mock Barcode Label Preview
          </h3>
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            className="w-full min-h-[44px] px-4 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-base focus:outline-none focus:border-sky-400"
          />

          <div className="p-6 bg-white rounded-xl text-black flex flex-col items-center justify-center shadow-inner">
            <div className="font-mono text-3xl font-black tracking-widest border-y-4 border-black py-2 px-8">
              ||| | |||| || | || |||| | |
            </div>
            <div className="font-mono font-bold text-sm tracking-wider mt-2">
              {manualCode}
            </div>
          </div>
        </div>
      </div>

      {/* Camera Scanner Modal Component */}
      <CameraScanner
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onScan={(code) => {
          setLastScannedCode(code);
          setIsCameraOpen(false);
        }}
      />
    </main>
  );
}

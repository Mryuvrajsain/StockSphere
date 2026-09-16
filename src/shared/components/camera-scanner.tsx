'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, X, AlertCircle } from 'lucide-react';

interface CameraScannerProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (barcode: string) => void;
}

export function CameraScanner({ isOpen, onClose, onScan }: CameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }

    startCamera();

    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const startCamera = async () => {
    setError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera media devices API is not supported on this browser/device.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setIsScanning(true);
      }
    } catch (err) {
      console.error('Camera initialization error:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to access camera feed. Please check device permissions.'
      );
      setIsScanning(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsScanning(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="relative w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Camera className="w-6 h-6 text-sky-400" />
            <h2 className="text-xl font-bold text-white">Camera Scanner</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-3 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 min-h-[48px] min-w-[48px] flex items-center justify-center border border-slate-700"
            aria-label="Close scanner modal"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {error ? (
          <div className="p-4 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-200 flex items-center gap-3 mb-4">
            <AlertCircle className="w-6 h-6 shrink-0 text-rose-400" />
            <p className="text-sm font-medium">{error}</p>
          </div>
        ) : (
          <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black border border-slate-800 flex items-center justify-center">
            <video
              ref={videoRef}
              className="w-full h-full object-cover"
              playsInline
              muted
            />
            <div className="absolute inset-0 border-2 border-sky-500/50 rounded-xl pointer-events-none">
              <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-rose-500/80 animate-pulse" />
            </div>
          </div>
        )}

        <div className="mt-4 flex gap-3">
          <button
            type="button"
            onClick={isScanning ? stopCamera : startCamera}
            className="flex-1 min-h-[48px] rounded-xl font-bold bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center gap-2 border border-slate-700"
          >
            {isScanning ? (
              <CameraOff className="w-5 h-5 text-amber-400" />
            ) : (
              <Camera className="w-5 h-5 text-sky-400" />
            )}
            {isScanning ? 'Pause Camera' : 'Start Camera'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-6 rounded-xl font-bold bg-slate-700 hover:bg-slate-600 text-white border border-slate-600"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

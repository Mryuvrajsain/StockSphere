'use client';

import { useEffect, useRef, useCallback } from 'react';

interface UseBarcodeScannerOptions {
  onScan: (barcode: string) => void;
  /** Maximum time gap (in ms) between keystrokes to consider input from a hardware HID scanner */
  latencyThresholdMs?: number;
  /** Minimum string length to register as a valid barcode */
  minLength?: number;
  /** Disable listener when active modal or manual input has focus */
  preventDefaultInputs?: boolean;
  enabled?: boolean;
}

/**
 * Universal Barcode Scanner Hook
 * Handles high-speed hardware HID Bluetooth/USB scanners on the shop floor.
 */
export function useBarcodeScanner({
  onScan,
  latencyThresholdMs = 40,
  minLength = 3,
  preventDefaultInputs = true,
  enabled = true,
}: UseBarcodeScannerOptions) {
  const bufferRef = useRef<string[]>([]);
  const lastKeyTimeRef = useRef<number>(0);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;

      const target = event.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      // If user is actively typing in a standard input field, ignore global scanner capture unless configured
      if (isInput && preventDefaultInputs) {
        return;
      }

      const currentTime = performance.now();
      const timeDiff = currentTime - lastKeyTimeRef.current;
      lastKeyTimeRef.current = currentTime;

      // Reset buffer if delay between keystrokes exceeds latency threshold (human typing vs hardware scan)
      if (timeDiff > latencyThresholdMs && bufferRef.current.length > 0) {
        bufferRef.current = [];
      }

      if (event.key === 'Enter') {
        const barcode = bufferRef.current.join('').trim();
        if (barcode.length >= minLength) {
          event.preventDefault();
          onScan(barcode);
        }
        bufferRef.current = [];
        return;
      }

      // Collect printable ASCII characters
      if (event.key.length === 1) {
        bufferRef.current.push(event.key);
      }
    },
    [enabled, latencyThresholdMs, minLength, onScan, preventDefaultInputs]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  const clearBuffer = useCallback(() => {
    bufferRef.current = [];
  }, []);

  return { clearBuffer };
}

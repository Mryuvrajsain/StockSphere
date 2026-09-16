'use client';

import { useEffect, useRef, useCallback } from 'react';

interface UseHardwareScannerOptions {
  onScan: (scannedBarcode: string) => void;
  maxIntervalMs?: number;
  minLength?: number;
  preventInputTyping?: boolean;
  enabled?: boolean;
}

export function useHardwareScanner({
  onScan,
  maxIntervalMs = 30,
  minLength = 3,
  preventInputTyping = false,
  enabled = true,
}: UseHardwareScannerOptions) {
  const bufferRef = useRef<string>('');
  const lastKeyTimeRef = useRef<number>(0);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;
      const target = event.target as HTMLElement;

      // Ignore input fields if user is typing manually, unless preventInputTyping is false
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (isInput && !preventInputTyping) {
        return;
      }

      const currentTime = performance.now();
      const timeDiff = currentTime - lastKeyTimeRef.current;
      lastKeyTimeRef.current = currentTime;

      // If time between keypresses is too long, reset buffer (human typing is usually > 50ms per key)
      if (timeDiff > maxIntervalMs) {
        bufferRef.current = '';
      }

      if (event.key === 'Enter') {
        if (bufferRef.current.length >= minLength) {
          const scannedCode = bufferRef.current.trim();
          bufferRef.current = '';
          onScan(scannedCode);
          if (isInput) event.preventDefault();
        }
        bufferRef.current = '';
        return;
      }

      // Buffer printable characters only
      if (event.key.length === 1) {
        bufferRef.current += event.key;
      }
    },
    [onScan, maxIntervalMs, minLength, preventInputTyping]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);

  return {
    clearBuffer: () => {
      bufferRef.current = '';
    },
  };
}

// ponytail: Global HID barcode gun keystroke buffer listener (<30ms key interval detection).

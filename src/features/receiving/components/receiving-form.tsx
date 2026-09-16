'use client';

import React, { useState, useCallback } from 'react';
import { Camera, Barcode, Plus, Minus, CheckCircle, AlertTriangle, User, MapPin } from 'lucide-react';
import { useHardwareScanner } from '@/shared/hooks/use-hardware-scanner';
import { CameraScanner } from '@/shared/components/camera-scanner';
import { InboundShipmentSchemaType, inboundShipmentSchema } from '@/shared/schemas/inventory-validation';

interface ReceivingFormProps {
  operatorName?: string;
  locationName?: string;
  locationId?: string;
  onSubmitReceipt?: (data: InboundShipmentSchemaType) => Promise<{ success: boolean; error?: string }>;
}

export function ReceivingForm({
  operatorName = 'Operator #402',
  locationName = 'Receiving Dock 1',
  locationId = 'LOC-REC-BAY1',
  onSubmitReceipt,
}: ReceivingFormProps) {
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [itemSku, setItemSku] = useState('');
  const [lotNumber, setLotNumber] = useState('');
  const [poNumber, setPoNumber] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [quantity, setQuantity] = useState<number>(1);
  const [uom, setUom] = useState<'KG' | 'LITER' | 'PCS' | 'PALLET' | 'BOX' | 'METER'>('PCS');

  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleBarcodeScan = useCallback((barcode: string) => {
    setStatusMessage({ type: 'success', text: `Scanned Barcode: ${barcode}` });

    if (barcode.startsWith('SKU-') || barcode.length > 5) {
      setItemSku(barcode);
    } else {
      setLotNumber(barcode);
    }
  }, []);

  useHardwareScanner({
    onScan: handleBarcodeScan,
    enabled: !isCameraOpen,
  });

  const adjustQuantity = (delta: number) => {
    setQuantity((prev) => Math.max(1, prev + delta));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    const payload: InboundShipmentSchemaType = {
      supplierName,
      poNumber,
      lotNumber,
      itemSku,
      quantityReceived: quantity,
      uom,
      receivingLocationId: locationId,
    };

    const validation = inboundShipmentSchema.safeParse(payload);
    if (!validation.success) {
      setStatusMessage({
        type: 'error',
        text: validation.error.issues[0]?.message || 'Please fix invalid form inputs.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      if (onSubmitReceipt) {
        const result = await onSubmitReceipt(validation.data);
        if (!result.success) {
          setStatusMessage({ type: 'error', text: result.error || 'Failed to submit receipt.' });
          setIsSubmitting(false);
          return;
        }
      }

      setStatusMessage({ type: 'success', text: `Successfully registered receipt for SKU ${itemSku}` });
      setItemSku('');
      setLotNumber('');
      setQuantity(1);
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unexpected submission error.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-xl text-slate-900 dark:text-slate-100 transition-colors">
      {/* Header Info Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 mb-6">
        <div className="flex items-center gap-2 text-sky-700 dark:text-sky-400 font-semibold">
          <MapPin className="w-5 h-5 shrink-0" />
          <span>{locationName}</span>
        </div>
        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-medium text-sm">
          <User className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{operatorName}</span>
        </div>
      </div>

      {/* Status Notifications */}
      {statusMessage && (
        <div
          className={`p-4 rounded-xl mb-6 font-semibold flex items-center gap-3 border ${
            statusMessage.type === 'success'
              ? 'bg-emerald-100 dark:bg-emerald-950/90 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
              : 'bg-rose-100 dark:bg-rose-950/90 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle className="w-6 h-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertTriangle className="w-6 h-6 shrink-0 text-rose-600 dark:text-rose-400" />
          )}
          <p>{statusMessage.text}</p>
        </div>
      )}

      {/* Barcode Scanner Action Trigger */}
      <div className="mb-6 flex gap-3">
        <button
          type="button"
          onClick={() => setIsCameraOpen(true)}
          className="flex-1 min-h-[52px] rounded-xl font-bold bg-sky-600 hover:bg-sky-500 active:bg-sky-700 text-white flex items-center justify-center gap-3 text-lg border border-sky-400 shadow-md transition-all"
        >
          <Camera className="w-6 h-6" />
          Scan Barcode via Camera
        </button>
        <div className="hidden sm:flex items-center gap-2 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider">
          <Barcode className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          Laser Gun Active
        </div>
      </div>

      {/* Inbound Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
              Supplier PO #
            </label>
            <input
              type="text"
              value={poNumber}
              onChange={(e) => setPoNumber(e.target.value)}
              placeholder="e.g. PO-88021"
              className="w-full min-h-[48px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white font-medium text-lg focus:outline-none focus:border-sky-400"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
              Supplier Name
            </label>
            <input
              type="text"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              placeholder="e.g. Apex Industrial"
              className="w-full min-h-[48px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white font-medium text-lg focus:outline-none focus:border-sky-400"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
              Item SKU
            </label>
            <input
              type="text"
              value={itemSku}
              onChange={(e) => setItemSku(e.target.value)}
              placeholder="e.g. RM-STEEL-001"
              className="w-full min-h-[48px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white font-medium text-lg focus:outline-none focus:border-sky-400"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
              Lot / Batch Number
            </label>
            <input
              type="text"
              value={lotNumber}
              onChange={(e) => setLotNumber(e.target.value)}
              placeholder="e.g. LOT-2026-07-X"
              className="w-full min-h-[48px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white font-medium text-lg focus:outline-none focus:border-sky-400"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
            Quantity Received
          </label>
          <div className="flex items-center gap-3 mb-3">
            <button
              type="button"
              onClick={() => adjustQuantity(-1)}
              className="min-h-[48px] min-w-[48px] rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 flex items-center justify-center font-bold text-xl active:bg-slate-400 dark:active:bg-slate-900"
            >
              <Minus className="w-6 h-6" />
            </button>
            <input
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value) || 1)}
              min={1}
              className="flex-1 min-h-[48px] text-center font-bold text-2xl rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white focus:outline-none focus:border-sky-400"
            />
            <button
              type="button"
              onClick={() => adjustQuantity(1)}
              className="min-h-[48px] min-w-[48px] rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 flex items-center justify-center font-bold text-xl active:bg-slate-400 dark:active:bg-slate-900"
            >
              <Plus className="w-6 h-6" />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[+5, +10, +50, +100].map((inc) => (
              <button
                key={inc}
                type="button"
                onClick={() => adjustQuantity(inc)}
                className="min-h-[48px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 font-bold text-sky-700 dark:text-sky-400 active:bg-sky-100 dark:active:bg-sky-950 text-base"
              >
                +{inc}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
            Unit of Measure (UOM)
          </label>
          <select
            value={uom}
            onChange={(e) => setUom(e.target.value as any)}
            className="w-full min-h-[48px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white font-medium text-lg focus:outline-none focus:border-sky-400"
          >
            <option value="PCS">PCS (Pieces)</option>
            <option value="KG">KG (Kilograms)</option>
            <option value="LITER">LITER (Liters)</option>
            <option value="PALLET">PALLET (Pallets)</option>
            <option value="BOX">BOX (Boxes)</option>
            <option value="METER">METER (Meters)</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full min-h-[56px] rounded-xl font-bold bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xl border border-emerald-400 shadow-xl transition-all disabled:opacity-50 mt-4"
        >
          {isSubmitting ? 'Processing Receipt...' : 'Confirm & Register Receipt'}
        </button>
      </form>

      <CameraScanner
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onScan={(scannedCode) => {
          handleBarcodeScan(scannedCode);
          setIsCameraOpen(false);
        }}
      />
    </div>
  );
}

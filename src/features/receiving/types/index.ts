/**
 * Core Domain Types for Receiving & Goods Inward
 */

export type POStatus = 'OPEN' | 'PARTIALLY_RECEIVED' | 'COMPLETED' | 'CANCELLED';

export interface POLineItem {
  id: string;
  poId: string;
  itemSku: string;
  itemName: string;
  orderedQty: number;
  receivedQty: number;
  unitOfMeasure: 'KG' | 'LITER' | 'PCS' | 'PALLET';
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  status: POStatus;
  lineItems: POLineItem[];
  createdAt: string;
}

export interface LotBatchEntry {
  lotNumber: string;
  itemSku: string;
  quantity: number;
  manufactureDate?: string;
  expiryDate?: string;
  supplierLotNumber?: string;
  destinationBinId: string;
}

export interface GoodsReceiptPayload {
  poId: string;
  lineItemId: string;
  lot: LotBatchEntry;
  receivedByUserId: string;
  notes?: string;
}

export interface GoodsReceiptResult {
  receiptId: string;
  lotNumber: string;
  printedLabelUrl?: string;
  timestamp: string;
}

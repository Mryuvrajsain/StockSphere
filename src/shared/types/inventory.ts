/**
 * Manufacturing Inventory Management Core Types
 * Clean Architecture Domain Primitives
 */

export type UOM = 'KG' | 'LITER' | 'PCS' | 'PALLET' | 'BOX' | 'METER';

// 1. RECEIVING MODULE
export interface InboundShipment {
  id?: string;
  supplierName: string;
  poNumber: string;
  lotNumber: string;
  itemSku: string;
  quantityReceived: number;
  uom: UOM;
  expiryDate?: string | null;
  receivingLocationId: string;
  receivedAt?: string;
  receivedByUserId?: string;
}

// 2. TRANSFERS MODULE
export interface StockTransfer {
  id?: string;
  sourceLocationId: string;
  destinationLocationId: string;
  itemSku: string;
  lotNumber: string;
  quantity: number;
  operatorId: string;
  transferredAt?: string;
}

// 3. PRODUCTION / WIP MODULE
export interface ConsumedRawMaterialLot {
  lotNumber: string;
  rawMaterialSku: string;
  quantityConsumed: number;
  sourceBinId: string;
}

export interface BOMConsumption {
  workOrderId: string;
  consumedLots: ConsumedRawMaterialLot[];
}

export interface ProductionOutput {
  id?: string;
  workOrderId: string;
  finishedGoodSku: string;
  targetQuantity: number;
  outputLotNumber: string;
  consumedMaterials: BOMConsumption;
  producedAt?: string;
  producedByUserId?: string;
}

// 4. DISPATCH MODULE
export interface DispatchOrder {
  id?: string;
  customerName: string;
  salesOrderNumber: string;
  itemSku: string;
  lotNumber: string;
  shippedQuantity: number;
  carrierName: string;
  qualityInspectorApproval: boolean;
  dispatchedAt?: string;
  dispatchedByUserId?: string;
}

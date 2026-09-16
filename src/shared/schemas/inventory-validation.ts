import { z } from 'zod';

export const uomSchema = z.enum(['KG', 'LITER', 'PCS', 'PALLET', 'BOX', 'METER']);

// 1. RECEIVING MODULE SCHEMA
export const inboundShipmentSchema = z.object({
  supplierName: z.string().trim().min(1, 'Supplier name is required'),
  poNumber: z.string().trim().min(1, 'PO number cannot be empty'),
  lotNumber: z.string().trim().min(1, 'Lot/Batch number cannot be empty'),
  itemSku: z.string().trim().min(1, 'Item SKU is required'),
  quantityReceived: z
    .number({ invalid_type_error: 'Quantity must be a number' })
    .positive('Quantity received must be greater than 0'),
  uom: uomSchema,
  expiryDate: z.string().optional().nullable(),
  receivingLocationId: z.string().trim().min(1, 'Receiving location ID is required'),
});

export type InboundShipmentSchemaType = z.infer<typeof inboundShipmentSchema>;

// 2. TRANSFERS MODULE SCHEMA
export const stockTransferSchema = z
  .object({
    sourceLocationId: z.string().trim().min(1, 'Source location is required'),
    destinationLocationId: z.string().trim().min(1, 'Destination location is required'),
    itemSku: z.string().trim().min(1, 'Item SKU is required'),
    lotNumber: z.string().trim().min(1, 'Lot number is required'),
    quantity: z
      .number({ invalid_type_error: 'Quantity must be a number' })
      .positive('Quantity must be greater than 0'),
    operatorId: z.string().trim().min(1, 'Operator ID is required'),
  })
  .refine((data) => data.sourceLocationId !== data.destinationLocationId, {
    message: 'Source location cannot match destination location',
    path: ['destinationLocationId'],
  });

export type StockTransferSchemaType = z.infer<typeof stockTransferSchema>;

// 3. PRODUCTION / WIP MODULE SCHEMAS
export const consumedRawMaterialLotSchema = z.object({
  lotNumber: z.string().trim().min(1, 'Raw material lot number is required'),
  rawMaterialSku: z.string().trim().min(1, 'Raw material SKU is required'),
  quantityConsumed: z
    .number()
    .positive('Consumed quantity must be greater than 0'),
  sourceBinId: z.string().trim().min(1, 'Source bin ID is required'),
});

export const bomConsumptionSchema = z.object({
  workOrderId: z.string().trim().min(1, 'Work order ID is required'),
  consumedLots: z
    .array(consumedRawMaterialLotSchema)
    .min(1, 'At least one consumed raw material lot is required'),
});

export const productionOutputSchema = z.object({
  workOrderId: z.string().trim().min(1, 'Work order ID is required'),
  finishedGoodSku: z.string().trim().min(1, 'Finished good SKU is required'),
  targetQuantity: z
    .number()
    .positive('Target quantity must be greater than 0'),
  outputLotNumber: z.string().trim().min(1, 'Output lot number is required'),
  consumedMaterials: bomConsumptionSchema,
});

export type ProductionOutputSchemaType = z.infer<typeof productionOutputSchema>;

// 4. DISPATCH MODULE SCHEMA
export const dispatchOrderSchema = z.object({
  customerName: z.string().trim().min(1, 'Customer name is required'),
  salesOrderNumber: z.string().trim().min(1, 'Sales order number is required'),
  itemSku: z.string().trim().min(1, 'Item SKU is required'),
  lotNumber: z.string().trim().min(1, 'Lot number is required'),
  shippedQuantity: z
    .number()
    .positive('Shipped quantity must be greater than 0'),
  carrierName: z.string().trim().min(1, 'Carrier name is required'),
  qualityInspectorApproval: z.literal(true, {
    errorMap: () => ({
      message: 'Quality Inspector Approval must be granted before dispatching',
    }),
  }),
});

export type DispatchOrderSchemaType = z.infer<typeof dispatchOrderSchema>;

'use server';

import { createClient } from '@/lib/supabase/server';
import {
  inboundShipmentSchema,
  InboundShipmentSchemaType,
} from '@/shared/schemas/inventory-validation';
import { revalidatePath } from 'next/cache';

export interface ActionResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Server Action: Process Inbound Goods Receiving
 * Validates inbound shipment input and inserts record into Supabase.
 */
export async function processReceiving(
  input: InboundShipmentSchemaType
): Promise<ActionResult<{ shipmentId: string; lotNumber: string }>> {
  // 1. Server-side validation via Zod
  const validation = inboundShipmentSchema.safeParse(input);
  if (!validation.success) {
    const firstError =
      validation.error.issues[0]?.message || 'Validation failed';
    return {
      success: false,
      error: firstError,
    };
  }

  const validData = validation.data;

  try {
    const supabase = await createClient();

    // 2. Database Insert into Supabase
    const { data, error } = await supabase
      .from('inbound_shipments')
      .insert({
        supplier_name: validData.supplierName,
        po_number: validData.poNumber,
        lot_number: validData.lotNumber,
        item_sku: validData.itemSku,
        quantity_received: validData.quantityReceived,
        uom: validData.uom,
        expiry_date: validData.expiryDate || null,
        receiving_location_id: validData.receivingLocationId,
        received_at: new Date().toISOString(),
      })
      .select('id, lot_number')
      .single();

    if (error) {
      return {
        success: false,
        error: `Supabase Error: ${error.message}`,
      };
    }

    // 3. Cache Invalidation
    revalidatePath('/receiving');

    return {
      success: true,
      data: {
        shipmentId: data.id,
        lotNumber: data.lot_number,
      },
    };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred during receiving.',
    };
  }
}

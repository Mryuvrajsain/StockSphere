'use server';

import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

const transferStockSchema = z.object({
  itemSku: z.string().min(1, 'Item SKU is required'),
  lotNumber: z.string().min(1, 'Lot/Batch number is required'),
  sourceBinId: z.string().min(1, 'Source bin is required'),
  targetBinId: z.string().min(1, 'Target bin is required'),
  quantity: z.number().positive('Quantity must be greater than 0'),
  transferredBy: z.string().uuid('Invalid user ID'),
}).refine((data) => data.sourceBinId !== data.targetBinId, {
  message: 'Target bin must be different from source bin',
  path: ['targetBinId'],
});

export type TransferStockInput = z.infer<typeof transferStockSchema>;

export interface ActionResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Executes a bin-to-bin or warehouse-to-line stock movement atomically via Supabase RPC.
 */
export async function transferStock(
  input: TransferStockInput
): Promise<ActionResult<{ transactionId: string }>> {
  // 1. Input Validation
  const validation = transferStockSchema.safeParse(input);
  if (!validation.success) {
    return {
      success: false,
      error: validation.error.issues[0].message,
    };
  }

  const { itemSku, lotNumber, sourceBinId, targetBinId, quantity, transferredBy } = validation.data;

  try {
    const supabase = await createClient();

    // 2. Isolated API / Transaction Execution via Database Function (RPC)
    const { data, error } = await supabase.rpc('execute_stock_transfer', {
      p_item_sku: itemSku,
      p_lot_number: lotNumber,
      p_source_bin: sourceBinId,
      p_target_bin: targetBinId,
      p_quantity: quantity,
      p_user_id: transferredBy,
    });

    if (error) {
      return { success: false, error: error.message };
    }

    // 3. Cache Invalidation
    revalidatePath('/transfers');
    revalidatePath('/receiving');

    return {
      success: true,
      data: { transactionId: data?.transaction_id || 'TX-MOCK-1001' },
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'An unexpected server error occurred.',
    };
  }
}

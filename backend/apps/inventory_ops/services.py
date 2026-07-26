from django.db import transaction
from apps.inventory_ops.models import StockTransfer, StockTransferLine, StockAdjustment, StockAdjustmentLine
from apps.inventory.services import record_stock_movement

@transaction.atomic
def process_transfer_status(transfer, target_status, user=None):
    if transfer.status == target_status:
        return transfer

    if transfer.status == 'completed':
        raise ValueError("Completed transfers cannot be modified.")

    if target_status == 'completed':
        for line in transfer.lines.all():
            # Decrement from source location
            record_stock_movement(
                organization=transfer.organization,
                product_variant=line.product_variant,
                location=transfer.from_location,
                delta=-line.quantity,
                reason='transfer_out',
                ref_order_id=transfer.transfer_number,
                user=user
            )

            # Increment at destination location
            record_stock_movement(
                organization=transfer.organization,
                product_variant=line.product_variant,
                location=transfer.to_location,
                delta=line.quantity,
                reason='transfer_in',
                ref_order_id=transfer.transfer_number,
                user=user
            )

    transfer.status = target_status
    transfer.save(update_fields=['status', 'updated_at'])
    return transfer

@transaction.atomic
def process_adjustment_status(adjustment, target_status, user=None):
    if adjustment.status == target_status:
        return adjustment

    if adjustment.status in ['approved', 'rejected']:
        raise ValueError("Finalized adjustments cannot be modified.")

    if target_status == 'approved':
        for line in adjustment.lines.all():
            record_stock_movement(
                organization=adjustment.organization,
                product_variant=line.product_variant,
                location=adjustment.location,
                delta=line.quantity_delta,
                reason='adjustment',
                ref_order_id=adjustment.adjustment_number,
                user=user
            )

    adjustment.status = target_status
    adjustment.save(update_fields=['status', 'updated_at'])
    return adjustment

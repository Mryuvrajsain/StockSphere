from django.db import transaction
from apps.inventory.models import StockItem, StockLedgerEntry

@transaction.atomic
def record_stock_movement(organization, product_variant, location, delta, reason, ref_order_id='', user=None):
    stock_item, _ = StockItem.objects.select_for_update().get_or_create(
        organization=organization,
        product_variant=product_variant,
        location=location,
        defaults={'quantity_on_hand': 0, 'quantity_reserved': 0}
    )

    new_qty = stock_item.quantity_on_hand + delta
    if new_qty < 0:
        raise ValueError(f"Stock movement would result in negative stock balance ({new_qty}) for {product_variant.sku}")

    stock_item.quantity_on_hand = new_qty
    stock_item.save(update_fields=['quantity_on_hand', 'updated_at'])

    ledger_entry = StockLedgerEntry.objects.create(
        organization=organization,
        stock_item=stock_item,
        delta=delta,
        quantity_after=new_qty,
        reason=reason,
        ref_order_id=str(ref_order_id),
        created_by=user
    )

    return stock_item, ledger_entry

@transaction.atomic
def reserve_stock(stock_item, qty):
    stock_item = StockItem.objects.select_for_update().get(id=stock_item.id)
    if stock_item.quantity_available < qty:
        raise ValueError(f"Insufficient stock available for {stock_item.product_variant.sku}. Available: {stock_item.quantity_available}, Requested: {qty}")

    stock_item.quantity_reserved += qty
    stock_item.save(update_fields=['quantity_reserved', 'updated_at'])
    return stock_item

@transaction.atomic
def release_stock_reservation(stock_item, qty):
    stock_item = StockItem.objects.select_for_update().get(id=stock_item.id)
    stock_item.quantity_reserved = max(0, stock_item.quantity_reserved - qty)
    stock_item.save(update_fields=['quantity_reserved', 'updated_at'])
    return stock_item

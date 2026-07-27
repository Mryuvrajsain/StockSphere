from django.db import transaction
from apps.orders.models import Order, OrderLine
from apps.inventory.models import StockItem
from apps.inventory.services import record_stock_movement, reserve_stock, release_stock_reservation
from apps.organizations.models import Organization
import uuid

PO_TRANSITIONS = {
    'draft': ['submitted', 'cancelled'],
    'submitted': ['approved', 'cancelled'],
    'approved': ['ordered', 'cancelled'],
    'ordered': ['partially_received', 'received', 'cancelled'],
    'partially_received': ['partially_received', 'received'],
    'received': ['closed'],
    'closed': [],
    'cancelled': [],
}

SO_TRANSITIONS = {
    'draft': ['confirmed', 'cancelled'],
    'confirmed': ['packed', 'cancelled'],
    'packed': ['shipped', 'cancelled'],
    'shipped': ['delivered'],
    'delivered': ['closed', 'returned'],
    'closed': [],
    'cancelled': [],
    'returned': [],
}

@transaction.atomic
def create_order(organization, order_type, partner, location, lines_data, user=None):
    prefix = "PO" if order_type == "purchase" else "SO"
    # Lock org row to serialize number generation
    Organization.objects.select_for_update().filter(id=organization.id).first()
    count = Order.objects.filter(organization=organization, order_type=order_type).count() + 1
    order_number = f"{prefix}-{count:05d}"

    order = Order.objects.create(
        organization=organization,
        order_type=order_type,
        order_number=order_number,
        partner=partner,
        location=location,
        status='draft',
        created_by=user
    )

    for item in lines_data:
        OrderLine.objects.create(
            order=order,
            product_variant=item['product_variant'],
            quantity=item['quantity'],
            unit_price=item['unit_price']
        )

    return order

@transaction.atomic
def transition_order_status(order, target_status, user=None, line_updates=None):
    current_status = order.status
    allowed = PO_TRANSITIONS.get(current_status, []) if order.order_type == 'purchase' else SO_TRANSITIONS.get(current_status, [])

    if target_status not in allowed:
        raise ValueError(f"Illegal status transition for {order.order_type} order from '{current_status}' to '{target_status}'.")

    # Purchase Order Logic
    if order.order_type == 'purchase':
        if target_status in ['partially_received', 'received']:
            # Receive items logic
            all_received = True
            for line in order.lines.all():
                qty_to_receive = 0
                if line_updates and str(line.id) in line_updates:
                    qty_to_receive = line_updates[str(line.id)]
                elif target_status == 'received':
                    qty_to_receive = line.quantity - line.processed_quantity

                if qty_to_receive > 0:
                    line.processed_quantity += qty_to_receive
                    line.save(update_fields=['processed_quantity'])

                    record_stock_movement(
                        organization=order.organization,
                        product_variant=line.product_variant,
                        location=order.location,
                        delta=qty_to_receive,
                        reason='po_receive',
                        ref_order_id=order.order_number,
                        user=user
                    )

                if line.processed_quantity < line.quantity:
                    all_received = False

            if target_status == 'received' and not all_received:
                target_status = 'partially_received'

    # Sales Order Logic
    elif order.order_type == 'sale':
        if target_status == 'confirmed' and current_status == 'draft':
            # Reserve stock for confirmed sales order
            for line in order.lines.all():
                stock_item, _ = StockItem.objects.get_or_create(
                    organization=order.organization,
                    product_variant=line.product_variant,
                    location=order.location,
                    defaults={'quantity_on_hand': 0, 'quantity_reserved': 0}
                )
                reserve_stock(stock_item, line.quantity)

        elif target_status == 'shipped' and current_status in ['confirmed', 'packed']:
            # Release reservation & record negative stock movement
            for line in order.lines.all():
                stock_item = StockItem.objects.get(
                    organization=order.organization,
                    product_variant=line.product_variant,
                    location=order.location
                )
                release_stock_reservation(stock_item, line.quantity)
                line.processed_quantity = line.quantity
                line.save(update_fields=['processed_quantity'])

                record_stock_movement(
                    organization=order.organization,
                    product_variant=line.product_variant,
                    location=order.location,
                    delta=-line.quantity,
                    reason='so_ship',
                    ref_order_id=order.order_number,
                    user=user
                )

        elif target_status == 'cancelled' and current_status in ['confirmed', 'packed']:
            # Release stock reservation on cancellation
            for line in order.lines.all():
                stock_item = StockItem.objects.filter(
                    organization=order.organization,
                    product_variant=line.product_variant,
                    location=order.location
                ).first()
                if stock_item:
                    release_stock_reservation(stock_item, line.quantity)

    order.status = target_status
    order.save(update_fields=['status', 'updated_at'])
    return order

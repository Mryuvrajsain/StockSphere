from django.db import transaction
from apps.rma.models import RMA, RMALine
from apps.inventory.services import record_stock_movement
from apps.organizations.models import Organization

RMA_TRANSITIONS = {
    'requested': ['approved', 'rejected'],
    'approved': ['item_received'],
    'rejected': ['closed'],
    'item_received': ['inspected'],
    'inspected': ['resolved'],
    'resolved': ['closed'],
    'closed': [],
}

@transaction.atomic
def create_rma(organization, origin_order, lines_data, notes='', user=None):
    # Lock org row to serialize number generation
    Organization.objects.select_for_update().filter(id=organization.id).first()
    count = RMA.objects.filter(organization=organization).count() + 1
    rma_number = f"RMA-{count:05d}"

    rma = RMA.objects.create(
        organization=organization,
        rma_number=rma_number,
        origin_order=origin_order,
        status='requested',
        notes=notes,
        created_by=user
    )

    for line in lines_data:
        RMALine.objects.create(
            rma=rma,
            product_variant=line['product_variant'],
            quantity=line['quantity'],
            reason=line.get('reason', '')
        )

    return rma

@transaction.atomic
def transition_rma_status(rma, target_status, user=None, resolution=None, restock_condition=None):
    current_status = rma.status
    allowed = RMA_TRANSITIONS.get(current_status, [])

    if target_status not in allowed:
        raise ValueError(f"Illegal status transition for RMA from '{current_status}' to '{target_status}'.")

    if resolution:
        rma.resolution = resolution

    if restock_condition:
        rma.restock_condition = restock_condition

    # Restock logic upon resolution
    if target_status == 'resolved':
        if rma.restock_condition == 'restockable':
            for line in rma.lines.all():
                record_stock_movement(
                    organization=rma.organization,
                    product_variant=line.product_variant,
                    location=rma.origin_order.location,
                    delta=line.quantity,
                    reason='rma_restock',
                    ref_order_id=rma.rma_number,
                    user=user
                )

    rma.status = target_status
    rma.save(update_fields=['status', 'resolution', 'restock_condition', 'updated_at'])
    return rma

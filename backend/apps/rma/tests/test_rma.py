import pytest
from apps.accounts.services import register_organization
from apps.catalog.models import Product
from apps.partners.models import Partner
from apps.orders.services import create_order, transition_order_status
from apps.rma.services import create_rma, transition_rma_status
from apps.inventory.models import StockItem

@pytest.mark.django_db
def test_rma_full_lifecycle_and_restock():
    reg = register_organization('RMA Org', 'rma@test.com', 'Pass123!')
    org = reg['organization']
    location = reg['membership'].locations.first()

    customer = Partner.objects.create(organization=org, name='Customer B', partner_type='customer')
    product = Product.objects.create(organization=org, name='Gadget', sku='GDG-01')
    variant = product.variants.first()

    # Initial stock 10
    StockItem.objects.create(organization=org, product_variant=variant, location=location, quantity_on_hand=10)

    # Deliver order
    order = create_order(org, 'sale', customer, location, [{'product_variant': variant, 'quantity': 2, 'unit_price': 100.00}])
    transition_order_status(order, 'confirmed')
    transition_order_status(order, 'packed')
    transition_order_status(order, 'shipped')
    transition_order_status(order, 'delivered')

    # Stock is now 8
    stock_item = StockItem.objects.get(product_variant=variant, location=location)
    assert stock_item.quantity_on_hand == 8

    # Raise RMA
    rma = create_rma(org, order, [{'product_variant': variant, 'quantity': 1, 'reason': 'Defective'}])
    assert rma.status == 'requested'

    # Legal state machine transitions: requested -> approved -> item_received -> inspected -> resolved
    rma = transition_rma_status(rma, 'approved')
    rma = transition_rma_status(rma, 'item_received')
    rma = transition_rma_status(rma, 'inspected')
    rma = transition_rma_status(rma, 'resolved', resolution='refund', restock_condition='restockable')

    # Stock is restocked to 9
    stock_item.refresh_from_db()
    assert stock_item.quantity_on_hand == 9

@pytest.mark.django_db
def test_illegal_rma_transition_rejected():
    reg = register_organization('RMA Reject Org', 'rma_reject@test.com', 'Pass123!')
    org = reg['organization']
    location = reg['membership'].locations.first()

    customer = Partner.objects.create(organization=org, name='Customer C', partner_type='customer')
    product = Product.objects.create(organization=org, name='Item Y', sku='IY-01')
    order = create_order(org, 'sale', customer, location, [{'product_variant': product.variants.first(), 'quantity': 1, 'unit_price': 50.00}])

    rma = create_rma(org, order, [{'product_variant': product.variants.first(), 'quantity': 1}])

    # Cannot jump straight from requested to resolved
    with pytest.raises(ValueError, match="Illegal status transition for RMA"):
        transition_rma_status(rma, 'resolved')

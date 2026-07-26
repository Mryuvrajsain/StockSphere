import pytest
from apps.accounts.services import register_organization
from apps.catalog.models import Product
from apps.partners.models import Partner
from apps.orders.services import create_order, transition_order_status
from apps.inventory.models import StockItem, StockLedgerEntry

@pytest.mark.django_db
def test_purchase_order_lifecycle():
    reg = register_organization('PO Org', 'po@test.com', 'Pass123!')
    org = reg['organization']
    location = reg['membership'].locations.first()

    supplier = Partner.objects.create(organization=org, name='Tech Supplier', partner_type='supplier')
    product = Product.objects.create(organization=org, name='Monitor', sku='MON-01')
    variant = product.variants.first()

    order = create_order(
        organization=org,
        order_type='purchase',
        partner=supplier,
        location=location,
        lines_data=[{'product_variant': variant, 'quantity': 10, 'unit_price': 150.00}]
    )

    assert order.status == 'draft'

    # Legal transitions: draft -> submitted -> approved -> ordered -> received
    order = transition_order_status(order, 'submitted')
    assert order.status == 'submitted'

    order = transition_order_status(order, 'approved')
    assert order.status == 'approved'

    order = transition_order_status(order, 'ordered')
    assert order.status == 'ordered'

    order = transition_order_status(order, 'received')
    assert order.status == 'received'

    # Verify stock ledger entry recorded stock
    stock_item = StockItem.objects.get(product_variant=variant, location=location)
    assert stock_item.quantity_on_hand == 10
    assert StockLedgerEntry.objects.filter(stock_item=stock_item, reason='po_receive').exists()

@pytest.mark.django_db
def test_illegal_purchase_order_transition_rejected():
    reg = register_organization('PO Reject Org', 'po_reject@test.com', 'Pass123!')
    org = reg['organization']
    location = reg['membership'].locations.first()
    supplier = Partner.objects.create(organization=org, name='Supplier A', partner_type='supplier')
    product = Product.objects.create(organization=org, name='Item X', sku='IX-01')

    order = create_order(
        organization=org,
        order_type='purchase',
        partner=supplier,
        location=location,
        lines_data=[{'product_variant': product.variants.first(), 'quantity': 5, 'unit_price': 10.00}]
    )

    # Cannot jump straight from draft to received
    with pytest.raises(ValueError, match="Illegal status transition"):
        transition_order_status(order, 'received')

@pytest.mark.django_db
def test_sales_order_reservation_and_fulfillment():
    reg = register_organization('SO Org', 'so@test.com', 'Pass123!')
    org = reg['organization']
    location = reg['membership'].locations.first()

    customer = Partner.objects.create(organization=org, name='Acme Retail', partner_type='customer')
    product = Product.objects.create(organization=org, name='Laptop', sku='LAP-01')
    variant = product.variants.first()

    # Give initial stock of 20
    StockItem.objects.create(organization=org, product_variant=variant, location=location, quantity_on_hand=20)

    order = create_order(
        organization=org,
        order_type='sale',
        partner=customer,
        location=location,
        lines_data=[{'product_variant': variant, 'quantity': 5, 'unit_price': 800.00}]
    )

    # Confirm reserves stock
    order = transition_order_status(order, 'confirmed')
    stock_item = StockItem.objects.get(product_variant=variant, location=location)
    assert stock_item.quantity_reserved == 5
    assert stock_item.quantity_available == 15

    # Ship clears reservation and decrements quantity_on_hand
    order = transition_order_status(order, 'packed')
    order = transition_order_status(order, 'shipped')

    stock_item.refresh_from_db()
    assert stock_item.quantity_reserved == 0
    assert stock_item.quantity_on_hand == 15
    assert StockLedgerEntry.objects.filter(stock_item=stock_item, reason='so_ship').exists()

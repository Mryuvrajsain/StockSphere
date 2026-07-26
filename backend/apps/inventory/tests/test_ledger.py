import pytest
from apps.accounts.services import register_organization
from apps.catalog.models import Product
from apps.inventory.services import record_stock_movement
from apps.inventory.models import StockLedgerEntry

@pytest.mark.django_db
def test_stock_ledger_entry_append_only():
    reg = register_organization('Ledger Org', 'ledger@test.com', 'Pass123!')
    org = reg['organization']
    location = reg['membership'].locations.first()

    product = Product.objects.create(organization=org, name='Test Prod', sku='TP-01')
    variant = product.variants.first()

    stock_item, entry = record_stock_movement(
        organization=org,
        product_variant=variant,
        location=location,
        delta=50,
        reason='initial_load'
    )

    assert stock_item.quantity_on_hand == 50
    assert stock_item.quantity_available == 50
    assert entry.quantity_after == 50
    assert StockLedgerEntry.objects.filter(stock_item=stock_item).count() == 1

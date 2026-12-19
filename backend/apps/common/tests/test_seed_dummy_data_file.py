import pytest
from django.core.management import call_command

from apps.accounts.services import register_organization
from apps.catalog.models import Product
from apps.inventory.models import StockItem, StockLedgerEntry
from apps.locations.models import Location
from apps.orders.models import Order
from apps.partners.models import Partner


@pytest.mark.django_db
def test_seed_file_populates_only_target_org_and_is_idempotent():
    target = register_organization("Seed Target", "target@example.com", "Password123!")["organization"]
    other = register_organization("Other Org", "other@example.com", "Password123!")["organization"]

    call_command("seed_dummy_data_file", org_slug=target.slug)

    assert Product.objects.filter(organization=target).count() == 12
    assert Location.objects.filter(organization=target).count() == 3
    assert StockItem.objects.filter(organization=target).count() == 36
    assert Partner.objects.filter(organization=target).count() == 4
    assert Order.objects.filter(organization=target).count() == 4
    assert StockLedgerEntry.objects.filter(organization=target).count() == 38
    assert not Product.objects.filter(organization=other).exists()

    call_command("seed_dummy_data_file", org_slug=target.slug)

    assert Product.objects.filter(organization=target).count() == 12
    assert Order.objects.filter(organization=target).count() == 4
    assert StockLedgerEntry.objects.filter(organization=target).count() == 38

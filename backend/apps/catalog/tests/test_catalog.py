import pytest
from rest_framework.test import APIClient
from apps.accounts.services import register_organization
from apps.catalog.models import Product

@pytest.mark.django_db
def test_create_product_auto_variant():
    reg = register_organization('Catalog Org', 'cat@test.com', 'Pass123!')
    org = reg['organization']

    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {reg['access']}")

    res = client.post('/api/v1/catalog/products/', {
        'name': 'Wireless Mouse',
        'sku': 'WM-001',
        'cost_price': '15.00',
        'selling_price': '29.99'
    }, format='json', HTTP_X_ORGANIZATION_ID=str(org.id))

    assert res.status_code == 201
    assert Product.objects.filter(sku='WM-001').exists()
    product = Product.objects.get(sku='WM-001')
    assert product.variants.count() == 1
    assert product.variants.first().sku == 'WM-001'

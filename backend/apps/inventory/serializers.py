from rest_framework import serializers
from apps.inventory.models import StockItem, StockLedgerEntry
from apps.catalog.serializers import ProductVariantSerializer
from apps.accounts.serializers import LocationSerializer

class StockItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product_variant.product.name', read_only=True)
    sku = serializers.CharField(source='product_variant.sku', read_only=True)
    location_name = serializers.CharField(source='location.name', read_only=True)
    quantity_available = serializers.IntegerField(read_only=True)

    class Meta:
        model = StockItem
        fields = [
            'id', 'product_variant', 'product_name', 'sku', 'location', 'location_name',
            'quantity_on_hand', 'quantity_reserved', 'quantity_available', 'updated_at'
        ]

class StockLedgerEntrySerializer(serializers.ModelSerializer):
    sku = serializers.CharField(source='stock_item.product_variant.sku', read_only=True)
    product_name = serializers.CharField(source='stock_item.product_variant.product.name', read_only=True)
    location_name = serializers.CharField(source='stock_item.location.name', read_only=True)
    created_by_email = serializers.CharField(source='created_by.email', read_only=True)

    class Meta:
        model = StockLedgerEntry
        fields = [
            'id', 'stock_item', 'sku', 'product_name', 'location_name',
            'delta', 'quantity_after', 'reason', 'ref_order_id', 'created_by_email', 'created_at'
        ]

class InitialStockLoadSerializer(serializers.Serializer):
    product_variant_id = serializers.UUIDField()
    location_id = serializers.UUIDField()
    quantity = serializers.IntegerField(min_value=1)

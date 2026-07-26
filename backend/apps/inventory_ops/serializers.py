from rest_framework import serializers
from apps.inventory_ops.models import StockTransfer, StockTransferLine, StockAdjustment, StockAdjustmentLine

class StockTransferLineSerializer(serializers.ModelSerializer):
    sku = serializers.CharField(source='product_variant.sku', read_only=True)
    product_name = serializers.CharField(source='product_variant.product.name', read_only=True)

    class Meta:
        model = StockTransferLine
        fields = ['id', 'product_variant', 'sku', 'product_name', 'quantity']

class StockTransferSerializer(serializers.ModelSerializer):
    lines = StockTransferLineSerializer(many=True, read_only=True)
    from_location_name = serializers.CharField(source='from_location.name', read_only=True)
    to_location_name = serializers.CharField(source='to_location.name', read_only=True)

    class Meta:
        model = StockTransfer
        fields = [
            'id', 'transfer_number', 'from_location', 'from_location_name',
            'to_location', 'to_location_name', 'status', 'notes', 'lines', 'created_at'
        ]

class StockAdjustmentLineSerializer(serializers.ModelSerializer):
    sku = serializers.CharField(source='product_variant.sku', read_only=True)
    product_name = serializers.CharField(source='product_variant.product.name', read_only=True)

    class Meta:
        model = StockAdjustmentLine
        fields = ['id', 'product_variant', 'sku', 'product_name', 'quantity_delta']

class StockAdjustmentSerializer(serializers.ModelSerializer):
    lines = StockAdjustmentLineSerializer(many=True, read_only=True)
    location_name = serializers.CharField(source='location.name', read_only=True)

    class Meta:
        model = StockAdjustment
        fields = [
            'id', 'adjustment_number', 'location', 'location_name', 'reason', 'status', 'notes', 'lines', 'created_at'
        ]

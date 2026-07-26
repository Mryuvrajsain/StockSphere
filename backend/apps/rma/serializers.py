from rest_framework import serializers
from apps.rma.models import RMA, RMALine

class RMALineSerializer(serializers.ModelSerializer):
    sku = serializers.CharField(source='product_variant.sku', read_only=True)
    product_name = serializers.CharField(source='product_variant.product.name', read_only=True)

    class Meta:
        model = RMALine
        fields = ['id', 'product_variant', 'sku', 'product_name', 'quantity', 'reason']

class RMASerializer(serializers.ModelSerializer):
    lines = RMALineSerializer(many=True, read_only=True)
    origin_order_number = serializers.CharField(source='origin_order.order_number', read_only=True)

    class Meta:
        model = RMA
        fields = [
            'id', 'rma_number', 'origin_order', 'origin_order_number',
            'status', 'resolution', 'restock_condition', 'notes', 'lines', 'created_at'
        ]

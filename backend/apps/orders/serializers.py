from rest_framework import serializers
from apps.orders.models import Order, OrderLine
from apps.catalog.serializers import ProductVariantSerializer
from apps.partners.views import PartnerSerializer
from apps.accounts.serializers import LocationSerializer

class OrderLineSerializer(serializers.ModelSerializer):
    sku = serializers.CharField(source='product_variant.sku', read_only=True)
    product_name = serializers.CharField(source='product_variant.product.name', read_only=True)
    total_price = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = OrderLine
        fields = ['id', 'product_variant', 'sku', 'product_name', 'quantity', 'processed_quantity', 'unit_price', 'total_price']

class OrderSerializer(serializers.ModelSerializer):
    lines = OrderLineSerializer(many=True, read_only=True)
    partner_name = serializers.CharField(source='partner.name', read_only=True)
    location_name = serializers.CharField(source='location.name', read_only=True)
    total_amount = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)

    class Meta:
        model = Order
        fields = [
            'id', 'order_type', 'order_number', 'partner', 'partner_name',
            'location', 'location_name', 'status', 'notes', 'lines', 'total_amount', 'created_at'
        ]

class CreateOrderLineInputSerializer(serializers.Serializer):
    product_variant_id = serializers.UUIDField()
    quantity = serializers.IntegerField(min_value=1)
    unit_price = serializers.DecimalField(max_digits=12, decimal_places=2)

class CreateOrderInputSerializer(serializers.Serializer):
    order_type = serializers.ChoiceField(choices=['purchase', 'sale'])
    partner_id = serializers.UUIDField()
    location_id = serializers.UUIDField()
    notes = serializers.CharField(required=False, allow_blank=True, default='')
    lines = CreateOrderLineInputSerializer(many=True)

class TransitionOrderStatusSerializer(serializers.Serializer):
    status = serializers.CharField()
    line_updates = serializers.DictField(required=False, default=dict)

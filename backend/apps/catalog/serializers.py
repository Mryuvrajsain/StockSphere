from rest_framework import serializers
from apps.catalog.models import Category, Product, ProductVariant

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'parent', 'description', 'created_at']

class ProductVariantSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductVariant
        fields = ['id', 'product', 'name', 'sku', 'cost_price', 'selling_price', 'effective_cost_price', 'effective_selling_price', 'is_active']

class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            'id', 'category', 'category_name', 'name', 'sku', 'barcode', 'unit',
            'cost_price', 'selling_price', 'low_stock_threshold', 'is_active', 'description', 'variants', 'created_at'
        ]

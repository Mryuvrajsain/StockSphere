from rest_framework import viewsets, permissions
from apps.catalog.models import Category, Product, ProductVariant
from apps.catalog.serializers import CategorySerializer, ProductSerializer, ProductVariantSerializer
from apps.common.permissions import HasPermission

class CategoryViewSet(viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    permission_classes = [permissions.IsAuthenticated, HasPermission]
    required_permission = 'catalog:read'

    def get_queryset(self):
        org_id = self.request.headers.get('X-Organization-Id') or self.request.query_params.get('organization_id')
        if not org_id:
            return Category.objects.none()
        return Category.objects.filter(organization_id=org_id)

    def perform_create(self, serializer):
        org_id = self.request.headers.get('X-Organization-Id') or self.request.data.get('organization_id')
        serializer.save(organization_id=org_id)

class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    permission_classes = [permissions.IsAuthenticated, HasPermission]
    required_permission = 'catalog:read'
    search_fields = ['name', 'sku', 'barcode']
    filterset_fields = ['category', 'is_active']

    def get_queryset(self):
        org_id = self.request.headers.get('X-Organization-Id') or self.request.query_params.get('organization_id')
        if not org_id:
            return Product.objects.none()
        return Product.objects.filter(organization_id=org_id).select_related('category').prefetch_related('variants')

    def perform_create(self, serializer):
        org_id = self.request.headers.get('X-Organization-Id') or self.request.data.get('organization_id')
        product = serializer.save(organization_id=org_id)
        # Create default variant if none created
        if not product.variants.exists():
            ProductVariant.objects.create(
                organization_id=org_id,
                product=product,
                name="Default",
                sku=product.sku
            )

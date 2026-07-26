from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.inventory.models import StockItem, StockLedgerEntry
from apps.inventory.serializers import StockItemSerializer, StockLedgerEntrySerializer, InitialStockLoadSerializer
from apps.inventory.services import record_stock_movement
from apps.catalog.models import ProductVariant
from apps.locations.models import Location
from apps.common.permissions import HasPermission

class StockItemViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = StockItemSerializer
    permission_classes = [permissions.IsAuthenticated, HasPermission]
    required_permission = 'transfers:read'
    filterset_fields = ['location', 'product_variant']
    search_fields = ['product_variant__sku', 'product_variant__product__name']

    def get_queryset(self):
        org_id = self.request.headers.get('X-Organization-Id') or self.request.query_params.get('organization_id')
        if not org_id:
            return StockItem.objects.none()
        return StockItem.objects.filter(organization_id=org_id).select_related('product_variant__product', 'location')

    @action(detail=False, methods=['post'], url_path='initial-load')
    def initial_load(self, request):
        serializer = InitialStockLoadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        org_id = request.headers.get('X-Organization-Id')
        variant = ProductVariant.objects.get(id=serializer.validated_data['product_variant_id'], organization_id=org_id)
        location = Location.objects.get(id=serializer.validated_data['location_id'], organization_id=org_id)

        stock_item, ledger = record_stock_movement(
            organization=variant.organization,
            product_variant=variant,
            location=location,
            delta=serializer.validated_data['quantity'],
            reason='initial_load',
            user=request.user
        )

        return Response(StockItemSerializer(stock_item).data, status=status.HTTP_201_CREATED)

class StockLedgerViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = StockLedgerEntrySerializer
    permission_classes = [permissions.IsAuthenticated, HasPermission]
    required_permission = 'transfers:read'
    filterset_fields = ['stock_item__location', 'reason']

    def get_queryset(self):
        org_id = self.request.headers.get('X-Organization-Id') or self.request.query_params.get('organization_id')
        if not org_id:
            return StockLedgerEntry.objects.none()
        return StockLedgerEntry.objects.filter(organization_id=org_id).select_related(
            'stock_item__product_variant__product', 'stock_item__location', 'created_by'
        )

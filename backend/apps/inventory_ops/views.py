from django.db import transaction
from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.inventory_ops.models import StockTransfer, StockAdjustment, StockTransferLine, StockAdjustmentLine
from apps.inventory_ops.serializers import StockTransferSerializer, StockAdjustmentSerializer
from apps.inventory_ops.services import process_transfer_status, process_adjustment_status
from apps.catalog.models import ProductVariant
from apps.locations.models import Location
from apps.organizations.models import Organization
from apps.common.permissions import HasPermission

class StockTransferViewSet(viewsets.ModelViewSet):
    serializer_class = StockTransferSerializer
    permission_classes = [permissions.IsAuthenticated, HasPermission]
    required_permission = 'transfers:read'
    filterset_fields = ['status', 'from_location', 'to_location']

    def get_queryset(self):
        org_id = self.request.headers.get('X-Organization-Id') or self.request.query_params.get('organization_id')
        if not org_id:
            return StockTransfer.objects.none()
        return StockTransfer.objects.filter(organization_id=org_id).select_related('from_location', 'to_location').prefetch_related('lines__product_variant__product')

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        org_id = request.headers.get('X-Organization-Id')
        data = request.data
        # Lock org row to serialize number generation
        Organization.objects.select_for_update().filter(id=org_id).first()
        count = StockTransfer.objects.filter(organization_id=org_id).count() + 1
        transfer_number = f"TR-{count:05d}"

        from_loc = Location.objects.get(id=data['from_location_id'], organization_id=org_id)
        to_loc = Location.objects.get(id=data['to_location_id'], organization_id=org_id)

        transfer = StockTransfer.objects.create(
            organization_id=org_id,
            transfer_number=transfer_number,
            from_location=from_loc,
            to_location=to_loc,
            notes=data.get('notes', ''),
            created_by=request.user
        )

        for line in data.get('lines', []):
            variant = ProductVariant.objects.get(id=line['product_variant_id'], organization_id=org_id)
            StockTransferLine.objects.create(
                transfer=transfer,
                product_variant=variant,
                quantity=line['quantity']
            )

        return Response(StockTransferSerializer(transfer).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='transition')
    def transition(self, request, pk=None):
        transfer = self.get_object()
        target_status = request.data.get('status')
        try:
            updated = process_transfer_status(transfer, target_status, user=request.user)
            return Response(StockTransferSerializer(updated).data)
        except ValueError as e:
            return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)

class StockAdjustmentViewSet(viewsets.ModelViewSet):
    serializer_class = StockAdjustmentSerializer
    permission_classes = [permissions.IsAuthenticated, HasPermission]
    required_permission = 'adjustments:read'
    filterset_fields = ['status', 'location', 'reason']

    def get_queryset(self):
        org_id = self.request.headers.get('X-Organization-Id') or self.request.query_params.get('organization_id')
        if not org_id:
            return StockAdjustment.objects.none()
        return StockAdjustment.objects.filter(organization_id=org_id).select_related('location').prefetch_related('lines__product_variant__product')

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        org_id = request.headers.get('X-Organization-Id')
        data = request.data
        # Lock org row to serialize number generation
        Organization.objects.select_for_update().filter(id=org_id).first()
        count = StockAdjustment.objects.filter(organization_id=org_id).count() + 1
        adj_number = f"ADJ-{count:05d}"

        location = Location.objects.get(id=data['location_id'], organization_id=org_id)

        adj = StockAdjustment.objects.create(
            organization_id=org_id,
            adjustment_number=adj_number,
            location=location,
            reason=data['reason'],
            notes=data.get('notes', ''),
            created_by=request.user
        )

        for line in data.get('lines', []):
            variant = ProductVariant.objects.get(id=line['product_variant_id'], organization_id=org_id)
            StockAdjustmentLine.objects.create(
                adjustment=adj,
                product_variant=variant,
                quantity_delta=line['quantity_delta']
            )

        return Response(StockAdjustmentSerializer(adj).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='transition')
    def transition(self, request, pk=None):
        adj = self.get_object()
        target_status = request.data.get('status')
        try:
            updated = process_adjustment_status(adj, target_status, user=request.user)
            return Response(StockAdjustmentSerializer(updated).data)
        except ValueError as e:
            return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)

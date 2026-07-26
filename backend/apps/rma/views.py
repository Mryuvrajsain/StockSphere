from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.rma.models import RMA, RMALine
from apps.rma.serializers import RMASerializer
from apps.rma.services import create_rma, transition_rma_status
from apps.orders.models import Order
from apps.catalog.models import ProductVariant
from apps.common.permissions import HasPermission

class RMAViewSet(viewsets.ModelViewSet):
    serializer_class = RMASerializer
    permission_classes = [permissions.IsAuthenticated, HasPermission]
    required_permission = 'rma:read'
    filterset_fields = ['status', 'resolution', 'restock_condition', 'origin_order']
    search_fields = ['rma_number', 'origin_order__order_number']

    def get_queryset(self):
        org_id = self.request.headers.get('X-Organization-Id') or self.request.query_params.get('organization_id')
        if not org_id:
            return RMA.objects.none()
        return RMA.objects.filter(organization_id=org_id).select_related('origin_order').prefetch_related('lines__product_variant__product')

    def create(self, request, *args, **kwargs):
        org_id = request.headers.get('X-Organization-Id')
        data = request.data
        order = Order.objects.get(id=data['origin_order_id'], organization_id=org_id)

        lines_data = []
        for line in data.get('lines', []):
            variant = ProductVariant.objects.get(id=line['product_variant_id'], organization_id=org_id)
            lines_data.append({
                'product_variant': variant,
                'quantity': line['quantity'],
                'reason': line.get('reason', '')
            })

        rma = create_rma(
            organization=order.organization,
            origin_order=order,
            lines_data=lines_data,
            notes=data.get('notes', ''),
            user=request.user
        )

        return Response(RMASerializer(rma).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='transition')
    def transition(self, request, pk=None):
        rma = self.get_object()
        target_status = request.data.get('status')
        resolution = request.data.get('resolution')
        restock_condition = request.data.get('restock_condition')

        try:
            updated = transition_rma_status(
                rma=rma,
                target_status=target_status,
                user=request.user,
                resolution=resolution,
                restock_condition=restock_condition
            )
            return Response(RMASerializer(updated).data)
        except ValueError as e:
            return Response({'detail': str(e), 'code': 'invalid_transition'}, status=status.HTTP_400_BAD_REQUEST)

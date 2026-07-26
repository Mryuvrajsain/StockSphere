from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from apps.orders.models import Order
from apps.orders.serializers import (
    OrderSerializer, CreateOrderInputSerializer, TransitionOrderStatusSerializer
)
from apps.orders.services import create_order, transition_order_status
from apps.catalog.models import ProductVariant
from apps.partners.models import Partner
from apps.locations.models import Location
from apps.common.permissions import HasPermission

class OrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated, HasPermission]
    required_permission = 'purchase_orders:read'
    filterset_fields = ['order_type', 'status', 'location', 'partner']
    search_fields = ['order_number', 'partner__name']

    def get_queryset(self):
        org_id = self.request.headers.get('X-Organization-Id') or self.request.query_params.get('organization_id')
        if not org_id:
            return Order.objects.none()
        return Order.objects.filter(organization_id=org_id).select_related(
            'partner', 'location'
        ).prefetch_related('lines__product_variant__product')

    def create(self, request, *args, **kwargs):
        serializer = CreateOrderInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data
        org_id = request.headers.get('X-Organization-Id')

        partner = Partner.objects.get(id=data['partner_id'], organization_id=org_id)
        location = Location.objects.get(id=data['location_id'], organization_id=org_id)

        lines_data = []
        for line in data['lines']:
            variant = ProductVariant.objects.get(id=line['product_variant_id'], organization_id=org_id)
            lines_data.append({
                'product_variant': variant,
                'quantity': line['quantity'],
                'unit_price': line['unit_price']
            })

        order = create_order(
            organization=partner.organization,
            order_type=data['order_type'],
            partner=partner,
            location=location,
            lines_data=lines_data,
            user=request.user
        )

        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], url_path='transition')
    def transition(self, request, pk=None):
        order = self.get_object()
        serializer = TransitionOrderStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        target_status = serializer.validated_data['status']
        line_updates = serializer.validated_data.get('line_updates')

        try:
            updated_order = transition_order_status(
                order=order,
                target_status=target_status,
                user=request.user,
                line_updates=line_updates
            )
            return Response(OrderSerializer(updated_order).data)
        except ValueError as e:
            return Response({'detail': str(e), 'code': 'invalid_transition'}, status=status.HTTP_400_BAD_REQUEST)

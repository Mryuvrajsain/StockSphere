from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, status
from django.db.models import Sum, F, DecimalField
from django.db.models.functions import Coalesce
from apps.inventory.models import StockItem, StockLedgerEntry
from apps.catalog.models import Product
from apps.orders.models import Order
from apps.common.permissions import HasPermission

class DashboardMetricsView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasPermission]
    required_permission = 'reports:read'

    def get(self, request):
        org_id = request.headers.get('X-Organization-Id') or request.query_params.get('organization_id')
        if not org_id:
            return Response({'detail': 'Organization context missing.'}, status=status.HTTP_400_BAD_REQUEST)

        total_products = Product.objects.filter(organization_id=org_id, is_active=True).count()

        # Valuation
        stock_qs = StockItem.objects.filter(organization_id=org_id)
        valuation = stock_qs.annotate(
            effective_cost=Coalesce(
                'product_variant__cost_price',
                'product_variant__product__cost_price',
                output_field=DecimalField()
            )
        ).aggregate(
            total=Sum(F('quantity_on_hand') * F('effective_cost'), output_field=DecimalField())
        )
        total_valuation = float(valuation['total'] or 0)
        low_stock_count = stock_qs.filter(
            quantity_on_hand__lte=F('product_variant__product__low_stock_threshold')
        ).count()

        pending_pos = Order.objects.filter(organization_id=org_id, order_type='purchase', status__in=['draft', 'submitted', 'approved', 'ordered']).count()
        active_sos = Order.objects.filter(organization_id=org_id, order_type='sale', status__in=['draft', 'confirmed', 'packed', 'shipped']).count()

        recent_movements = StockLedgerEntry.objects.filter(organization_id=org_id).select_related(
            'stock_item__product_variant__product', 'stock_item__location'
        )[:10]

        movements_data = [
            {
                'id': str(m.id),
                'sku': m.stock_item.product_variant.sku,
                'product_name': m.stock_item.product_variant.product.name,
                'location_name': m.stock_item.location.name,
                'delta': m.delta,
                'reason': m.get_reason_display(),
                'created_at': m.created_at
            }
            for m in recent_movements
        ]

        return Response({
          'total_products': total_products,
          'total_valuation': round(total_valuation, 2),
          'low_stock_count': low_stock_count,
          'pending_pos': pending_pos,
          'active_sos': active_sos,
          'recent_movements': movements_data,
        })

class LowStockItemsView(APIView):
    permission_classes = [permissions.IsAuthenticated, HasPermission]
    required_permission = 'reports:read'

    def get(self, request):
        org_id = request.headers.get('X-Organization-Id') or request.query_params.get('organization_id')
        items = StockItem.objects.filter(organization_id=org_id).select_related('product_variant__product', 'location')

        low_stock = []
        for item in items:
            threshold = item.product_variant.product.low_stock_threshold
            if item.quantity_on_hand <= threshold:
                low_stock.append({
                    'id': str(item.id),
                    'product_id': str(item.product_variant.product.id),
                    'product_variant_id': str(item.product_variant.id),
                    'product_name': item.product_variant.product.name,
                    'sku': item.product_variant.sku,
                    'location_name': item.location.name,
                    'quantity_on_hand': item.quantity_on_hand,
                    'threshold': threshold,
                })

        return Response(low_stock)

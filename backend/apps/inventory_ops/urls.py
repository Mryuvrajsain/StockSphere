from rest_framework.routers import DefaultRouter
from apps.inventory_ops.views import StockTransferViewSet, StockAdjustmentViewSet

router = DefaultRouter()
router.register('transfers', StockTransferViewSet, basename='transfers')
router.register('adjustments', StockAdjustmentViewSet, basename='adjustments')

urlpatterns = router.urls

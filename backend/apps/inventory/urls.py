from rest_framework.routers import DefaultRouter
from apps.inventory.views import StockItemViewSet, StockLedgerViewSet

router = DefaultRouter()
router.register('stock-items', StockItemViewSet, basename='stock-items')
router.register('ledger', StockLedgerViewSet, basename='stock-ledger')

urlpatterns = router.urls

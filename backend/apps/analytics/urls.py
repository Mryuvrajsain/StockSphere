from django.urls import path
from apps.analytics.views import DashboardMetricsView, LowStockItemsView

urlpatterns = [
    path('dashboard-metrics/', DashboardMetricsView.as_view(), name='dashboard-metrics'),
    path('low-stock/', LowStockItemsView.as_view(), name='low-stock'),
]

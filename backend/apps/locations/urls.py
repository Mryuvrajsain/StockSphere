from rest_framework.routers import DefaultRouter
from apps.locations.views import LocationViewSet

router = DefaultRouter()
router.register('', LocationViewSet, basename='locations')

urlpatterns = router.urls

from rest_framework import viewsets, permissions
from apps.locations.models import Location
from apps.accounts.serializers import LocationSerializer
from apps.common.permissions import HasPermission

class LocationViewSet(viewsets.ModelViewSet):
    serializer_class = LocationSerializer
    permission_classes = [permissions.IsAuthenticated, HasPermission]
    required_permission = 'locations:read'

    def get_queryset(self):
        org_id = self.request.headers.get('X-Organization-Id') or self.request.query_params.get('organization_id')
        if not org_id:
            return Location.objects.none()
        return Location.objects.filter(organization_id=org_id)

    def perform_create(self, serializer):
        org_id = self.request.headers.get('X-Organization-Id') or self.request.data.get('organization_id')
        serializer.save(organization_id=org_id)

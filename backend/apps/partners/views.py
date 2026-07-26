from rest_framework import serializers, viewsets, permissions
from apps.partners.models import Partner
from apps.common.permissions import HasPermission

class PartnerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Partner
        fields = ['id', 'name', 'partner_type', 'email', 'phone', 'address', 'is_active', 'created_at']

class PartnerViewSet(viewsets.ModelViewSet):
    serializer_class = PartnerSerializer
    permission_classes = [permissions.IsAuthenticated, HasPermission]
    required_permission = 'partners:read'
    filterset_fields = ['partner_type', 'is_active']
    search_fields = ['name', 'email', 'phone']

    def get_queryset(self):
        org_id = self.request.headers.get('X-Organization-Id') or self.request.query_params.get('organization_id')
        if not org_id:
            return Partner.objects.none()
        return Partner.objects.filter(organization_id=org_id)

    def perform_create(self, serializer):
        org_id = self.request.headers.get('X-Organization-Id') or self.request.data.get('organization_id')
        serializer.save(organization_id=org_id)

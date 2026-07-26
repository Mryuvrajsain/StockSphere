from rest_framework import viewsets, permissions
from apps.organizations.models import Organization, OrgSettings
from rest_framework import serializers

class OrgSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrgSettings
        fields = ['id', 'currency', 'low_stock_threshold_default', 'auto_reorder_enabled']

class OrganizationSerializer(serializers.ModelSerializer):
    settings = OrgSettingsSerializer(read_only=True)

    class Meta:
        model = Organization
        fields = ['id', 'name', 'slug', 'settings', 'created_at']

class OrganizationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = OrganizationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Organization.objects.filter(memberships__user=self.request.user)

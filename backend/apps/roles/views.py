from rest_framework import viewsets, permissions
from apps.roles.models import Role, Permission
from apps.accounts.serializers import RoleSerializer
from rest_framework import serializers

class PermissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Permission
        fields = ['id', 'codename', 'name', 'module']

class RoleViewSet(viewsets.ModelViewSet):
    serializer_class = RoleSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        org_id = self.request.headers.get('X-Organization-Id') or self.request.query_params.get('organization_id')
        if not org_id:
            return Role.objects.none()
        return Role.objects.filter(organization_id=org_id)

from rest_framework import viewsets, permissions
from apps.users.models import User, OrgMembership
from apps.accounts.serializers import UserSerializer, OrgMembershipSerializer
from apps.common.permissions import HasPermission

class UserViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated, HasPermission]
    required_permission = 'users:read'

    def get_queryset(self):
        org_id = self.request.headers.get('X-Organization-Id') or self.request.query_params.get('organization_id')
        if not org_id:
            return User.objects.filter(id=self.request.user.id)
        return User.objects.filter(memberships__organization_id=org_id).distinct()

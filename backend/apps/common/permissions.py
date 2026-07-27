from rest_framework import permissions
from apps.users.models import OrgMembership

class HasPermission(permissions.BasePermission):
    """
    Permission class checking required permission codename against user's role in active organization.
    Automatically maps :read to :write for non-safe HTTP methods (POST, PUT, PATCH, DELETE).
    """
    required_permission = None

    def get_required_permission(self, request, view):
        base_perm = getattr(view, 'required_permission', self.required_permission)
        if not base_perm:
            return None

        if request.method not in permissions.SAFE_METHODS and base_perm.endswith(':read'):
            return base_perm.replace(':read', ':write')

        return base_perm

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        perm = self.get_required_permission(request, view)
        if not perm:
            return True

        if request.user.is_superuser:
            return True

        org_id = request.headers.get('X-Organization-Id') or request.query_params.get('organization_id')
        memberships = OrgMembership.objects.filter(user=request.user)

        if org_id:
            membership = memberships.filter(organization_id=org_id).select_related('role').first()
        else:
            membership = memberships.select_related('role').first()

        if not membership or not membership.role:
            return False

        if membership.role.name == 'Org Owner':
            return True

        return membership.role.permissions.filter(codename=perm).exists()

class IsOrgAdminOrOwner(permissions.BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.user.is_superuser:
            return True
        org_id = request.headers.get('X-Organization-Id') or request.query_params.get('organization_id')
        qs = OrgMembership.objects.filter(user=request.user).select_related('role')
        if org_id:
            qs = qs.filter(organization_id=org_id)
        return any(m.role and m.role.name in ['Org Owner', 'Org Admin'] for m in qs)

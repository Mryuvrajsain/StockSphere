from rest_framework import serializers
from apps.users.models import User, OrgMembership
from apps.organizations.models import Organization
from apps.roles.models import Role
from apps.locations.models import Location
from apps.accounts.models import InviteToken

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'email', 'first_name', 'last_name', 'full_name', 'is_active']
        read_only_fields = ['id', 'email']

class LocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Location
        fields = ['id', 'name', 'code', 'location_type', 'address', 'is_active']

class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = ['id', 'name', 'is_system_role']

class OrgMembershipSerializer(serializers.ModelSerializer):
    organization_name = serializers.CharField(source='organization.name', read_only=True)
    organization_slug = serializers.CharField(source='organization.slug', read_only=True)
    role_name = serializers.CharField(source='role.name', read_only=True)
    locations = LocationSerializer(many=True, read_only=True)

    class Meta:
        model = OrgMembership
        fields = ['id', 'organization', 'organization_name', 'organization_slug', 'role', 'role_name', 'locations']

class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

class RegisterOrgSerializer(serializers.Serializer):
    organization_name = serializers.CharField(max_length=255)
    owner_email = serializers.EmailField()
    password = serializers.CharField(min_length=8, write_only=True)
    first_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)

class InviteUserSerializer(serializers.Serializer):
    email = serializers.EmailField()
    role_id = serializers.UUIDField()
    location_ids = serializers.ListField(child=serializers.UUIDField(), required=False, default=list)

class AcceptInviteSerializer(serializers.Serializer):
    token = serializers.CharField()
    password = serializers.CharField(min_length=8)
    first_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)

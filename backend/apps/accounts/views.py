from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from django.contrib.auth import authenticate
from apps.accounts.serializers import (
    LoginSerializer, RegisterOrgSerializer, InviteUserSerializer, AcceptInviteSerializer,
    UserSerializer, OrgMembershipSerializer
)
from apps.accounts.services import register_organization
from apps.accounts.models import InviteToken
from apps.users.models import User, OrgMembership
from apps.roles.models import Role
from apps.locations.models import Location

from django.conf import settings

def set_refresh_cookie(response, refresh_token_str):
    is_prod = not getattr(settings, 'DEBUG', True)
    response.set_cookie(
        key='refresh_token',
        value=refresh_token_str,
        httponly=True,
        secure=is_prod,
        samesite='None' if is_prod else 'Lax',
        max_age=7 * 24 * 60 * 60
    )

class RegisterOrgView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = RegisterOrgSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data
        result = register_organization(
            org_name=data['organization_name'],
            owner_email=data['owner_email'],
            password=data['password'],
            first_name=data.get('first_name', ''),
            last_name=data.get('last_name', '')
        )

        response = Response({
            'detail': 'Organization registered successfully.',
            'access': result['access'],
            'user': UserSerializer(result['user']).data,
            'membership': OrgMembershipSerializer(result['membership']).data
        }, status=status.HTTP_201_CREATED)

        set_refresh_cookie(response, result['refresh'])
        return response

class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = authenticate(
            username=serializer.validated_data['email'],
            password=serializer.validated_data['password']
        )
        if not user or not user.is_active:
            return Response({'detail': 'Invalid credentials or inactive account.'}, status=status.HTTP_401_UNAUTHORIZED)

        refresh = RefreshToken.for_user(user)
        memberships = OrgMembership.objects.filter(user=user)

        response = Response({
            'access': str(refresh.access_token),
            'user': UserSerializer(user).data,
            'memberships': OrgMembershipSerializer(memberships, many=True).data
        })
        set_refresh_cookie(response, str(refresh))
        return response

class RefreshTokenView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        refresh_token_str = request.COOKIES.get('refresh_token') or request.data.get('refresh')
        if not refresh_token_str:
            return Response({'detail': 'Refresh token missing.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            old_refresh = RefreshToken(refresh_token_str)
            old_refresh.blacklist()
            user = User.objects.get(id=old_refresh['user_id'])
            new_refresh = RefreshToken.for_user(user)

            response = Response({'access': str(new_refresh.access_token)})
            set_refresh_cookie(response, str(new_refresh))
            return response
        except TokenError:
            return Response({'detail': 'Invalid or expired refresh token.'}, status=status.HTTP_401_UNAUTHORIZED)

class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh_token_str = request.COOKIES.get('refresh_token')
        if refresh_token_str:
            try:
                RefreshToken(refresh_token_str).blacklist()
            except TokenError:
                pass
        response = Response({'detail': 'Successfully logged out.'})
        response.delete_cookie('refresh_token')
        return response

class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        memberships = OrgMembership.objects.filter(user=user)
        return Response({
            'user': UserSerializer(user).data,
            'memberships': OrgMembershipSerializer(memberships, many=True).data
        })

class InviteUserView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = InviteUserSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        org_id = request.headers.get('X-Organization-Id') or request.query_params.get('organization_id')
        membership = OrgMembership.objects.filter(user=request.user, organization_id=org_id).first()
        if not membership or (membership.role and membership.role.name not in ['Org Owner', 'Org Admin']):
            return Response({'detail': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)

        role = Role.objects.get(id=serializer.validated_data['role_id'], organization=membership.organization)
        invite = InviteToken.objects.create(
            email=serializer.validated_data['email'],
            organization=membership.organization,
            role=role,
            invited_by=request.user
        )

        # ponytail: console email log for dev invite delivery
        return Response({
            'detail': 'Invite link generated.',
            'invite_token': invite.token,
            'email': invite.email
        }, status=status.HTTP_201_CREATED)

class AcceptInviteView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = AcceptInviteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        from django.utils import timezone as tz
        invite = InviteToken.objects.filter(
            token=serializer.validated_data['token'],
            is_used=False,
            expires_at__gt=tz.now()
        ).first()
        if not invite:
            return Response({'detail': 'Invalid or expired invite token.'}, status=status.HTTP_400_BAD_REQUEST)

        user, created = User.objects.get_or_create(
            email=invite.email,
            defaults={
                'first_name': serializer.validated_data.get('first_name', ''),
                'last_name': serializer.validated_data.get('last_name', '')
            }
        )
        user.set_password(serializer.validated_data['password'])
        user.save()

        OrgMembership.objects.get_or_create(
            user=user,
            organization=invite.organization,
            defaults={'role': invite.role}
        )

        invite.is_used = True
        invite.save()

        refresh = RefreshToken.for_user(user)
        response = Response({
            'detail': 'Invite accepted successfully.',
            'access': str(refresh.access_token),
            'user': UserSerializer(user).data
        })
        set_refresh_cookie(response, str(refresh))
        return response

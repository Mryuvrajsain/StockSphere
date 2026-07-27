import os
from rest_framework.authentication import BaseAuthentication
from django.contrib.auth.models import AnonymousUser


class ServiceUser(AnonymousUser):
    """Synthetic user for authenticated service-to-service calls."""
    is_superuser = True
    is_active = True

    @property
    def is_authenticated(self):
        return True


class ServiceKeyAuthentication(BaseAuthentication):
    """Authenticates internal services via X-Service-Key header."""

    def authenticate(self, request):
        key = request.headers.get('X-Service-Key')
        if not key:
            return None
        expected = os.environ.get('SERVICE_API_KEY', '')
        if not expected or key != expected:
            return None
        return (ServiceUser(), None)

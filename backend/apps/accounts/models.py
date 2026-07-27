from django.db import models
from django.utils import timezone
from datetime import timedelta
import uuid

def default_invite_expiry():
    return timezone.now() + timedelta(days=7)

class InviteToken(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField()
    organization = models.ForeignKey('organizations.Organization', on_delete=models.CASCADE)
    role = models.ForeignKey('roles.Role', on_delete=models.CASCADE)
    token = models.CharField(max_length=255, unique=True, default=uuid.uuid4)
    invited_by = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True)
    is_used = models.BooleanField(default=False)
    expires_at = models.DateTimeField(default=default_invite_expiry)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Invite for {self.email} to {self.organization.name}"

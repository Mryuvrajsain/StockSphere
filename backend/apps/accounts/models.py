from django.db import models
import uuid

class InviteToken(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField()
    organization = models.ForeignKey('organizations.Organization', on_delete=models.CASCADE)
    role = models.ForeignKey('roles.Role', on_delete=models.CASCADE)
    token = models.CharField(max_length=255, unique=True, default=uuid.uuid4)
    invited_by = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True)
    is_used = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Invite for {self.email} to {self.organization.name}"

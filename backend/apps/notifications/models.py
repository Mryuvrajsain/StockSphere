from django.db import models
from apps.common.models import OrgScopedModel

class Notification(OrgScopedModel):
    user = models.ForeignKey('users.User', on_delete=models.CASCADE, related_name='notifications')
    notification_type = models.CharField(max_length=50) # e.g. 'low_stock', 'po_approved', 'rma_requested'
    title = models.CharField(max_length=255)
    message = models.TextField()
    read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"[{self.notification_type}] {self.title} for {self.user.email}"

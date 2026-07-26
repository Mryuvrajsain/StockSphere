from django.db import models
from apps.common.models import OrgScopedModel

class Location(OrgScopedModel):
    LOCATION_TYPE_CHOICES = [
        ('store', 'Store'),
        ('warehouse', 'Warehouse'),
    ]

    name = models.CharField(max_length=255)
    code = models.CharField(max_length=50)
    location_type = models.CharField(max_length=20, choices=LOCATION_TYPE_CHOICES, default='store')
    address = models.TextField(blank=True, default='')
    is_active = models.BooleanField(default=True)

    class Meta:
        unique_together = ('organization', 'code')
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.get_location_type_display()})"

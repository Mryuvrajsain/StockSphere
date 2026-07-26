from django.db import models
from apps.common.models import OrgScopedModel

class Partner(OrgScopedModel):
    PARTNER_TYPE_CHOICES = [
        ('supplier', 'Supplier'),
        ('customer', 'Customer'),
    ]

    name = models.CharField(max_length=255)
    partner_type = models.CharField(max_length=20, choices=PARTNER_TYPE_CHOICES)
    email = models.EmailField(blank=True, default='')
    phone = models.CharField(max_length=50, blank=True, default='')
    address = models.TextField(blank=True, default='')
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.get_partner_type_display()})"

from django.db import models
from apps.common.models import OrgScopedModel

class RMA(OrgScopedModel):
    STATUS_CHOICES = [
        ('requested', 'Requested'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('item_received', 'Item Received'),
        ('inspected', 'Inspected'),
        ('resolved', 'Resolved'),
        ('closed', 'Closed'),
    ]

    RESOLUTION_CHOICES = [
        ('refund', 'Refund'),
        ('replace', 'Replace'),
        ('repair', 'Repair'),
        ('reject', 'Reject Claim'),
    ]

    RESTOCK_CONDITION_CHOICES = [
        ('restockable', 'Restockable'),
        ('scrap', 'Scrap / Damaged'),
    ]

    rma_number = models.CharField(max_length=100)
    origin_order = models.ForeignKey('orders.Order', on_delete=models.RESTRICT, related_name='rmas')
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='requested')
    resolution = models.CharField(max_length=30, choices=RESOLUTION_CHOICES, null=True, blank=True)
    restock_condition = models.CharField(max_length=30, choices=RESTOCK_CONDITION_CHOICES, null=True, blank=True)
    notes = models.TextField(blank=True, default='')
    created_by = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True)

    class Meta:
        unique_together = ('organization', 'rma_number')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.rma_number} (Order: {self.origin_order.order_number})"

class RMALine(models.Model):
    rma = models.ForeignKey(RMA, on_delete=models.CASCADE, related_name='lines')
    product_variant = models.ForeignKey('catalog.ProductVariant', on_delete=models.RESTRICT)
    quantity = models.PositiveIntegerField()
    reason = models.CharField(max_length=255, blank=True, default='')

    def __str__(self):
        return f"{self.rma.rma_number} - {self.product_variant.sku} x {self.quantity}"

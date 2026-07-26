from django.db import models
from apps.common.models import OrgScopedModel

class StockTransfer(OrgScopedModel):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('in_transit', 'In Transit'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    transfer_number = models.CharField(max_length=100)
    from_location = models.ForeignKey('locations.Location', on_delete=models.RESTRICT, related_name='outgoing_transfers')
    to_location = models.ForeignKey('locations.Location', on_delete=models.RESTRICT, related_name='incoming_transfers')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    notes = models.TextField(blank=True, default='')
    created_by = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True)

    class Meta:
        unique_together = ('organization', 'transfer_number')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.transfer_number} ({self.from_location.name} -> {self.to_location.name})"

class StockTransferLine(models.Model):
    transfer = models.ForeignKey(StockTransfer, on_delete=models.CASCADE, related_name='lines')
    product_variant = models.ForeignKey('catalog.ProductVariant', on_delete=models.RESTRICT)
    quantity = models.PositiveIntegerField()

class StockAdjustment(OrgScopedModel):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
    ]

    REASON_CHOICES = [
        ('damage', 'Damaged Stock'),
        ('spoilage', 'Spoilage / Expired'),
        ('audit_discrepancy', 'Audit Discrepancy'),
        ('found_stock', 'Found Stock'),
        ('other', 'Other'),
    ]

    adjustment_number = models.CharField(max_length=100)
    location = models.ForeignKey('locations.Location', on_delete=models.RESTRICT, related_name='adjustments')
    reason = models.CharField(max_length=50, choices=REASON_CHOICES)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    notes = models.TextField(blank=True, default='')
    created_by = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True)

    class Meta:
        unique_together = ('organization', 'adjustment_number')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.adjustment_number} at {self.location.name}"

class StockAdjustmentLine(models.Model):
    adjustment = models.ForeignKey(StockAdjustment, on_delete=models.CASCADE, related_name='lines')
    product_variant = models.ForeignKey('catalog.ProductVariant', on_delete=models.RESTRICT)
    quantity_delta = models.IntegerField()

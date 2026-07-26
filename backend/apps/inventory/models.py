from django.db import models
from apps.common.models import OrgScopedModel

class StockItem(OrgScopedModel):
    product_variant = models.ForeignKey('catalog.ProductVariant', on_delete=models.CASCADE, related_name='stock_items')
    location = models.ForeignKey('locations.Location', on_delete=models.CASCADE, related_name='stock_items')
    quantity_on_hand = models.IntegerField(default=0)
    quantity_reserved = models.IntegerField(default=0)

    class Meta:
        unique_together = ('product_variant', 'location')
        ordering = ['location', 'product_variant']

    def __str__(self):
        return f"{self.product_variant.sku} at {self.location.name}: {self.quantity_on_hand} (Avail: {self.quantity_available})"

    @property
    def quantity_available(self):
        return self.quantity_on_hand - self.quantity_reserved

class StockLedgerEntry(OrgScopedModel):
    REASON_CHOICES = [
        ('initial_load', 'Initial Stock Load'),
        ('po_receive', 'PO Receive'),
        ('so_ship', 'Sales Order Ship'),
        ('transfer_in', 'Transfer In'),
        ('transfer_out', 'Transfer Out'),
        ('adjustment', 'Manual Adjustment'),
        ('rma_restock', 'RMA Restock'),
    ]

    stock_item = models.ForeignKey(StockItem, on_delete=models.CASCADE, related_name='ledger_entries')
    delta = models.IntegerField()
    quantity_after = models.IntegerField()
    reason = models.CharField(max_length=50, choices=REASON_CHOICES)
    ref_order_id = models.CharField(max_length=255, blank=True, default='')
    created_by = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.stock_item.product_variant.sku} [{self.reason}] delta: {self.delta} -> new: {self.quantity_after}"

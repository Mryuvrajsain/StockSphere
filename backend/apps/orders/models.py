from django.db import models
from apps.common.models import OrgScopedModel

class Order(OrgScopedModel):
    ORDER_TYPE_CHOICES = [
        ('purchase', 'Purchase Order'),
        ('sale', 'Sales Order'),
    ]

    PO_STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('submitted', 'Submitted'),
        ('approved', 'Approved'),
        ('ordered', 'Ordered'),
        ('partially_received', 'Partially Received'),
        ('received', 'Received'),
        ('closed', 'Closed'),
        ('cancelled', 'Cancelled'),
    ]

    SO_STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('confirmed', 'Confirmed'),
        ('packed', 'Packed'),
        ('shipped', 'Shipped'),
        ('delivered', 'Delivered'),
        ('closed', 'Closed'),
        ('cancelled', 'Cancelled'),
        ('returned', 'Returned'),
    ]

    order_type = models.CharField(max_length=20, choices=ORDER_TYPE_CHOICES)
    order_number = models.CharField(max_length=100)
    partner = models.ForeignKey('partners.Partner', on_delete=models.RESTRICT, related_name='orders')
    location = models.ForeignKey('locations.Location', on_delete=models.RESTRICT, related_name='orders')
    status = models.CharField(max_length=30, default='draft')
    notes = models.TextField(blank=True, default='')
    created_by = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True, related_name='created_orders')

    class Meta:
        unique_together = ('organization', 'order_number')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.get_order_type_display()} {self.order_number} ({self.status})"

    @property
    def total_amount(self):
        return sum(line.total_price for line in self.lines.all())

class OrderLine(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='lines')
    product_variant = models.ForeignKey('catalog.ProductVariant', on_delete=models.RESTRICT, related_name='order_lines')
    quantity = models.PositiveIntegerField()
    processed_quantity = models.PositiveIntegerField(default=0) # received_qty for PO, shipped_qty for SO
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)

    def __str__(self):
        return f"{self.order.order_number} - {self.product_variant.sku} x {self.quantity}"

    @property
    def total_price(self):
        return self.quantity * self.unit_price

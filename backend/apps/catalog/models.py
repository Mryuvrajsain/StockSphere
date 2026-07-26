from django.db import models
from apps.common.models import OrgScopedModel

class Category(OrgScopedModel):
    name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255)
    parent = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='children')
    description = models.TextField(blank=True, default='')

    class Meta:
        unique_together = ('organization', 'slug')
        verbose_name_plural = 'Categories'
        ordering = ['name']

    def __str__(self):
        return self.name

from django.db.models.signals import post_save
from django.dispatch import receiver

class Product(OrgScopedModel):
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, blank=True, related_name='products')
    name = models.CharField(max_length=255)
    sku = models.CharField(max_length=100)
    barcode = models.CharField(max_length=100, blank=True, default='')
    unit = models.CharField(max_length=50, default='pcs')
    cost_price = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    selling_price = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    low_stock_threshold = models.PositiveIntegerField(default=10)
    is_active = models.BooleanField(default=True)
    description = models.TextField(blank=True, default='')

    class Meta:
        unique_together = ('organization', 'sku')
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.sku})"

@receiver(post_save, sender=Product)
def create_default_product_variant(sender, instance, created, **kwargs):
    if created and not instance.variants.exists():
        ProductVariant.objects.create(
            organization=instance.organization,
            product=instance,
            name="Default",
            sku=instance.sku
        )

class ProductVariant(OrgScopedModel):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='variants')
    name = models.CharField(max_length=255) # e.g. "Red / Large"
    sku = models.CharField(max_length=100)
    cost_price = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    selling_price = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        unique_together = ('organization', 'sku')

    def __str__(self):
        return f"{self.product.name} - {self.name} ({self.sku})"

    @property
    def effective_cost_price(self):
        return self.cost_price if self.cost_price is not None else self.product.cost_price

    @property
    def effective_selling_price(self):
        return self.selling_price if self.selling_price is not None else self.product.selling_price

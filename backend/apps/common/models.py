from django.db import models
import uuid

class TimeStampedModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True

class OrgScopedQuerySet(models.QuerySet):
    def for_org(self, organization):
        if organization is None:
            return self.none()
        return self.filter(organization=organization)

    def for_location(self, location):
        if location is None:
            return self
        if hasattr(self.model, 'location'):
            return self.filter(location=location)
        return self

class OrgScopedManager(models.Manager):
    def get_queryset(self):
        return OrgScopedQuerySet(self.model, using=self._db)

    def for_org(self, organization):
        return self.get_queryset().for_org(organization)

class OrgScopedModel(TimeStampedModel):
    organization = models.ForeignKey(
        'organizations.Organization',
        on_delete=models.CASCADE,
        related_name="%(class)s_set"
    )

    objects = OrgScopedManager()

    class Meta:
        abstract = True

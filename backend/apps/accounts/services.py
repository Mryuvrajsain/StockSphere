from django.utils.text import slugify
from django.db import transaction
from apps.organizations.models import Organization, OrgSettings
from apps.locations.models import Location
from apps.roles.services import seed_default_roles
from apps.users.models import User, OrgMembership
from rest_framework_simplejwt.tokens import RefreshToken
import uuid

@transaction.atomic
def register_organization(org_name, owner_email, password, first_name='', last_name=''):
    base_slug = slugify(org_name)
    slug = base_slug
    counter = 1
    while Organization.objects.filter(slug=slug).exists():
        slug = f"{base_slug}-{counter}"
        counter += 1

    org = Organization.objects.create(name=org_name, slug=slug)
    OrgSettings.objects.create(organization=org)
    
    default_store = Location.objects.create(
        organization=org,
        name="Main Store",
        code="MAIN",
        location_type="store"
    )

    roles = seed_default_roles(org)
    owner_role = roles['Org Owner']

    user, created = User.objects.get_or_create(
        email=owner_email,
        defaults={'first_name': first_name, 'last_name': last_name}
    )
    if created or password:
        user.set_password(password)
        user.first_name = first_name
        user.last_name = last_name
        user.save()

    membership = OrgMembership.objects.create(
        user=user,
        organization=org,
        role=owner_role
    )
    membership.locations.add(default_store)

    refresh = RefreshToken.for_user(user)
    return {
        "user": user,
        "organization": org,
        "membership": membership,
        "access": str(refresh.access_token),
        "refresh": str(refresh),
    }

from django.utils.text import slugify
from django.db import transaction
from apps.organizations.models import Organization, OrgSettings
from apps.locations.models import Location
from apps.roles.services import seed_default_roles
from apps.users.models import User, OrgMembership
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.exceptions import ValidationError
import uuid

@transaction.atomic
def register_organization(org_name, owner_email, password, first_name='', last_name=''):
    owner_email = User.objects.normalize_email(owner_email.strip())
    if User.objects.filter(email__iexact=owner_email).exists():
        raise ValidationError({'owner_email': 'An account with this email already exists.'})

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

    user = User.objects.create_user(
        email=owner_email,
        password=password,
        first_name=first_name,
        last_name=last_name,
    )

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

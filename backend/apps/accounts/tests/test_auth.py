import pytest
from rest_framework.test import APIClient
from apps.organizations.models import Organization
from apps.users.models import User, OrgMembership

@pytest.mark.django_db
def test_register_organization_and_seed_roles():
    client = APIClient()
    response = client.post('/api/v1/auth/register-org/', {
        'organization_name': 'Test Org',
        'owner_email': 'owner@test.com',
        'password': 'Password123!',
        'first_name': 'Test',
        'last_name': 'Owner'
    }, format='json')

    assert response.status_code == 201
    assert 'access' in response.data
    assert Organization.objects.filter(name='Test Org').exists()
    org = Organization.objects.get(name='Test Org')
    assert org.roles.filter(name='Org Owner').exists()
    assert org.roles.filter(name='Store Manager').exists()

    user = User.objects.get(email='owner@test.com')
    assert OrgMembership.objects.filter(user=user, organization=org).exists()

@pytest.mark.django_db
def test_login_success():
    client = APIClient()
    # Register first
    client.post('/api/v1/auth/register-org/', {
        'organization_name': 'Login Org',
        'owner_email': 'login@test.com',
        'password': 'Password123!',
    }, format='json')

    # Attempt login
    response = client.post('/api/v1/auth/login/', {
        'email': 'login@test.com',
        'password': 'Password123!'
    }, format='json')

    assert response.status_code == 200
    assert 'access' in response.data
    assert response.cookies.get('refresh_token') is not None


@pytest.mark.django_db
def test_register_org_cannot_reset_existing_account_password():
    client = APIClient()
    user = User.objects.create_user(email='owner@test.com', password='OriginalPassword123!')

    response = client.post('/api/v1/auth/register-org/', {
        'organization_name': 'Unauthorized Org',
        'owner_email': 'OWNER@test.com',
        'password': 'NewPassword123!',
    }, format='json')

    assert response.status_code == 400
    assert 'owner_email' in response.data['field_errors']
    user.refresh_from_db()
    assert user.check_password('OriginalPassword123!')
    assert not Organization.objects.filter(name='Unauthorized Org').exists()

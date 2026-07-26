import pytest
from rest_framework.test import APIClient
from apps.accounts.services import register_organization
from apps.users.models import User, OrgMembership

@pytest.mark.django_db
def test_rbac_permission_matrix():
    reg = register_organization('RBAC Org', 'owner@rbac.com', 'Pass123!')
    org = reg['organization']

    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {reg['access']}")

    # Owner can list locations
    res = client.get('/api/v1/locations/', HTTP_X_ORGANIZATION_ID=str(org.id))
    assert res.status_code == 200

    # Create a Viewer user
    viewer = User.objects.create_user(email='viewer@rbac.com', password='Pass123!')
    viewer_role = org.roles.get(name='Viewer / Auditor')
    OrgMembership.objects.create(user=viewer, organization=org, role=viewer_role)

    # Login as viewer
    v_login = client.post('/api/v1/auth/login/', {'email': 'viewer@rbac.com', 'password': 'Pass123!'}, format='json')
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {v_login.data['access']}")

    # Viewer can read locations
    v_res = client.get('/api/v1/locations/', HTTP_X_ORGANIZATION_ID=str(org.id))
    assert v_res.status_code == 200

    # Viewer CANNOT create location (locations:write required)
    create_res = client.post('/api/v1/locations/', {
        'name': 'New Store',
        'code': 'NEW1',
        'location_type': 'store'
    }, format='json', HTTP_X_ORGANIZATION_ID=str(org.id))
    assert create_res.status_code == 403

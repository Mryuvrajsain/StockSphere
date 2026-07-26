from apps.roles.models import Permission, Role

# Standard permissions definition
PERMISSIONS = [
    # Users & Roles
    ('users:read', 'Read Users & Roles', 'users'),
    ('users:write', 'Write Users & Roles', 'users'),
    ('users:approve', 'Approve/Manage Users', 'users'),

    # Stores / Locations
    ('locations:read', 'Read Locations', 'locations'),
    ('locations:write', 'Write Locations', 'locations'),

    # Catalog
    ('catalog:read', 'Read Catalog', 'catalog'),
    ('catalog:write', 'Write Catalog', 'catalog'),

    # Partners
    ('partners:read', 'Read Partners', 'partners'),
    ('partners:write', 'Write Partners', 'partners'),

    # Purchase Orders
    ('purchase_orders:read', 'Read Purchase Orders', 'orders'),
    ('purchase_orders:write', 'Write Purchase Orders', 'orders'),
    ('purchase_orders:approve', 'Approve Purchase Orders', 'orders'),

    # Sales Orders
    ('sales_orders:read', 'Read Sales Orders', 'orders'),
    ('sales_orders:write', 'Write Sales Orders', 'orders'),
    ('sales_orders:approve', 'Approve/Fulfill Sales Orders', 'orders'),

    # Stock Transfers
    ('transfers:read', 'Read Stock Transfers', 'inventory'),
    ('transfers:write', 'Write Stock Transfers', 'inventory'),
    ('transfers:approve', 'Approve Stock Transfers', 'inventory'),

    # Adjustments
    ('adjustments:read', 'Read Stock Adjustments', 'inventory'),
    ('adjustments:write', 'Write Stock Adjustments', 'inventory'),
    ('adjustments:approve', 'Approve Stock Adjustments', 'inventory'),

    # RMA
    ('rma:read', 'Read RMA', 'rma'),
    ('rma:write', 'Write RMA', 'rma'),
    ('rma:approve', 'Approve/Resolve RMA', 'rma'),

    # Reports & Audit
    ('reports:read', 'Read Reports & Dashboard', 'reports'),
    ('audit_logs:read', 'Read Audit Logs', 'audit'),
]

ROLE_MATRIX = {
    'Org Owner': [p[0] for p in PERMISSIONS],
    'Org Admin': [p[0] for p in PERMISSIONS if p[0] != 'organizations:delete'],
    'Store Manager': [
        'locations:read', 'catalog:read', 'catalog:write', 'partners:read', 'partners:write',
        'purchase_orders:read', 'purchase_orders:write', 'purchase_orders:approve',
        'sales_orders:read', 'sales_orders:write', 'sales_orders:approve',
        'transfers:read', 'transfers:write', 'transfers:approve',
        'adjustments:read', 'adjustments:write', 'adjustments:approve',
        'rma:read', 'rma:write', 'rma:approve', 'reports:read', 'users:read'
    ],
    'Purchase Staff': [
        'locations:read', 'catalog:read', 'partners:read', 'partners:write',
        'purchase_orders:read', 'purchase_orders:write', 'transfers:read', 'rma:read', 'reports:read'
    ],
    'Sales Staff': [
        'locations:read', 'catalog:read', 'partners:read', 'partners:write',
        'sales_orders:read', 'sales_orders:write', 'rma:read', 'rma:write', 'reports:read'
    ],
    'Inventory Staff': [
        'locations:read', 'catalog:read', 'partners:read', 'purchase_orders:read',
        'sales_orders:read', 'transfers:read', 'transfers:write',
        'adjustments:read', 'adjustments:write', 'rma:read', 'rma:write', 'reports:read'
    ],
    'Viewer / Auditor': [
        'users:read', 'locations:read', 'catalog:read', 'partners:read',
        'purchase_orders:read', 'sales_orders:read', 'transfers:read',
        'adjustments:read', 'rma:read', 'reports:read', 'audit_logs:read'
    ],
}

def ensure_system_permissions():
    perm_objs = {}
    for code, name, module in PERMISSIONS:
        perm, _ = Permission.objects.get_or_create(
            codename=code,
            defaults={'name': name, 'module': module}
        )
        perm_objs[code] = perm
    return perm_objs

def seed_default_roles(organization):
    perm_objs = ensure_system_permissions()
    roles = {}

    for role_name, perm_codes in ROLE_MATRIX.items():
        role, _ = Role.objects.get_or_create(
            organization=organization,
            name=role_name,
            defaults={'is_system_role': True}
        )
        assigned_perms = [perm_objs[code] for code in perm_codes if code in perm_objs]
        role.permissions.set(assigned_perms)
        roles[role_name] = role

    return roles

#!/usr/bin/env python
import os
import sys
import django

# Setup Django environment
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '../backend'))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.accounts.services import register_organization
from apps.organizations.models import Organization
from apps.locations.models import Location
from apps.users.models import User, OrgMembership
from apps.catalog.models import Category, Product, ProductVariant
from apps.partners.models import Partner
from apps.inventory.services import record_stock_movement
from apps.orders.services import create_order, transition_order_status
from apps.rma.services import create_rma, transition_rma_status
from apps.inventory_ops.services import process_transfer_status, process_adjustment_status
from apps.inventory_ops.models import StockTransfer, StockTransferLine

def seed_demo():
    print("=" * 60)
    print("SEEDING PORTFOLIO DEMO DATA")
    print("=" * 60)

    # 1. Register main demo organization
    org_name = "Acme Enterprise Solutions"
    owner_email = "owner@demo.com"
    password = "Password123!"

    if Organization.objects.filter(name=org_name).exists():
        print("Demo organization already exists. Re-seeding clean records...")
        Organization.objects.filter(name=org_name).delete()

    res = register_organization(
        org_name=org_name,
        owner_email=owner_email,
        password=password,
        first_name="Alex",
        last_name="Owner"
    )
    org = res['organization']
    owner = res['user']
    main_store = Location.objects.get(organization=org, code="MAIN")

    # 2. Create additional stores & warehouses
    downtown_store = Location.objects.create(
        organization=org, name="Downtown Flagship Store", code="STORE-DT", location_type="store", address="100 Retail Plaza, NY"
    )
    central_wh = Location.objects.create(
        organization=org, name="Central Distribution Hub", code="WH-CENTRAL", location_type="warehouse", address="500 Logistics Blvd, NJ"
    )

    # 3. Create staff users for roles
    roles = {r.name: r for r in org.roles.all()}

    staff_data = [
        ("manager@demo.com", "Sarah", "Manager", "Store Manager", [main_store, downtown_store]),
        ("purchase@demo.com", "Paul", "Buyer", "Purchase Staff", [main_store]),
        ("sales@demo.com", "Sam", "Seller", "Sales Staff", [downtown_store]),
        ("inventory@demo.com", "Irene", "Stock", "Inventory Staff", [central_wh]),
        ("auditor@demo.com", "Arthur", "Audit", "Viewer / Auditor", [main_store, downtown_store, central_wh]),
    ]

    for email, fn, ln, role_name, locs in staff_data:
        u, _ = User.objects.get_or_create(email=email, defaults={'first_name': fn, 'last_name': ln})
        u.set_password(password)
        u.save()
        mem, _ = OrgMembership.objects.get_or_create(user=u, organization=org, defaults={'role': roles[role_name]})
        mem.locations.set(locs)

    # 4. Create Catalog Categories
    cat_elec = Category.objects.create(organization=org, name="Electronics & Tech", slug="electronics")
    cat_office = Category.objects.create(organization=org, name="Office Furniture", slug="office-furniture")
    cat_hardware = Category.objects.create(organization=org, name="Industrial Hardware", slug="hardware")

    # 5. Create Catalog Products (~15 core items with auto-variants)
    products_list = [
        ("UltraWide 34-inch Monitor", "MON-34", cat_elec, "150.00", "299.99", 5),
        ("Ergonomic Wireless Keyboard", "KB-WL-01", cat_elec, "25.00", "59.99", 10),
        ("Precision Optical Mouse", "MS-OPT-02", cat_elec, "12.00", "29.99", 15),
        ("USB-C Multiport Docking Station", "DOCK-USB-C", cat_elec, "45.00", "99.99", 8),
        ("Noise-Canceling Wireless Headset", "HS-NC-03", cat_elec, "65.00", "149.99", 5),
        ("Executive Standing Desk", "DESK-STAND-EX", cat_office, "250.00", "599.99", 3),
        ("Mesh Ergonomic Office Chair", "CHR-MESH-01", cat_office, "85.00", "199.99", 4),
        ("Dual Monitor Steel Arm", "ARM-MON-2", cat_office, "30.00", "79.99", 10),
        ("LED Desk Task Lamp", "LAMP-LED-01", cat_office, "15.00", "39.99", 12),
        ("Heavy-Duty Metal Storage Shelf", "SHLF-MTL-05", cat_hardware, "75.00", "159.99", 6),
        ("Industrial Grade Cable Ties 1000pk", "CBL-TIE-1K", cat_hardware, "5.00", "14.99", 25),
        ("Thermal Label Printer", "PRN-THRM-01", cat_elec, "90.00", "189.99", 4),
        ("Cat6 Industrial Ethernet Cable 100ft", "ETH-C6-100", cat_hardware, "18.00", "39.99", 15),
        ("Smart Uninterruptible Power Supply 1500VA", "UPS-1500", cat_elec, "140.00", "289.99", 3),
        ("Anti-Static ESD Work Mat", "MAT-ESD-01", cat_hardware, "22.00", "49.99", 10),
    ]

    variants = []
    for name, sku, cat, cost, sell, thresh in products_list:
        p = Product.objects.create(
            organization=org, name=name, sku=sku, category=cat,
            cost_price=cost, selling_price=sell, low_stock_threshold=thresh
        )
        v = p.variants.first()
        if not v:
            v = ProductVariant.objects.create(organization=org, product=p, name="Standard", sku=sku)
        variants.append(v)

    # 6. Load initial inventory across stores
    for v in variants:
        record_stock_movement(org, v, main_store, delta=50, reason='initial_load', user=owner)
        record_stock_movement(org, v, downtown_store, delta=20, reason='initial_load', user=owner)
        record_stock_movement(org, v, central_wh, delta=100, reason='initial_load', user=owner)

    # 7. Create Partners (Suppliers & Customers)
    sup1 = Partner.objects.create(organization=org, partner_type='supplier', name='Global Components Inc', email='sales@globalcomp.com')
    sup2 = Partner.objects.create(organization=org, partner_type='supplier', name='Apex Office Supply Co', email='orders@apexoffice.com')
    cust1 = Partner.objects.create(organization=org, partner_type='customer', name='OmniTech Systems', email='procurement@omnitech.io')
    cust2 = Partner.objects.create(organization=org, partner_type='customer', name='Horizon Retailers', email='buyer@horizon.com')

    # 8. Create Purchase Orders across state machine graph
    po1 = create_order(org, 'purchase', sup1, main_store, [{'product_variant': variants[0], 'quantity': 20, 'unit_price': 150.00}], owner)
    transition_order_status(po1, 'submitted', owner)
    transition_order_status(po1, 'approved', owner)
    transition_order_status(po1, 'ordered', owner)
    transition_order_status(po1, 'received', owner) # Received PO -> writes ledger

    po2 = create_order(org, 'purchase', sup2, central_wh, [{'product_variant': variants[5], 'quantity': 10, 'unit_price': 250.00}], owner)
    transition_order_status(po2, 'submitted', owner)
    transition_order_status(po2, 'approved', owner) # Approved PO

    # 9. Create Sales Orders across state machine graph
    so1 = create_order(org, 'sale', cust1, downtown_store, [{'product_variant': variants[1], 'quantity': 5, 'unit_price': 59.99}], owner)
    transition_order_status(so1, 'confirmed', owner)
    transition_order_status(so1, 'packed', owner)
    transition_order_status(so1, 'shipped', owner)
    transition_order_status(so1, 'delivered', owner) # Delivered SO

    so2 = create_order(org, 'sale', cust2, main_store, [{'product_variant': variants[2], 'quantity': 8, 'unit_price': 29.99}], owner)
    transition_order_status(so2, 'confirmed', owner) # Confirmed SO (reserves stock)

    # 10. Create RMA linked to delivered SO
    rma1 = create_rma(org, so1, [{'product_variant': variants[1], 'quantity': 1, 'reason': 'Defective spacebar'}], notes='Customer request', user=owner)
    transition_rma_status(rma1, 'approved', owner)
    transition_rma_status(rma1, 'item_received', owner)
    transition_rma_status(rma1, 'inspected', owner)
    transition_rma_status(rma1, 'resolved', owner, resolution='refund', restock_condition='restockable')

    # 11. Create Stock Transfer
    st = StockTransfer.objects.create(organization=org, transfer_number='TR-00001', from_location=central_wh, to_location=downtown_store, created_by=owner)
    StockTransferLine.objects.create(transfer=st, product_variant=variants[3], quantity=15)
    process_transfer_status(st, 'completed', owner)

    print("\n" + "=" * 60)
    print("DEMO DATA SEEDED SUCCESSFULLY!")
    print("=" * 60)
    print("Organization: Acme Enterprise Solutions")
    print("\nDEMO USER CREDENTIALS (All passwords: Password123!):")
    print(f"  Org Owner:       owner@demo.com")
    print(f"  Store Manager:   manager@demo.com")
    print(f"  Purchase Staff:  purchase@demo.com")
    print(f"  Sales Staff:     sales@demo.com")
    print(f"  Inventory Staff: inventory@demo.com")
    print(f"  Auditor:         auditor@demo.com")
    print("=" * 60)

if __name__ == '__main__':
    seed_demo()

import os
import sys
import django
import random
from datetime import timedelta
from django.utils import timezone

# Setup Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.organizations.models import Organization, OrgSettings
from apps.locations.models import Location
from apps.users.models import User, OrgMembership
from apps.roles.services import seed_default_roles
from apps.catalog.models import Category, Product, ProductVariant
from apps.partners.models import Partner
from apps.inventory.models import StockItem, StockLedgerEntry
from apps.orders.models import Order, OrderLine

def seed_for_organization(org):
    print(f"--- Seeding 1 year dummy data for organization: {org.name} ({org.id}) ---")

    membership = OrgMembership.objects.filter(organization=org).first()
    user = membership.user if membership else User.objects.first()

    # 1. Setup Locations
    wh_main, _ = Location.objects.get_or_create(
        organization=org, code="WH-MAIN",
        defaults={'name': 'Main Warehouse', 'location_type': 'warehouse', 'address': '100 Industrial Parkway'}
    )
    store_dt, _ = Location.objects.get_or_create(
        organization=org, code="STORE-DT",
        defaults={'name': 'Downtown Store', 'location_type': 'store', 'address': '450 Main Street'}
    )
    wh_west, _ = Location.objects.get_or_create(
        organization=org, code="WH-WEST",
        defaults={'name': 'Westside Hub', 'location_type': 'warehouse', 'address': '800 West Tech Blvd'}
    )
    locations = [wh_main, store_dt, wh_west]

    if membership:
        membership.locations.add(*locations)

    # 2. Categories
    categories_data = [
        ("Electronics & Hardware", "electronics", "Computers, monitors, and peripherals"),
        ("Apparel & Gear", "apparel", "Workwear and safety gear"),
        ("Office Supplies & Furniture", "office", "Desks, chairs, and stationery"),
        ("Industrial Tools", "industrial", "Warehouse tools and equipment"),
    ]
    categories = []
    for name, slug, desc in categories_data:
        cat, _ = Category.objects.get_or_create(
            organization=org, slug=f"{slug}-{org.slug[:4]}",
            defaults={'name': name, 'description': desc}
        )
        categories.append(cat)

    # 3. Products & Variants
    products_data = [
        ("MacBook Pro M3 16-inch", f"MBP-M3-16-{org.slug[:4]}", 2100.00, 2499.00, 5, categories[0]),
        ("Dell UltraSharp 27 Monitor", f"DELL-U27-{org.slug[:4]}", 320.00, 450.00, 10, categories[0]),
        ("Wireless Ergonomic Mouse", f"LOGI-MX3-{org.slug[:4]}", 55.00, 99.00, 15, categories[0]),
        ("Mechanical Gaming Keyboard", f"KEY-MECH-{org.slug[:4]}", 60.00, 129.00, 12, categories[0]),
        ("USB-C Multiport Dock", f"DOCK-USBC-{org.slug[:4]}", 45.00, 89.00, 15, categories[0]),
        ("4K Web Camera UltraHD", f"CAM-4K-{org.slug[:4]}", 70.00, 139.00, 8, categories[0]),
        ("Portable SSD 2TB", f"SSD-2TB-{org.slug[:4]}", 110.00, 179.00, 10, categories[0]),
        ("Standing Desk Dual Motor", f"DESK-STAND-{org.slug[:4]}", 280.00, 499.00, 4, categories[2]),
        ("Ergonomic Mesh Chair", f"CHAIR-ERG-{org.slug[:4]}", 180.00, 349.00, 6, categories[2]),
        ("Noise Cancelling Headphones", f"HEAD-ANC-{org.slug[:4]}", 190.00, 329.00, 8, categories[0]),
        ("Heavy Duty Industrial Cart", f"CART-IND-{org.slug[:4]}", 150.00, 299.00, 3, categories[3]),
        ("Barcode Scanner Wireless", f"SCAN-BC-{org.slug[:4]}", 65.00, 119.00, 10, categories[3]),
        ("Thermal Label Printer", f"PRINT-LBL-{org.slug[:4]}", 120.00, 219.00, 5, categories[3]),
        ("Heavy Duty Shelving Unit", f"SHELF-IND-{org.slug[:4]}", 85.00, 169.00, 8, categories[3]),
        ("High-Vis Safety Vest", f"VEST-SAFE-{org.slug[:4]}", 12.00, 25.00, 25, categories[1]),
    ]

    variants = []
    for name, sku, cost, sell, threshold, cat in products_data:
        prod, created = Product.objects.get_or_create(
            organization=org, sku=sku,
            defaults={
                'name': name, 'cost_price': cost, 'selling_price': sell,
                'low_stock_threshold': threshold, 'category': cat
            }
        )
        variant = prod.variants.first()
        if not variant:
            variant = ProductVariant.objects.create(
                organization=org, product=prod, name="Default", sku=sku,
                cost_price=cost, selling_price=sell
            )
        variants.append(variant)

    # 4. Partners
    suppliers_data = [
        (f"Apex Logistics ({org.name})", f"apex@{org.slug}.com", "+1-800-555-0199"),
        (f"Global Components ({org.name})", f"global@{org.slug}.com", "+1-800-555-0244"),
        (f"TechDistributors ({org.name})", f"tech@{org.slug}.com", "+1-800-555-0388"),
    ]
    customers_data = [
        (f"Nexus Retail ({org.name})", f"nexus@{org.slug}.com", "+1-888-555-1100"),
        (f"Horizon Enterprises ({org.name})", f"horizon@{org.slug}.com", "+1-888-555-2200"),
        (f"Vanguard Solutions ({org.name})", f"vanguard@{org.slug}.com", "+1-888-555-3300"),
    ]

    suppliers = [Partner.objects.get_or_create(organization=org, name=n, partner_type='supplier', defaults={'email': e, 'phone': p})[0] for n, e, p in suppliers_data]
    customers = [Partner.objects.get_or_create(organization=org, name=n, partner_type='customer', defaults={'email': e, 'phone': p})[0] for n, e, p in customers_data]

    # 5. Stock Items
    stock_items_map = {}
    for var in variants:
        for loc in locations:
            si, _ = StockItem.objects.get_or_create(
                organization=org, product_variant=var, location=loc,
                defaults={'quantity_on_hand': 0, 'quantity_reserved': 0}
            )
            stock_items_map[(var.id, loc.id)] = si

    # 6. Historical timeline over past 365 days
    now = timezone.now()

    for week in range(52, -1, -1):
        week_date = now - timedelta(days=week * 7 + random.randint(0, 5))

        if week == 52:
            for (v_id, l_id), si in stock_items_map.items():
                initial_qty = random.randint(25, 60)
                si.quantity_on_hand += initial_qty
                si.save()

                entry = StockLedgerEntry.objects.create(
                    organization=org, stock_item=si, delta=initial_qty,
                    quantity_after=si.quantity_on_hand, reason='initial_load',
                    ref_order_id='INIT-STOCK', created_by=user
                )
                StockLedgerEntry.objects.filter(id=entry.id).update(created_at=week_date)

        # Weekly Purchase Order
        po_supplier = random.choice(suppliers)
        po_loc = random.choice(locations)
        po_num = f"PO-{random.randint(100000, 999999)}"
        po_status = 'received' if week > 1 else random.choice(['submitted', 'ordered', 'received'])

        if not Order.objects.filter(organization=org, order_number=po_num).exists():
            po = Order.objects.create(
                organization=org, order_type='purchase', order_number=po_num,
                partner=po_supplier, location=po_loc, status=po_status, created_by=user
            )
            Order.objects.filter(id=po.id).update(created_at=week_date)

            po_vars = random.sample(variants, k=random.randint(2, 4))
            for var in po_vars:
                qty = random.randint(10, 30)
                proc_qty = qty if po_status == 'received' else 0
                OrderLine.objects.create(
                    order=po, product_variant=var, quantity=qty,
                    processed_quantity=proc_qty, unit_price=var.effective_cost_price
                )

                if po_status == 'received':
                    si = stock_items_map[(var.id, po_loc.id)]
                    si.quantity_on_hand += qty
                    si.save()

                    entry = StockLedgerEntry.objects.create(
                        organization=org, stock_item=si, delta=qty,
                        quantity_after=si.quantity_on_hand, reason='po_receive',
                        ref_order_id=po_num, created_by=user
                    )
                    StockLedgerEntry.objects.filter(id=entry.id).update(created_at=week_date)

        # Weekly Sales Orders
        for _ in range(random.randint(1, 3)):
            so_cust = random.choice(customers)
            so_loc = random.choice(locations)
            so_num = f"SO-{random.randint(100000, 999999)}"
            so_status = 'delivered' if week > 1 else random.choice(['confirmed', 'shipped', 'delivered'])

            if not Order.objects.filter(organization=org, order_number=so_num).exists():
                so = Order.objects.create(
                    organization=org, order_type='sale', order_number=so_num,
                    partner=so_cust, location=so_loc, status=so_status, created_by=user
                )
                Order.objects.filter(id=so.id).update(created_at=week_date)

                so_vars = random.sample(variants, k=random.randint(1, 3))
                for var in so_vars:
                    qty = random.randint(1, 4)
                    proc_qty = qty if so_status in ['shipped', 'delivered'] else 0
                    OrderLine.objects.create(
                        order=so, product_variant=var, quantity=qty,
                        processed_quantity=proc_qty, unit_price=var.effective_selling_price
                    )

                    if so_status in ['shipped', 'delivered']:
                        si = stock_items_map[(var.id, so_loc.id)]
                        if si.quantity_on_hand >= qty:
                            si.quantity_on_hand -= qty
                        else:
                            si.quantity_on_hand = max(0, si.quantity_on_hand - qty)
                        si.save()

                        entry = StockLedgerEntry.objects.create(
                            organization=org, stock_item=si, delta=-qty,
                            quantity_after=si.quantity_on_hand, reason='so_ship',
                            ref_order_id=so_num, created_by=user
                        )
                        StockLedgerEntry.objects.filter(id=entry.id).update(created_at=week_date)

    print(f"Finished seeding organization: {org.name}")

def run_seed_all():
    print("Starting multi-org dummy data seeding over past 1 year...")
    orgs = Organization.objects.all()
    for org in orgs:
        seed_for_organization(org)
    print("ALL ORGANIZATIONS SEEDED SUCCESSFULLY!")

if __name__ == '__main__':
    run_seed_all()

import json
from decimal import Decimal

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.catalog.models import Category, Product, ProductVariant
from apps.inventory.models import StockLedgerEntry
from apps.inventory.services import record_stock_movement
from apps.locations.models import Location
from apps.orders.services import create_order, transition_order_status
from apps.organizations.models import Organization
from apps.partners.models import Partner
from apps.users.models import OrgMembership


class Command(BaseCommand):
    help = "Seed an existing organization from a JSON dummy-data file"

    def add_arguments(self, parser):
        parser.add_argument("--org-slug", required=True)
        parser.add_argument("--file", default=str(settings.BASE_DIR / "data" / "demo_inventory.json"))

    def handle(self, *args, **options):
        try:
            with open(options["file"], encoding="utf-8") as source:
                data = json.load(source)
        except (OSError, ValueError) as exc:
            raise CommandError(f"Could not read dummy-data file: {exc}") from exc

        marker = data["seed_id"]
        with transaction.atomic():
            try:
                org = Organization.objects.select_for_update().get(slug=options["org_slug"])
            except Organization.DoesNotExist as exc:
                raise CommandError(f"Organization '{options['org_slug']}' does not exist") from exc

            if StockLedgerEntry.objects.filter(organization=org, ref_order_id=marker).exists():
                self.stdout.write("Dummy data already seeded for this organization; no changes made.")
                return

            membership = OrgMembership.objects.filter(organization=org, role__name="Org Owner").select_related("user").first()
            if membership is None:
                raise CommandError("Organization has no owner membership")
            owner = membership.user

            locations = {}
            for item in data["locations"]:
                location, _ = Location.objects.get_or_create(
                    organization=org,
                    code=item["code"],
                    defaults={"name": item["name"], "location_type": item["type"]},
                )
                locations[item["code"]] = location

            categories = {}
            for item in data["categories"]:
                category, _ = Category.objects.get_or_create(
                    organization=org,
                    slug=item["slug"],
                    defaults={"name": item["name"]},
                )
                categories[item["slug"]] = category

            variants = {}
            prices = {}
            for item in data["products"]:
                product, _ = Product.objects.get_or_create(
                    organization=org,
                    sku=item["sku"],
                    defaults={
                        "name": item["name"],
                        "category": categories[item["category"]],
                        "cost_price": Decimal(item["cost"]),
                        "selling_price": Decimal(item["price"]),
                        "low_stock_threshold": item["threshold"],
                    },
                )
                variant, _ = ProductVariant.objects.get_or_create(
                    organization=org,
                    sku=item["sku"],
                    defaults={"product": product, "name": "Default"},
                )
                variants[item["sku"]] = variant
                prices[item["sku"]] = Decimal(item["price"])

                for code, quantity in item["stock"].items():
                    record_stock_movement(
                        org, variant, locations[code], int(quantity),
                        reason="initial_load", ref_order_id=marker, user=owner,
                    )

            partners = {}
            for item in data["partners"]:
                partner, _ = Partner.objects.get_or_create(
                    organization=org,
                    name=item["name"],
                    partner_type=item["type"],
                    defaults={"email": item.get("email", "")},
                )
                partners[item["name"]] = partner

            for item in data["orders"]:
                lines = [{
                    "product_variant": variants[line["sku"]],
                    "quantity": int(line["quantity"]),
                    "unit_price": prices[line["sku"]] if item["type"] == "sale" else variants[line["sku"]].effective_cost_price,
                } for line in item["lines"]]
                order = create_order(org, item["type"], partners[item["partner"]], locations[item["location"]], lines, owner)
                for status in item["workflow"]:
                    transition_order_status(order, status, owner)

        self.stdout.write(self.style.SUCCESS(
            f"Seeded {len(data['products'])} products, {len(data['partners'])} partners, "
            f"{len(data['orders'])} orders for {org.slug}."
        ))

from django.core.management.base import BaseCommand

from inventory.models import Category, Item, Location

CATEGORIES = [
    ("Produce", "produce", 10),
    ("Dairy", "dairy", 20),
    ("Grains", "grains", 30),
    ("Canned", "canned", 40),
    ("Frozen", "frozen", 50),
    ("Snacks", "snacks", 60),
    ("Personal care", "personal-care", 70),
    ("Household", "household", 80),
]

LOCATIONS = [
    ("Kitchen", "kitchen", 10),
    ("Pantry", "pantry", 20),
    ("Freezer", "freezer", 30),
    ("Bathroom", "bathroom", 40),
    ("Garage", "garage", 50),
]

SAMPLE_ITEMS = [
    {
        "name": "Bananas",
        "category": "produce",
        "location": "kitchen",
        "quantity": 6,
        "description": "Ripe bananas on the counter.",
    },
    {
        "name": "Canned black beans",
        "category": "canned",
        "location": "pantry",
        "quantity": 4,
        "description": "15 oz cans bought on sale.",
    },
    {
        "name": "Frozen mixed vegetables",
        "category": "frozen",
        "location": "freezer",
        "quantity": 2,
        "description": "Bags in the freezer.",
    },
    {
        "name": "Rolled oats",
        "category": "grains",
        "location": "pantry",
        "quantity": 1,
        "description": "Dry oats for breakfast or baking.",
    },
    {
        "name": "Toothpaste",
        "category": "personal-care",
        "location": "bathroom",
        "quantity": 3,
        "quantity_unit": "count",
        "description": "Extra tubes stored under the sink.",
    },
    {
        "name": "All-purpose flour",
        "category": "grains",
        "location": "pantry",
        "quantity": "5",
        "quantity_unit": "lb",
        "description": "A five-pound bag in the pantry.",
    },
]


class Command(BaseCommand):
    help = "Create starter categories, places, and a few sample items if they do not already exist."

    def handle(self, *args, **options):
        categories = _ensure(Category, CATEGORIES)
        locations = _ensure(Location, LOCATIONS)

        created_items = 0
        for sample in SAMPLE_ITEMS:
            _, created = Item.objects.get_or_create(
                name=sample["name"],
                defaults={
                    "category": categories[sample["category"]],
                    "location": locations[sample["location"]],
                    "quantity": sample["quantity"],
                    "quantity_unit": sample.get("quantity_unit", "count"),
                    "description": sample["description"],
                },
            )
            if created:
                created_items += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Seed complete. Categories: {len(categories)}. "
                f"Places: {len(locations)}. New items: {created_items}."
            )
        )


def _ensure(model, rows):
    records = {}
    for name, slug, sort_order in rows:
        record, _created = model.objects.get_or_create(
            slug=slug,
            defaults={"name": name, "sort_order": sort_order},
        )
        records[slug] = record
    return records

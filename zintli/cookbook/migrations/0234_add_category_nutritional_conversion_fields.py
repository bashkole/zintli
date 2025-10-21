# Generated migration for mobile app ingredient fields

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("cookbook", "0233_add_food_barcode_and_supplier_fields"),
    ]

    operations = [
        migrations.AddField(
            model_name="food",
            name="category",
            field=models.CharField(
                blank=True,
                help_text="Simple category: Vegetables, Meat, Dairy, Grains, Spices, Other",
                max_length=50,
                null=True
            ),
        ),
        migrations.AddField(
            model_name="food",
            name="nutritional_info",
            field=models.JSONField(
                blank=True,
                help_text="Nutritional values: {\"calories\": 100, \"protein\": 5, \"carbs\": 10, \"fat\": 2, \"fiber\": 1, \"sodium\": 50}",
                null=True
            ),
        ),
        migrations.AddField(
            model_name="food",
            name="unit_equivalency",
            field=models.JSONField(
                blank=True,
                help_text="Unit conversion: {\"base_quantity\": 1, \"base_unit\": \"unit\", \"equivalent_quantity\": 50, \"equivalent_unit\": \"g\"}",
                null=True
            ),
        ),
    ]

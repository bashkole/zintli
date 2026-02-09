# CSV Format Specifications

**Date**: December 5, 2025  
**Feature**: 001-django-admin-management  
**Purpose**: Define CSV file formats for bulk importing products and ingredients with nutritional data

## Overview

This document specifies the CSV file formats accepted by the Django admin bulk import feature. All CSV files must:
- Use UTF-8 encoding
- Include a header row with column names
- Use comma (`,`) as delimiter
- Quote text fields containing commas or newlines
- Have file size ≤ 10MB (~100,000 rows maximum)

## Products (Food Items) CSV Format

### File Specification

**File Extension**: `.csv`  
**MIME Type**: `text/csv`  
**Encoding**: `UTF-8`  
**Delimiter**: `,` (comma)  
**Header Row**: Required

### Column Definitions

#### Required Columns

| Column Name | Data Type | Max Length | Validation | Example |
|-------------|-----------|------------|------------|---------|
| `name` | Text | 128 chars | Must be unique per organization | "Organic Tomatoes" |

#### Optional Columns

| Column Name | Data Type | Max Length | Validation | Example |
|-------------|-----------|------------|------------|---------|
| `description` | Text | 1000 chars | None | "Fresh organic tomatoes from local farm" |
| `category` | Text | 50 chars | Must match existing categories | "Produce" |
| `preferred_unit` | Text | 32 chars | Must exist in Unit table | "kg" |

#### Nutritional Data Columns (Optional Group)

**Note**: If any nutritional column is provided, both `nutrition_amount` and `nutrition_unit` become **required**.

| Column Name | Data Type | Validation | Example | Notes |
|-------------|-----------|------------|---------|-------|
| `nutrition_amount` | Decimal | > 0 | "100" | Amount for nutritional values |
| `nutrition_unit` | Text | Must exist in Unit table | "g" | Unit for nutrition_amount |
| `calories` | Decimal | >= 0 | "18.5" | Calories (kcal) per nutrition_amount |
| `protein` | Decimal | >= 0 | "0.9" | Protein (g) per nutrition_amount |
| `carbs` | Decimal | >= 0 | "3.9" | Carbohydrates (g) per nutrition_amount |
| `fat` | Decimal | >= 0 | "0.2" | Fat (g) per nutrition_amount |
| `fiber` | Decimal | >= 0 | "1.2" | Fiber (g) per nutrition_amount (optional) |
| `sodium` | Decimal | >= 0 | "5.0" | Sodium (mg) per nutrition_amount (optional) |

### Example CSV

**Minimal (name only)**:
```csv
name
Organic Tomatoes
Fresh Basil
Extra Virgin Olive Oil
```

**With Description and Category**:
```csv
name,category,description,preferred_unit
Organic Tomatoes,Produce,Fresh organic tomatoes from local farm,kg
Fresh Basil,Herbs,Aromatic herb for Italian cuisine,bunch
Extra Virgin Olive Oil,Pantry,Cold-pressed olive oil from Greece,liter
```

**With Nutritional Data (per 100g)**:
```csv
name,category,preferred_unit,nutrition_amount,nutrition_unit,calories,protein,carbs,fat,fiber,sodium
Organic Tomatoes,Produce,kg,100,g,18,0.9,3.9,0.2,1.2,5
Fresh Basil,Herbs,bunch,100,g,23,3.2,2.7,0.6,1.6,4
Almonds,Nuts,kg,100,g,579,21.2,21.6,49.9,12.5,1
Whole Milk,Dairy,liter,100,ml,61,3.2,4.8,3.3,0,44
```

### Validation Rules

#### Row-Level Validation
1. **Duplicate Detection**:
   - If `name` exists for this organization: Skip with warning (unless `update_existing` flag set)
   - If `update_existing=True`: Update existing product with new values

2. **Category Validation**:
   - Must be one of: Produce, Meat, Seafood, Dairy, Grains, Pantry, Herbs, Spices, Beverages, Other
   - If invalid or blank: Defaults to "Other"

3. **Unit Validation**:
   - `preferred_unit` must exist in Unit table (e.g., kg, g, liter, ml, piece, bunch)
   - If blank: No preferred unit set (user selects at usage time)
   - If invalid: Error, row skipped

4. **Nutritional Validation**:
   - If any nutrition column provided, both `nutrition_amount` and `nutrition_unit` required
   - All values must be non-negative decimals
   - `nutrition_amount` must be > 0
   - Values will be normalized to per-100g/100ml standard using existing unit conversions

#### File-Level Validation
1. **Encoding**: Must be UTF-8 (will attempt to detect and convert common encodings)
2. **Size**: Maximum 10MB
3. **Rows**: Maximum 10,000 data rows (excluding header)
4. **Header**: Must contain at least the `name` column

### Error Handling

**Invalid Rows**: Skipped with detailed error in error report
**Warning Rows**: Processed with warnings (e.g., duplicates skipped)
**Critical Errors**: Entire import aborted (e.g., invalid file format, corrupted data)

**Error Report Format**:
```json
{
  "row": 5,
  "field": "preferred_unit",
  "error": "Unit 'kilos' does not exist. Valid units: kg, g, liter, ml, ...",
  "value": "kilos"
}
```

---

## Ingredients CSV Format

### File Specification

**File Extension**: `.csv`  
**MIME Type**: `text/csv`  
**Encoding**: `UTF-8`  
**Delimiter**: `,` (comma)  
**Header Row**: Required

### Column Definitions

#### Required Columns

| Column Name | Data Type | Validation | Example | Notes |
|-------------|-----------|------------|---------|-------|
| `food_name` | Text (128 chars) | Must exist in Food table or will be created | "Organic Tomatoes" | Product name |
| `amount` | Decimal | > 0 | "2.5" | Quantity |
| `unit` | Text (32 chars) | Must exist in Unit table | "kg" | Unit name |

#### Optional Columns

| Column Name | Data Type | Max Length | Validation | Example |
|-------------|-----------|------------|------------|---------|
| `note` | Text | 256 chars | None | "Diced, for sauce" |

### Example CSV

**Simple Ingredients**:
```csv
food_name,amount,unit
Organic Tomatoes,2,kg
Fresh Basil,0.5,bunch
Extra Virgin Olive Oil,0.25,liter
Garlic,3,clove
```

**With Notes**:
```csv
food_name,amount,unit,note
Organic Tomatoes,2,kg,Diced for sauce
Fresh Basil,0.5,bunch,Roughly chopped
Extra Virgin Olive Oil,0.25,liter,For sautéing
Garlic,3,clove,Minced
Salt,0.01,kg,To taste
```

### Validation Rules

#### Row-Level Validation
1. **Food Reference**:
   - If `food_name` exists in Food table: Use existing product
   - If not found: Create new Food entry with that name (category: "Other")

2. **Amount Validation**:
   - Must be positive decimal
   - Precision: up to 16 decimal places
   - Must be > 0

3. **Unit Validation**:
   - Must exist in Unit table
   - Common units: kg, g, liter, ml, piece, bunch, clove, cup, tablespoon, teaspoon
   - If invalid: Error, row skipped

4. **Duplicate Detection**:
   - If (food_name, organization) exists: Skip with warning (unless `update_existing` flag set)
   - If `update_existing=True`: Update existing ingredient

#### File-Level Validation
- Same as Products CSV (UTF-8, 10MB, 10,000 rows max)

### Error Handling

**Auto-Creation**: If `food_name` doesn't exist, creates Food with:
- `name` = food_name
- `category` = "Other"
- `description` = ""
- `space` = selected organization's default space

**Error Report**: Same format as Products CSV

---

## Nutritional Data Update CSV Format

### Purpose
Update nutritional information for existing products by name or ID.

### Column Definitions

| Column Name | Data Type | Validation | Example | Notes |
|-------------|-----------|------------|---------|-------|
| `food_name` or `food_id` | Text / UUID | Must exist | "Organic Tomatoes" / "123e4567-..." | Identifier |
| `nutrition_amount` | Decimal | > 0 | "100" | Amount for values (required) |
| `nutrition_unit` | Text | Must exist in Unit table | "g" | Unit (required) |
| `calories` | Decimal | >= 0 | "18" | Calories (kcal) |
| `protein` | Decimal | >= 0 | "0.9" | Protein (g) |
| `carbs` | Decimal | >= 0 | "3.9" | Carbohydrates (g) |
| `fat` | Decimal | >= 0 | "0.2" | Fat (g) |
| `fiber` | Decimal | >= 0 | "1.2" | Fiber (g) (optional) |
| `sodium` | Decimal | >= 0 | "5" | Sodium (mg) (optional) |

### Example CSV

```csv
food_name,nutrition_amount,nutrition_unit,calories,protein,carbs,fat,fiber,sodium
Organic Tomatoes,100,g,18,0.9,3.9,0.2,1.2,5
Fresh Basil,100,g,23,3.2,2.7,0.6,1.6,4
Extra Virgin Olive Oil,100,ml,884,0,0,100,0,2
```

### Validation Rules
- Product must exist (by name or ID)
- Will create new NutritionInformation record if none exists
- Will update existing NutritionInformation if one exists
- Values normalized to per-100g/100ml standard

---

## Import Options

### Upload Form Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `file` | File | Yes | CSV file to upload |
| `organization` | Dropdown | Yes | Target organization |
| `update_existing` | Checkbox | No | If checked, update existing products/ingredients with matching names |
| `dry_run` | Checkbox | No | If checked, validate only (do not save) |

### Processing Behavior

**Default (update_existing=False)**:
- New products: Created
- Existing products (same name): Skipped with warning
- Result: Safe import, no accidental overwrites

**With update_existing=True**:
- New products: Created
- Existing products: Updated with new values
- Result: Upsert behavior

**With dry_run=True**:
- Validate all rows
- Generate error report
- Do not save any changes
- Useful for testing CSV before committing

---

## Best Practices

### Data Preparation
1. **Export Template**: Download empty CSV template from admin interface
2. **Validate Locally**: Use spreadsheet software to check data types
3. **Test with Dry Run**: Upload with `dry_run=True` first
4. **Small Batches**: Start with 100 rows, then scale up

### Handling Errors
1. **Download Error Report**: CSV with failed rows and error messages
2. **Fix Issues**: Correct data based on error messages
3. **Re-upload**: Upload corrected CSV (only failed rows)
4. **Iterate**: Repeat until all rows imported

### Performance Tips
1. **Chunking**: Break large files (>5,000 rows) into multiple uploads
2. **Off-Peak**: Schedule imports during low-traffic times
3. **Progress Monitoring**: Check import status page for long-running imports

### Rollback Safety
- Always verify import results before 24-hour rollback window expires
- Use `dry_run` for validation before committing
- Keep original CSV files for re-import if needed

---

## Common Validation Errors

| Error Message | Cause | Solution |
|---------------|-------|----------|
| "Unit 'X' does not exist" | Invalid unit name | Check Unit table for valid units (kg, g, liter, etc.) |
| "Name exceeds max length" | Product name > 128 chars | Shorten name or abbreviate |
| "nutrition_amount required when nutrition columns present" | Provided calories but no amount | Add nutrition_amount and nutrition_unit columns |
| "Amount must be positive" | Zero or negative amount | Correct amount to positive number |
| "Category 'X' is invalid" | Typo in category | Use valid category or leave blank for "Other" |
| "Duplicate name: 'X'" | Product already exists | Remove row, or enable update_existing flag |
| "Invalid decimal format" | Non-numeric value in decimal field | Fix value (e.g., "abc" → "12.5") |
| "File encoding not UTF-8" | CSV saved in different encoding | Save as UTF-8 in Excel/Sheets |

---

## Character Encoding Notes

### Excel
**Problem**: Excel defaults to ANSI/Windows-1252 encoding
**Solution**:
1. Open CSV in Notepad (Windows) or TextEdit (Mac)
2. Save As → Encoding: UTF-8
3. Upload the UTF-8 version

### Google Sheets
**Problem**: Usually exports as UTF-8 by default
**Solution**: File → Download → CSV should work

### LibreOffice Calc
**Problem**: Prompts for encoding on save
**Solution**: Select "UTF-8" when saving as CSV

---

## Sample Data

Sample CSV files available for download:
- `sample_products_minimal.csv` - Basic product data
- `sample_products_with_nutrition.csv` - Full nutritional data
- `sample_ingredients.csv` - Recipe ingredients
- `sample_nutrition_update.csv` - Update nutritional data

Location: Django admin → CSV Import → Download Sample Files

---

## API Integration (Future)

Currently, CSV uploads are only available through Django admin UI. Future API endpoints:

```
POST /api/admin/products/import/
POST /api/admin/ingredients/import/
GET /api/admin/imports/{id}/status/
POST /api/admin/imports/{id}/rollback/
```

See separate API documentation when available.


# Django Admin User Guide

**Feature**: 001-django-admin-management  
**Created**: December 5, 2025  
**Version**: 1.0

## Overview

This guide explains how to use the Django admin interface to manage organizations, users, permissions, and bulk data import for the Zintli platform.

## Accessing Django Admin

**URL**: http://localhost:18080/admin/  
**Production URL**: https://zintli.app/admin/

**Login Requirements**:
- Superuser or staff account
- Platform administrator credentials

## Organization Management

### Creating Organizations

1. Navigate to **Organizations** in the sidebar
2. Click **Add Organization**
3. Fill in:
   - **Name**: Organization name (required, must be unique)
   - **Description**: Optional description
   - **Active**: Check to activate organization
4. Click **Save**

### Viewing Organizations

- List shows: Name, Active Status, Created Date, User Count
- Use search box to find organizations by name or description
- Filter by active/inactive status using sidebar filter
- Click organization name to view/edit details

### Managing Organization Status

1. Open organization detail page
2. Uncheck **Active** to deactivate
3. Click **Save**
4. Deactivated organizations: users cannot log in

### Deleting Organizations

⚠️ **Warning**: Deleting an organization will delete all related data (users, spaces, products, recipes)

1. Select organization(s) using checkboxes
2. Choose "Delete selected organizations" from action dropdown
3. Click **Go**
4. Review cascade warning
5. Confirm deletion

---

## User Management

### Creating Users

1. Navigate to **Users** in the sidebar
2. Click **Add User**
3. Fill in:
   - **Username**: Unique username (required)
   - **Email**: User's email address (required)
   - **First Name**: User's first name
   - **Last Name**: User's last name
4. Click **Save and continue editing**
5. **Password Reset Email**: Automatically sent to user's email
   - User receives secure link to set their own password
   - Link expires in 72 hours

### Assigning Users to Organizations

1. Open user detail page
2. Scroll to **User spaces** section (inline)
3. View user's space/organization assignments
4. To change organization:
   - Access **User spaces** admin directly
   - Create new UserSpace record
   - Link user to different space/organization

### Assigning Roles to Users

1. Open user detail page
2. Scroll to **Groups** section
3. Select groups/roles from available list
4. Use arrow buttons to assign/remove groups
5. Click **Save**
6. User immediately gains/loses permissions

### Deactivating Users

1. Open user detail page
2. Uncheck **Active** checkbox
3. Click **Save**
4. Deactivated user cannot log in

---

## Permission & Role Management

### Creating Custom Roles

1. Navigate to **Groups** in the sidebar
2. Click **Add Group**
3. Fill in:
   - **Name**: Descriptive role name (e.g., "Procurement Managers")
4. Select permissions:
   - Use filter box to search permissions
   - Select relevant permissions
   - Use arrow buttons to assign
5. Click **Save**

### Common Role Templates

**Procurement Manager**:
- cookbook | food | Can view food
- cookbook | food | Can add food
- cookbook | food | Can change food
- cookbook | ingredient | Can view ingredient
- cookbook | ingredient | Can add ingredient

**Location Manager**:
- cookbook | recipe | Can view recipe
- cookbook | recipe | Can add recipe
- cookbook | meal plan | Can view meal plan
- cookbook | shopping list entry | Can view shopping list entry

**Operations Manager**:
- All permissions for recipes, food, ingredients, orders, reports

### Viewing Role Assignments

1. Navigate to **Groups**
2. List shows: Role Name, User Count, Permission Count
3. Click role name to view details
4. See all assigned permissions and users

### Deleting Roles

⚠️ **Warning**: Check if users are assigned before deleting

1. Select group(s) using checkboxes
2. Choose "Delete selected groups"
3. System warns if users are assigned
4. Confirm deletion

---

## CSV Bulk Upload

### Uploading Products

1. Navigate to **Food** in the sidebar
2. Click **Import** button (top-right)
3. Select organization from dropdown
4. Choose CSV file
5. Options:
   - **Update existing**: Check to update products with matching names
   - **Dry run**: Check to validate without saving
6. Click **Submit**
7. Review import preview
8. Click **Confirm import** to proceed

### CSV Format for Products

**Required Column**:
- `name`: Product name

**Optional Columns**:
- `description`: Product description
- `category`: Product category

**Nutritional Columns** (all or none):
- `nutrition_amount`: Amount (e.g., 100)
- `nutrition_unit`: Unit (e.g., g)
- `calories`: Calories (kcal)
- `protein`: Protein (g)
- `carbs`: Carbohydrates (g)
- `fat`: Fat (g)
- `fiber`: Fiber (g) - optional
- `sodium`: Sodium (mg) - optional

**Example**:
```csv
name,description,nutrition_amount,nutrition_unit,calories,protein,carbs,fat
Tomatoes,Fresh red tomatoes,100,g,18,0.9,3.9,0.2
Chicken Breast,Boneless skinless,100,g,165,31,0,3.6
```

### Uploading Ingredients

1. Navigate to **Ingredients** in the sidebar
2. Click **Import** button
3. Follow same process as products
4. CSV format:
   - `food_name`: Product name (required)
   - `amount`: Quantity (required)
   - `unit`: Unit name (required)
   - `note`: Additional notes (optional)

### Viewing Import History

1. Navigate to **CSV Upload Logs** in the sidebar
2. View all past imports with:
   - File name
   - Upload type (Product/Ingredient)
   - Organization
   - Status
   - Statistics (success/failed/warnings)
   - Rollback availability

### Rolling Back Imports

⚠️ **Available for 24 hours only after import**

1. Navigate to **CSV Upload Logs**
2. Select import(s) to rollback
3. Choose "Rollback selected CSV imports" from actions
4. Click **Go**
5. Confirm rollback
6. All changes from import are reversed

### Handling Import Errors

1. Review error report after import
2. Download error CSV with failed rows
3. Fix data based on error messages
4. Re-upload corrected CSV
5. Only failed rows need to be included

---

## Bulk Entry Forms

### Adding Multiple Products

1. Navigate to **Food** in the sidebar
2. Access **Bulk Add** URL: `/admin/cookbook/food/bulk-add/`
3. Fill in rows (5 shown initially)
4. Click **Add 5 More Rows** if needed
5. Include nutritional values inline (all per 100g)
6. Click **Save All Products**
7. Confirmation shows count of products added

### Adding Multiple Ingredients

1. Navigate to **Ingredients**  
2. Access **Bulk Add** URL: `/admin/cookbook/ingredient/bulk-add/`
3. Fill in: food name, amount, unit, notes
4. Products auto-created if they don't exist
5. Click **Save All Ingredients**

---

## Nutritional Value Management

### Adding Nutrition to Products

**Method 1: Via Product Detail**
1. Open product in Food admin
2. Scroll to **Nutrition information** inline
3. Click **Add another Nutrition information**
4. Fill in values (all per 100g standard):
   - Calories (kcal per 100g)
   - Protein (g per 100g)
   - Carbs (g per 100g)
   - Fat (g per 100g)
5. Click **Save**

**Method 2: Via CSV Import**
- Include nutritional columns in product CSV
- System normalizes to per-100g using unit equivalences
- See CSV Format above

**Method 3: Via Bulk Entry Form**
- Use bulk add form
- Fill in nutritional fields inline
- Values stored as per-100g

### Viewing Products with Nutrition Data

1. Navigate to **Food**
2. Use **Has Nutrition Data** filter (sidebar)
3. Select "Yes" to see only products with nutrition
4. Select "No" to see products missing nutrition

### Updating Nutritional Data

**Individual Update**:
1. Open product
2. Edit inline nutrition information
3. Save

**Bulk Update via CSV**:
1. Prepare CSV with `food_name` and nutrition columns
2. Enable **Update existing** checkbox
3. Import CSV
4. Existing products updated with new nutrition values

---

## Tips & Best Practices

### Data Import
- Always use **Dry run** first to validate CSV
- Start with small batches (100 rows) before large imports
- Keep original CSV files for reference
- Use **Update existing** carefully to avoid accidental overwrites

### User Onboarding
- Create organization first
- Then create users and assign to organization
- Assign appropriate roles immediately
- Verify password reset email configuration

### Performance
- Use bulk operations (CSV/forms) for large datasets
- Individual entry for 1-5 items
- CSV import for 100+ items
- Bulk forms for 5-20 items

### Data Quality
- Use consistent naming conventions
- Include descriptions for searchability
- Add nutritional data at import time
- Review import logs regularly

### Security
- Only grant admin access to trusted platform administrators
- Review user permissions regularly
- Monitor import logs for suspicious activity
- Use strong passwords for admin accounts

---

## Troubleshooting

### Import Fails
- **Check file encoding**: Must be UTF-8
- **Verify column names**: Match specifications exactly
- **Check required fields**: All required columns present
- **Validate data types**: Numbers in numeric fields

### Password Reset Email Not Sent
- Check email configuration in settings
- Verify EMAIL_BACKEND is configured
- Check Django logs for email errors
- Test with: `python manage.py sendtestemail admin@example.com`

### Organization Not Showing User Count
- Verify users are linked via UserSpace
- Check Space is linked to Organization
- Refresh admin page

### Cannot See Groups/Roles
- Verify Groups are registered in admin
- Check user has superuser or staff status
- Clear browser cache

---

## Support

For technical issues or questions:
- Check Django logs: `docker logs zintli_backend`
- Review [CSV Format Specifications](../specs/001-django-admin-management/contracts/csv-formats.md)
- See [Quick Start Guide](../specs/001-django-admin-management/quickstart.md)
- Contact platform administrator

## Changelog

**v1.0** - December 5, 2025
- Initial release
- Organization management
- User management with password reset
- Permission and role management
- CSV bulk upload with rollback
- Bulk entry forms
- Nutritional value management (per-100g standard)


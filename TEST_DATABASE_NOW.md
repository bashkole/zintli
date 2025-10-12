# Test Database Integration - NOW

## ✅ REAL DATABASE ENDPOINTS NOW ACTIVE!

Organizations and Suppliers now use REAL Django API endpoints:
- Organizations → Django Space API → PostgreSQL ✅
- Suppliers → Django Supermarket API → PostgreSQL ✅

## Quick Tests

### Test 1: Create Organization (NOW WORKS!)
```
1. App → Organizations → Create "My Restaurant"
2. Watch logs:
   🔨 Creating organization (Space) in database: My Restaurant
   🌐 API Request: POST http://217.154.113.94:18080/api/space/
   ✅ API Success: 201
   ✅ Organization created in database

3. Check database:
   docker-compose exec db psql -U djangouser -d djangodb -c "SELECT * FROM cookbook_space;"

4. Reload organizations list
   Expected: Shows "My Restaurant" ✅
```

### Test 2: Create Supplier (NOW WORKS!)
```
1. App → Suppliers → Create "Fresh Foods Co."
2. Watch logs:
   🔨 Creating supplier (Supermarket) in database: Fresh Foods Co.
   🌐 API Request: POST http://217.154.113.94:18080/api/supermarket/
   ✅ API Success: 201
   ✅ Supplier created in database

3. Check database:
   docker-compose exec db psql -U djangouser -d djangodb -c "SELECT * FROM cookbook_supermarket;"

4. Reload suppliers list
   Expected: Shows "Fresh Foods Co." ✅
```

### Test 3: Create Ingredient
```
1. App → Ingredients → Create "Flour"
2. Watch logs:
   🔨 Creating ingredient in database: Flour
   🌐 API Request: POST /api/food/
   ✅ Ingredient created in database

3. Check database:
   docker-compose exec db psql -U djangouser -d djangodb -c "SELECT * FROM cookbook_food;"
```

## Watch Logs

```bash
docker-compose logs -f backend | grep "🌐\|✅\|❌"
```

## What's Now Working with Database

✅ **Organizations** → `/api/space/` → PostgreSQL  
✅ **Suppliers** → `/api/supermarket/` → PostgreSQL  
✅ **Ingredients** → `/api/food/` → PostgreSQL  
✅ **Recipes** → `/api/recipe/` → PostgreSQL  
✅ **Shopping Lists** → `/api/shopping-list/` → PostgreSQL

## What You Should See

### Creating Organization
```
Console:
🔨 Creating organization (Space) in database: Test Org
🌐 API Request: POST http://217.154.113.94:18080/api/space/
📦 Request body: {"name":"Test Org","message":"Restaurant"}
✅ API Success: POST http://217.154.113.94:18080/api/space/
✅ Status: 201
✅ Organization created in database

App:
→ Success alert
→ Shows in organizations list
→ Persists across app restarts
```

### Creating Supplier
```
Console:
🔨 Creating supplier (Supermarket) in database: Fresh Foods
🌐 API Request: POST http://217.154.113.94:18080/api/supermarket/
✅ Supplier created in database

App:
→ Success alert
→ Shows in suppliers list
→ Available in ingredient dropdown
```

## Check Database Directly

```bash
# See all spaces (organizations)
docker-compose exec db psql -U djangouser -d djangodb -c "SELECT id, name, created_at FROM cookbook_space ORDER BY created_at DESC;"

# See all supermarkets (suppliers)
docker-compose exec db psql -U djangouser -d djangodb -c "SELECT id, name, description FROM cookbook_supermarket ORDER BY id DESC;"

# See all food (ingredients)
docker-compose exec db psql -U djangouser -d djangodb -c "SELECT id, name FROM cookbook_food ORDER BY id DESC LIMIT 10;"

# See all recipes
docker-compose exec db psql -U djangouser -d djangodb -c "SELECT id, name FROM cookbook_recipe ORDER BY id DESC LIMIT 10;"
```

## Verify Full Flow

### End-to-End Test
```
1. Login to app
2. Create organization "Test Restaurant"
3. Create supplier "Test Supplier"  
4. Create ingredient "Test Flour"
5. Create recipe "Test Pizza"
6. Create shopping list "Test List"

7. Check all in database:
   docker-compose exec db psql -U djangouser -d djangodb

Then run:
   SELECT 'Spaces', COUNT(*) FROM cookbook_space
   UNION SELECT 'Supermarkets', COUNT(*) FROM cookbook_supermarket
   UNION SELECT 'Food', COUNT(*) FROM cookbook_food
   UNION SELECT 'Recipes', COUNT(*) FROM cookbook_recipe
   UNION SELECT 'Shopping', COUNT(*) FROM cookbook_shoppinglist;

Expected: All counts > 0
```

---

**Status**: Real database endpoints active for Organizations and Suppliers ✅  
**Test**: Create organization and supplier now - should save to database!


# Switch App to Use Database Instead of AsyncStorage

## Current Situation

- App uses `backend.ts` → Saves to AsyncStorage (device only) ❌
- Need to use `backend-api.ts` → Saves to PostgreSQL (database) ✅

## Quick Fix - Switch All Screens

Run this command to switch ALL screens at once:

```bash
cd zintli-mobile

# Replace all imports
find app -name "*.tsx" -type f -exec sed -i "s|from '../src/services/backend'|from '../src/services/backend-api'|g" {} \;
find app -name "*.tsx" -type f -exec sed -i "s|from '../../src/services/backend'|from '../../src/services/backend-api'|g" {} \;
find app -name "*.tsx" -type f -exec sed -i "s|from '../../../src/services/backend'|from '../../../src/services/backend-api'|g" {} \;

echo "✅ All screens now use database-connected backend!"
```

## Manual Switch (One Screen at a Time)

### Step 1: Open screen file
Example: `app/create-ingredient.tsx`

### Step 2: Find the import
```typescript
import backendService from '../src/services/backend';
```

### Step 3: Change to:
```typescript
import backendService from '../src/services/backend-api';
```

### Step 4: Test
- Create ingredient
- Watch logs: `docker-compose logs -f backend | grep "🌐"`
- Verify data in database

## Screens to Migrate

### High Priority (Core Functionality)
- [ ] `app/create-ingredient.tsx`
- [ ] `app/edit-ingredient.tsx`
- [ ] `app/(tabs)/ingredients.tsx`
- [ ] `app/create-recipe.tsx`
- [ ] `app/recipe-detail.tsx`
- [ ] `app/(tabs)/recipes.tsx`
- [ ] `app/shopping-list-detail.tsx`
- [ ] `app/(tabs)/shopping.tsx`
- [ ] `app/create-shopping-list.tsx`

### Medium Priority
- [ ] `app/create-supplier.tsx`
- [ ] `app/edit-supplier.tsx`
- [ ] `app/(tabs)/suppliers.tsx`

### Low Priority (Can wait)
- [ ] `app/(tabs)/analytics.tsx`
- [ ] `app/region-tax-management.tsx`

## What Will Happen

### Before Switch
```
User creates ingredient
→ Saved to AsyncStorage
→ Shows in app
→ NOT in database ❌
→ Disappears on app restart
```

### After Switch
```
User creates ingredient
→ API call to Django
→ Saved to PostgreSQL
→ Shows in app
→ PERSISTS in database ✅
→ Available on all devices
```

## Verification

After switching, verify database persistence:

```bash
# Check ingredients in database
docker-compose exec db psql -U djangouser -d djangodb -c "SELECT id, name FROM cookbook_food ORDER BY id DESC LIMIT 10;"

# Check recipes in database  
docker-compose exec db psql -U djangouser -d djangodb -c "SELECT id, name FROM cookbook_recipe ORDER BY id DESC LIMIT 10;"

# Check shopping lists in database
docker-compose exec db psql -U djangouser -d djangodb -c "SELECT id, name FROM cookbook_shoppinglist ORDER BY id DESC LIMIT 10;"
```

## Rollback

If issues occur, revert imports back to `backend.ts`:

```bash
cd zintli-mobile

# Revert all imports
find app -name "*.tsx" -type f -exec sed -i "s|from '../src/services/backend-api'|from '../src/services/backend'|g" {} \;
find app -name "*.tsx" -type f -exec sed -i "s|from '../../src/services/backend-api'|from '../../src/services/backend'|g" {} \;
```

## Recommended Approach

1. **Test First**: Switch ONE screen (ingredients)
2. **Verify**: Create ingredient → Check database
3. **Confirm**: Data persists and loads
4. **Then**: Switch all other screens

---

**Command to switch all screens**:
```bash
cd zintli-mobile && find app -name "*.tsx" -type f -exec sed -i "s|'../src/services/backend'|'../src/services/backend-api'|g" {} \; && find app -name "*.tsx" -type f -exec sed -i "s|'../../src/services/backend'|'../../src/services/backend-api'|g" {} \;
```

---

**Status**: Ready to migrate ✅


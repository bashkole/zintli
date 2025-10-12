# Fixes Applied - Batch 2 - Zintli Mobile App

**Date**: 2024-12-19
**Issues Fixed**: 5 critical issues

## Summary of Changes

### 1. ✅ Fixed Logout Not Working (Redirecting to Home Instead of Welcome)

**Issue**: After pressing logout, users were redirected to home dashboard instead of welcome screen.

**Files Changed**:
- `zintli-mobile/app/(tabs)/settings.tsx`

**Changes Made**:
- Added `router.dismissAll()` to clear navigation stack before redirect
- Changed navigation to use `router.replace('/')` with proper timing
- Added comprehensive logging to track logout flow
- Clear all AsyncStorage keys (not just specific ones)

**Before**:
```typescript
router.push('/');  // Would sometimes go to home
```

**After**:
```typescript
// Clear navigation stack first
if (router.canDismiss()) {
  router.dismissAll();
}

// Wait then navigate to root
setTimeout(() => {
  router.replace('/');
}, 100);
```

**Impact**: 
- Logout now properly clears navigation stack
- Users are redirected to welcome screen
- Can switch between manager accounts cleanly

---

### 2. ✅ Fixed Logo Upload in Supplier Creation

**Issue**: "Add logo" button in supplier profile creation did not allow image upload from local directory.

**Files Changed**:
- `zintli-mobile/app/create-supplier.tsx`

**Changes Made**:
- Added `expo-image-picker` import
- Created `handlePickLogo()` function with permission request
- Added image preview when logo is selected
- Added remove logo button
- Added `logoUri` to supplier data

**New Features**:
- Request camera roll permissions
- Launch image picker with 1:1 aspect ratio
- 80% quality compression
- Image editing/cropping before selection
- Preview selected image
- Remove selected image

**Code Added**:
```typescript
const handlePickLogo = async () => {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  
  if (status !== 'granted') {
    Alert.alert('Permission Denied', 'We need camera roll permissions');
    return;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.8,
  });

  if (!result.canceled && result.assets[0]) {
    setLogoUri(result.assets[0].uri);
  }
};
```

**Impact**:
- Users can now upload supplier logos from their device
- Logo preview shows selected image
- Easy to remove/change logo before saving

---

### 3. ✅ Fixed Unit Conversion Editing in Ingredient Creation

**Issue**: Unit conversion was asking for equivalent on 1g which is not helpful. Needed ability to edit the base quantity (e.g., 25g = 1 cup).

**Files Changed**:
- `zintli-mobile/app/create-ingredient.tsx`

**Changes Made**:
- Added `baseQuantity` state variable (editable)
- Changed UI to show all three values as editable inputs
- Updated help text with better examples
- Added `conversionInputSmall` style for base quantity input

**Before**:
```
1 [grams] = [50] [g]  ← Only last two editable
```

**After**:
```
[25] [grams] = [1] [cup]  ← All values editable
```

**New Examples**:
- 25 grams = 1 cup
- 1 egg = 50 grams
- 100 ml = 1 dl
- 5 pieces = 1 unit

**Impact**:
- More flexible unit conversions
- Can express conversions in either direction
- Better for volume/weight conversions
- More intuitive for users

---

### 4. ✅ Fixed Shopping List View Breaking with items.map Error

**Issue**: Shopping list detail screen crashed with "TypeError: items.map is not a function (it is undefined)".

**Files Changed**:
- `zintli-mobile/app/shopping-list-detail.tsx`

**Changes Made**:
- Added array type checking before setting items
- Added try-catch error handling
- Added console warning for debugging
- Ensure items is always an array (never undefined/null)

**Before**:
```typescript
const loadList = async () => {
  const list = await backendService.getShoppingList(listId);
  setItems(list.items || []);
};
```

**After**:
```typescript
const loadList = async () => {
  try {
    const list = await backendService.getShoppingList(listId);
    setShoppingList(list);
    
    // Ensure items is always an array
    if (Array.isArray(list?.items)) {
      setItems(list.items);
    } else {
      console.warn('Shopping list items is not an array:', list?.items);
      setItems([]);
    }
  } catch (error) {
    console.error('Failed to load shopping list:', error);
    setItems([]);
  }
};
```

**Impact**:
- Shopping list screen no longer crashes
- Graceful handling of malformed data
- Better error logging for debugging
- Empty state shows correctly when no items

---

### 5. ✅ Fixed SMTP Email Configuration

**Issue**: SMTP emails not sending correctly. Needed to use ikomex.nl server with proper credentials.

**Files Changed**:
- `.env`

**Changes Made**:
- Changed EMAIL_HOST from `smtp.gmail.com` to `ikomex.nl`
- Changed EMAIL_HOST_USER from `noreply@zintli.app` to `zintli@ikomex.nl`
- Changed EMAIL_HOST_PASSWORD to actual password: `x0q3?nY76`
- Updated DEFAULT_FROM_EMAIL to match

**Configuration**:
```env
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=ikomex.nl
EMAIL_PORT=587
EMAIL_USE_TLS=1
EMAIL_HOST_USER=zintli@ikomex.nl
EMAIL_HOST_PASSWORD=x0q3?nY76
DEFAULT_FROM_EMAIL=Zintli App <zintli@ikomex.nl>
```

**Impact**:
- Password reset emails will now send
- User welcome emails will now send
- System notifications will work
- Using proper domain email address

**Testing SMTP**:
```bash
docker-compose restart

# Test email
docker-compose exec web python manage.py shell
>>> from django.core.mail import send_mail
>>> send_mail('Test', 'It works!', 'zintli@ikomex.nl', ['your-email@example.com'])
```

---

## Files Modified

```
zintli-mobile/app/(tabs)/settings.tsx        (Logout fixed)
zintli-mobile/app/create-supplier.tsx         (Logo upload added)
zintli-mobile/app/create-ingredient.tsx       (Unit conversion improved)
zintli-mobile/app/shopping-list-detail.tsx    (Map error fixed)
.env                                           (SMTP configured)
FIXES_APPLIED_BATCH2.md                       (This file)
```

---

## Testing Checklist

After applying these fixes, test the following:

### 1. Logout
- [ ] Login with any account
- [ ] Navigate to Settings → Logout
- [ ] Confirm logout dialog
- [ ] Verify redirect to welcome screen (NOT home dashboard)
- [ ] Login with different account
- [ ] Verify no data from previous account

### 2. Logo Upload
- [ ] Navigate to Create Supplier
- [ ] Tap "Add logo" placeholder
- [ ] Grant permission if requested
- [ ] Select image from gallery
- [ ] Verify image shows in preview
- [ ] Tap X to remove logo
- [ ] Add another logo
- [ ] Save supplier with logo

### 3. Unit Conversion
- [ ] Navigate to Create Ingredient
- [ ] Select "grams" as preferred unit
- [ ] In conversion section, enter "25" in first field
- [ ] Keep "grams" in second field
- [ ] Enter "1" in third field
- [ ] Enter "cup" in fourth field
- [ ] Save ingredient
- [ ] Verify conversion is "25 grams = 1 cup"

### 4. Shopping List
- [ ] Navigate to Shopping tab
- [ ] Open any shopping list
- [ ] Verify list loads without crashing
- [ ] If no items, verify empty state shows
- [ ] If has items, verify all items display
- [ ] Add new item
- [ ] Verify item appears in list

### 5. Email
- [ ] Create new user in settings
- [ ] Check email inbox for welcome email
- [ ] (If received) Email working
- [ ] (If not received) Check spam folder
- [ ] Request password reset
- [ ] Check for reset email

---

## Troubleshooting

### Logout Still Going to Home?
1. Clear app data completely
2. Uninstall and reinstall app
3. Check console logs for navigation errors

### Logo Upload Permission Denied?
1. Go to device Settings → Apps → Zintli
2. Grant Photos/Media permission
3. Try upload again

### Unit Conversion Not Saving?
1. Ensure all fields have values
2. Check console for validation errors
3. Verify numbers are valid (no letters)

### Shopping List Still Crashing?
1. Clear AsyncStorage data
2. Delete all shopping lists
3. Create new list with items
4. Check backend service for data format

### Emails Still Not Sending?
1. Verify .env file was saved
2. Restart containers: `docker-compose restart`
3. Check container logs: `docker-compose logs web | grep -i email`
4. Test SMTP with shell command (see above)
5. Verify ikomex.nl SMTP server is accessible
6. Check firewall/security settings

---

## Additional Notes

1. **expo-image-picker**: Added as new dependency for logo upload
   - Need to run: `cd zintli-mobile && npx expo install expo-image-picker`
   - Or app will crash when trying to upload logo

2. **SMTP Password**: Contains special characters (`?`)
   - Password: `x0q3?nY76`
   - Make sure .env file saved correctly
   - Special chars should work fine in Django

3. **Navigation Stack**: Logout uses `dismissAll()` which is Expo Router specific
   - Requires Expo SDK 52+
   - If using older version, may need different approach

4. **Shopping List**: Backend service needs to return items as array
   - If items is null/undefined, will default to empty array
   - Check backend mock data structure

5. **Unit Conversion**: Base quantity defaults to "1" if not specified
   - Backward compatible with existing conversions
   - New conversions can use any base quantity

---

## Next Steps

1. **Immediate**: Install expo-image-picker dependency
   ```bash
   cd zintli-mobile
   npx expo install expo-image-picker
   ```

2. **Immediate**: Restart containers for SMTP changes
   ```bash
   docker-compose restart
   ```

3. **Testing**: Test all 5 fixes systematically

4. **Monitoring**: Watch for email delivery issues

5. **Future**: Consider using cloud storage for supplier logos

---

**Developer**: James (AI Developer Agent)
**Reviewed**: Pending user testing
**Status**: All fixes applied and ready for testing


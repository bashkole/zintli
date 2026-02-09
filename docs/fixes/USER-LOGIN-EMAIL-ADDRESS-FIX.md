# User Login Issue Fix - Missing Email Address Records

**Date**: 2025-12-05  
**Issue**: User `yanko@kolevski.art` could not access the app despite resetting password  
**Status**: RESOLVED

## Problem Description

User `yanko@kolevski.art` was unable to log in to the application despite:
- Having an active account (`is_active = true`)
- Being assigned to a space (Guekos, space_id = 4)
- Having the admin group permissions
- Successfully resetting their password multiple times

## Root Cause

The user creation process was not creating the required `account_emailaddress` record that django-allauth needs for authentication. Even though the Django `auth_user` table had the user's email, django-allauth requires a separate record in the `account_emailaddress` table to authenticate users.

### Technical Details

1. **Django User Model**: Stores basic user information including email
2. **django-allauth**: Requires `account_emailaddress` records for email-based authentication
3. **User Creation Bug**: The `create_user` API endpoint and admin interface were not creating the `account_emailaddress` record

## Investigation Steps

1. Verified user exists in `auth_user` table with `is_active = true`
2. Confirmed user has active `UserSpace` assignment
3. Verified user has admin group permissions
4. Checked password reset tokens - multiple successful resets
5. **Found**: Missing `account_emailaddress` record

## Solution

### Immediate Fix (Database)

Created missing email address records for affected users:

```sql
INSERT INTO account_emailaddress (user_id, email, verified, "primary")
SELECT id, email, true, true
FROM auth_user
WHERE email IS NOT NULL AND email != ''
AND NOT EXISTS (SELECT 1 FROM account_emailaddress WHERE user_id = auth_user.id);
```

**Affected Users**:
- `yanko@kolevski.art` (user_id: 3)
- `admin@zintli.app` (user_id: 1)

### Code Fix (Permanent)

Updated two files to automatically create email address records for new users:

#### 1. API User Creation (`/cookbook/views/api.py`)

Added email address record creation in the `create_user` method:

```python
# Create email address record for django-allauth
from allauth.account.models import EmailAddress
EmailAddress.objects.create(
    user=user,
    email=email,
    verified=True,
    primary=True
)
```

#### 2. Admin User Creation (`/cookbook/admin.py`)

Added email address record creation in the `save_model` method:

```python
# Create email address record for django-allauth for new users
if not change and obj.email:
    from allauth.account.models import EmailAddress
    EmailAddress.objects.get_or_create(
        user=obj,
        email=obj.email,
        defaults={'verified': True, 'primary': True}
    )
```

## Verification

After the fix, all users now have the required records:

```
 id |       email        | username | is_active | verified | primary 
----+--------------------+----------+-----------+----------+---------
  1 | admin@zintli.app   | admin    | t         | t        | t
  3 | yanko@kolevski.art | yanko    | t         | t        | t
```

## Testing

The user `yanko@kolevski.art` should now be able to:
1. Log in with their current password
2. Reset their password if needed
3. Access the application normally

## Prevention

Future user creation through either:
- API endpoint (`POST /api/user/create_user/`)
- Django admin interface

Will automatically create the required `account_emailaddress` record.

## Related Configuration

The application has email verification disabled:
- `SOCIALACCOUNT_EMAIL_VERIFICATION = 'none'` in `settings.py`

However, the `account_emailaddress` record is still required for django-allauth to function properly, even with verification disabled.

## Notes

- This issue would affect any user created through the API or admin interface before this fix
- Existing users who cannot log in should have their email address records checked
- The fix uses `get_or_create` in admin and direct `create` in API to handle edge cases


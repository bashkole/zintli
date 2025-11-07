# Enhanced Authentication and User Management System

This document describes the enhanced authentication and user management features implemented for the Zintli Platform.

## Overview

The authentication system has been significantly enhanced with comprehensive security features, role-based access control, user profile management, and multi-location support.

## Features Implemented

### 1. Enhanced Authentication System

#### Email Verification
- Secure user registration with email verification
- Email verification tokens with expiration
- HTML and text email templates
- Verification status tracking

#### Password Management
- Strong password policies (minimum 8 characters, uppercase, lowercase, numbers, special characters)
- Password reset via email with secure tokens
- Password change functionality for authenticated users
- Password expiration tracking

#### Account Security
- Account lockout after failed login attempts (configurable threshold)
- Failed login attempt tracking
- Session management with device tracking
- IP address and user agent logging

### 2. Role-Based Access Control (RBAC)

#### Predefined Roles
- **Operations Manager**: Full organization access
- **Procurement Team**: Supplier and order access
- **Location Manager**: Location-specific access

#### Permission System
- Resource-based permissions (users, organizations, locations, recipes, roles, audit_logs, sessions)
- Action-based permissions (read, create, update, delete)
- Custom role creation and management
- Permission inheritance and overrides

#### Access Control Middleware
- `requirePermission(resource, action)`: Check specific permissions
- `requireLocationAccess()`: Verify location access
- `filterByAccessibleLocations()`: Filter data by user's accessible locations

### 3. User Profile Management

#### Personal Information
- First name, last name, phone number
- Profile data (JSON field for extensibility)
- User preferences and settings
- Account status management

#### Profile Operations
- Get user profile with organization and role information
- Update profile information
- View location assignments
- Access audit logs

### 4. Multi-Location Management

#### Location Assignment
- Users can be assigned to multiple locations
- Location assignment tracking with timestamps
- Assignment creator tracking
- Active/inactive assignment status

#### Location Access Control
- Cross-location access verification
- Location-specific data filtering
- Organization hierarchy enforcement

### 5. Session Management

#### Enhanced Sessions
- Device information tracking
- IP address logging
- Session expiration management
- Last used timestamp tracking

#### Session Operations
- View active sessions
- Terminate specific sessions
- Terminate all sessions
- Session security controls

### 6. Audit Logging

#### Comprehensive Logging
- All user actions tracked
- Security events logged
- Resource access logging
- IP address and user agent tracking

#### Audit Operations
- User-specific audit logs
- System-wide audit logs
- Pagination support
- Detailed action tracking

### 7. Email Service Integration

#### Email Templates
- HTML and text email support
- Responsive email design
- Branded email templates
- Dynamic content support

#### Email Types
- Email verification emails
- Password reset emails
- Security notification emails

## API Endpoints

### Authentication Endpoints

#### POST /api/v1/auth/register
Register a new user with email verification.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "firstName": "John",
  "lastName": "Doe",
  "organizationId": "uuid",
  "roleId": "uuid"
}
```

#### POST /api/v1/auth/login
Authenticate user and create session.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!"
}
```

#### POST /api/v1/auth/verify-email
Verify user email address.

**Request Body:**
```json
{
  "token": "verification-token"
}
```

#### POST /api/v1/auth/request-password-reset
Request password reset email.

**Request Body:**
```json
{
  "email": "user@example.com"
}
```

#### POST /api/v1/auth/reset-password
Reset password with token.

**Request Body:**
```json
{
  "token": "reset-token",
  "password": "NewPassword123!"
}
```

#### POST /api/v1/auth/change-password
Change password for authenticated user.

**Request Body:**
```json
{
  "currentPassword": "CurrentPassword123!",
  "newPassword": "NewPassword123!"
}
```

#### POST /api/v1/auth/logout
Logout user and terminate session.

**Request Body:**
```json
{
  "refreshToken": "refresh-token"
}
```

### User Management Endpoints

#### GET /api/v1/users/profile
Get user profile information.

#### PUT /api/v1/users/profile
Update user profile.

**Request Body:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1234567890",
  "profileData": {},
  "preferences": {}
}
```

#### GET /api/v1/users/sessions
Get user active sessions.

#### DELETE /api/v1/users/sessions/:sessionId
Terminate specific session.

#### DELETE /api/v1/users/sessions
Terminate all user sessions.

#### GET /api/v1/users/audit-logs
Get user audit logs.

#### GET /api/v1/users/location-assignments
Get user location assignments.

#### POST /api/v1/users/location-assignments
Assign user to location.

**Request Body:**
```json
{
  "userId": "uuid",
  "locationId": "uuid"
}
```

#### DELETE /api/v1/users/location-assignments
Unassign user from location.

**Request Body:**
```json
{
  "userId": "uuid",
  "locationId": "uuid"
}
```

### Role Management Endpoints

#### GET /api/v1/roles
Get all roles.

#### GET /api/v1/roles/:roleId
Get role by ID.

#### POST /api/v1/roles
Create new role.

**Request Body:**
```json
{
  "name": "custom_role",
  "description": "Custom role description",
  "permissions": [
    {
      "resource": "recipes",
      "actions": ["read", "create"]
    }
  ]
}
```

#### PUT /api/v1/roles/:roleId
Update role.

#### DELETE /api/v1/roles/:roleId
Delete role.

#### POST /api/v1/roles/assign
Assign role to user.

**Request Body:**
```json
{
  "userId": "uuid",
  "roleId": "uuid"
}
```

#### GET /api/v1/roles/permissions/:roleName
Get role permissions.

## Database Schema

### Enhanced User Model
```sql
model User {
  id             String   @id @default(uuid())
  email          String   @unique
  passwordHash   String
  firstName      String
  lastName       String
  phone          String?
  isActive       Boolean  @default(true)
  emailVerified  Boolean  @default(false)
  lastLoginAt    DateTime?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  organizationId String
  roleId         String
  profileData    Json?
  
  // Enhanced security fields
  failedLoginAttempts Int      @default(0)
  lockedUntil         DateTime?
  passwordChangedAt  DateTime?
  twoFactorEnabled   Boolean   @default(false)
  twoFactorSecret    String?
  preferences        Json?     @default("{}")
}
```

### New Models

#### Email Verification Tokens
```sql
model EmailVerificationToken {
  id        String   @id @default(uuid())
  userId    String
  token     String   @unique
  expiresAt DateTime
  createdAt DateTime @default(now())
  usedAt    DateTime?
}
```

#### Password Reset Tokens
```sql
model PasswordResetToken {
  id        String   @id @default(uuid())
  userId    String
  token     String   @unique
  expiresAt DateTime
  createdAt DateTime @default(now())
  usedAt    DateTime?
}
```

#### Audit Logs
```sql
model AuditLog {
  id        String   @id @default(uuid())
  userId    String?
  action    String
  resource  String
  resourceId String?
  details   Json?
  ipAddress String?
  userAgent String?
  createdAt DateTime @default(now())
}
```

## Security Features

### Password Policies
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character (@$!%*?&)

### Account Lockout
- Configurable failed attempt threshold (default: 5)
- Configurable lockout duration (default: 30 minutes)
- Automatic unlock after successful login

### Session Security
- Device fingerprinting
- IP address tracking
- Session timeout management
- Secure token generation

### Audit Trail
- All authentication events logged
- User actions tracked
- Security events recorded
- IP address and user agent logging

## Configuration

### Environment Variables
```env
# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
EMAIL_FROM=noreply@zintli.app

# Security Configuration
MAX_FAILED_ATTEMPTS=5
LOCKOUT_DURATION=30
SESSION_TIMEOUT=60
EMAIL_VERIFICATION_EXPIRY=86400
PASSWORD_RESET_EXPIRY=3600

# Frontend URL
FRONTEND_URL=http://localhost:3001
```

## Testing

The system includes comprehensive tests covering:
- User registration and email verification
- Login and authentication
- Password reset functionality
- Role-based access control
- Session management
- Security features

Run tests with:
```bash
npm test
```

## Migration

To apply the database changes to an existing system, run the migration script:
```bash
psql -d your_database -f migrations/001_enhanced_auth.sql
```

## Security Considerations

1. **Password Storage**: Passwords are hashed using bcrypt with configurable rounds
2. **Token Security**: All tokens are cryptographically secure and have expiration times
3. **Rate Limiting**: API endpoints are protected with rate limiting
4. **Audit Logging**: All security events are logged for monitoring
5. **Account Lockout**: Protection against brute force attacks
6. **Session Management**: Secure session handling with device tracking

## Future Enhancements

1. **Two-Factor Authentication**: TOTP support is implemented but not fully integrated
2. **OAuth Integration**: Social login providers
3. **Advanced Analytics**: User behavior analytics
4. **Mobile App Support**: Enhanced mobile authentication
5. **SSO Integration**: Single sign-on with external providers

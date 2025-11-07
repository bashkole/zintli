import request from 'supertest';
import { app } from '../src/index';
import { prisma } from '../src/config/database';
import { securityService } from '../src/services/securityService';
import { auditService } from '../src/services/auditService';

describe('Authentication and User Management', () => {
  let testUser: any;
  let testOrganization: any;
  let testRole: any;
  let accessToken: string;
  let refreshToken: string;

  beforeAll(async () => {
    // Create test organization
    testOrganization = await prisma.organization.create({
      data: {
        name: 'Test Organization',
        createdBy: 'test-admin-id',
      },
    });

    // Create test role
    testRole = await prisma.role.create({
      data: {
        name: 'test_role',
        description: 'Test role for testing',
        permissions: [],
        organizationId: testOrganization.id,
      },
    });
  });

  afterAll(async () => {
    // Clean up test data
    await prisma.user.deleteMany({
      where: { email: { contains: 'test@' } },
    });
    await prisma.role.deleteMany({
      where: { name: { contains: 'test' } },
    });
    await prisma.organization.deleteMany({
      where: { name: { contains: 'Test' } },
    });
    await prisma.$disconnect();
  });

  describe('User Registration', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'TestPassword123!',
        firstName: 'Test',
        lastName: 'User',
        organizationId: testOrganization.id,
        roleId: testRole.id,
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe(userData.email);
      expect(response.body.data.requiresEmailVerification).toBe(true);

      testUser = response.body.data.user;
    });

    it('should reject registration with weak password', async () => {
      const userData = {
        email: 'test2@example.com',
        password: 'weak',
        firstName: 'Test',
        lastName: 'User',
        organizationId: testOrganization.id,
        roleId: testRole.id,
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Password validation failed');
    });

    it('should reject registration with existing email', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'TestPassword123!',
        firstName: 'Test',
        lastName: 'User',
        organizationId: testOrganization.id,
        roleId: testRole.id,
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(409);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Email already exists');
    });
  });

  describe('Email Verification', () => {
    it('should verify email with valid token', async () => {
      // Get verification token from database
      const verificationToken = await prisma.emailVerificationToken.findFirst({
        where: { userId: testUser.id },
      });

      expect(verificationToken).toBeTruthy();

      const response = await request(app)
        .post('/api/v1/auth/verify-email')
        .send({ token: verificationToken!.token })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('Email verified successfully');

      // Verify user email status updated
      const updatedUser = await prisma.user.findUnique({
        where: { id: testUser.id },
      });
      expect(updatedUser!.emailVerified).toBe(true);
    });

    it('should reject verification with invalid token', async () => {
      const response = await request(app)
        .post('/api/v1/auth/verify-email')
        .send({ token: 'invalid-token' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid verification token');
    });
  });

  describe('User Login', () => {
    it('should login with valid credentials', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'TestPassword123!',
      };

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(loginData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe(loginData.email);
      expect(response.body.data.tokens.accessToken).toBeTruthy();
      expect(response.body.data.tokens.refreshToken).toBeTruthy();

      accessToken = response.body.data.tokens.accessToken;
      refreshToken = response.body.data.tokens.refreshToken;
    });

    it('should reject login with invalid credentials', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'WrongPassword123!',
      };

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid credentials');
    });

    it('should lock account after multiple failed attempts', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'WrongPassword123!',
      };

      // Make multiple failed login attempts
      for (let i = 0; i < 6; i++) {
        await request(app)
          .post('/api/v1/auth/login')
          .send(loginData);
      }

      // Check if account is locked
      const user = await prisma.user.findUnique({
        where: { id: testUser.id },
      });
      expect(user!.lockedUntil).toBeTruthy();
      expect(user!.failedLoginAttempts).toBeGreaterThanOrEqual(5);
    });
  });

  describe('Password Reset', () => {
    it('should request password reset successfully', async () => {
      const response = await request(app)
        .post('/api/v1/auth/request-password-reset')
        .send({ email: 'test@example.com' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('password reset link has been sent');
    });

    it('should reset password with valid token', async () => {
      // Get password reset token from database
      const resetToken = await prisma.passwordResetToken.findFirst({
        where: { userId: testUser.id },
      });

      expect(resetToken).toBeTruthy();

      const response = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          token: resetToken!.token,
          password: 'NewPassword123!',
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('Password reset successfully');

      // Verify password was changed
      const updatedUser = await prisma.user.findUnique({
        where: { id: testUser.id },
      });
      expect(updatedUser!.passwordChangedAt).toBeTruthy();
    });
  });

  describe('User Profile Management', () => {
    beforeEach(async () => {
      // Login to get fresh token
      const loginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'test@example.com',
          password: 'NewPassword123!',
        });

      accessToken = loginResponse.body.data.tokens.accessToken;
    });

    it('should get user profile', async () => {
      const response = await request(app)
        .get('/api/v1/users/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe('test@example.com');
      expect(response.body.data.user.organization).toBeTruthy();
      expect(response.body.data.user.role).toBeTruthy();
    });

    it('should update user profile', async () => {
      const updateData = {
        firstName: 'Updated',
        lastName: 'Name',
        phone: '+1234567890',
        preferences: { theme: 'dark' },
      };

      const response = await request(app)
        .put('/api/v1/users/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.firstName).toBe('Updated');
      expect(response.body.data.user.lastName).toBe('Name');
      expect(response.body.data.user.phone).toBe('+1234567890');
    });
  });

  describe('Session Management', () => {
    it('should get user sessions', async () => {
      const response = await request(app)
        .get('/api/v1/users/sessions')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.sessions).toBeInstanceOf(Array);
      expect(response.body.data.sessions.length).toBeGreaterThan(0);
    });

    it('should logout successfully', async () => {
      const response = await request(app)
        .post('/api/v1/auth/logout')
        .send({ refreshToken })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('Logout successful');
    });
  });

  describe('Role-Based Access Control', () => {
    it('should get roles', async () => {
      const response = await request(app)
        .get('/api/v1/roles')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.roles).toBeInstanceOf(Array);
    });

    it('should create new role', async () => {
      const roleData = {
        name: 'test_custom_role',
        description: 'Custom test role',
        permissions: [
          { resource: 'recipes', actions: ['read', 'create'] },
        ],
      };

      const response = await request(app)
        .post('/api/v1/roles')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(roleData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.role.name).toBe(roleData.name);
    });
  });

  describe('Security Service', () => {
    it('should validate password strength', () => {
      const weakPassword = 'weak';
      const strongPassword = 'StrongPassword123!';

      const weakValidation = securityService.validatePasswordStrength(weakPassword);
      const strongValidation = securityService.validatePasswordStrength(strongPassword);

      expect(weakValidation.isValid).toBe(false);
      expect(weakValidation.errors.length).toBeGreaterThan(0);
      expect(strongValidation.isValid).toBe(true);
      expect(strongValidation.errors.length).toBe(0);
    });

    it('should generate secure tokens', () => {
      const token1 = securityService.generateVerificationToken();
      const token2 = securityService.generateVerificationToken();

      expect(token1).toBeTruthy();
      expect(token2).toBeTruthy();
      expect(token1).not.toBe(token2);
      expect(token1.length).toBe(64); // 32 bytes = 64 hex chars
    });
  });

  describe('Audit Service', () => {
    it('should log user actions', async () => {
      await auditService.log({
        userId: testUser.id,
        action: 'TEST_ACTION',
        resource: 'TEST_RESOURCE',
        details: { test: true },
      });

      const logs = await auditService.getUserAuditLogs(testUser.id, 10, 0);
      expect(logs.logs.length).toBeGreaterThan(0);
      expect(logs.logs[0].action).toBe('TEST_ACTION');
    });
  });
});

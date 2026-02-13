import jwt, { type SignOptions, type Secret } from 'jsonwebtoken';
import { config } from '@/config/config';
import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { 
  userRepository,
  sessionRepository,
  roleRepository,
  organizationRepository,
  UserWithRelations,
} from '@/repositories';
import { securityService } from './securityService';
import { emailService } from './emailService';
import { auditService, AuditService } from './auditService';
import { prisma } from '@/config/database';

const DEFAULT_ORG_ADMIN_PERMISSIONS = [
  { resource: 'users', actions: ['read', 'create', 'update', 'delete'] },
  { resource: 'organizations', actions: ['read', 'create', 'update', 'delete'] },
  { resource: 'locations', actions: ['read', 'create', 'update', 'delete'] },
  { resource: 'recipes', actions: ['read', 'create', 'update', 'delete'] },
  { resource: 'roles', actions: ['read', 'create', 'update', 'delete'] },
  { resource: 'audit_logs', actions: ['read'] },
  { resource: 'sessions', actions: ['read', 'delete'] },
];

/**
 * Auth Service - contains all business logic for authentication operations
 */
export class AuthService {
  /**
   * Check if an organization name is available (public, no auth).
   */
  async checkOrganizationNameAvailable(name: string): Promise<{ available: boolean }> {
    const trimmed = name?.trim() ?? '';
    if (trimmed.length === 0) {
      return { available: false };
    }
    const existing = await organizationRepository.findByName(trimmed);
    return { available: !existing };
  }

  /**
   * Public signup: create organization + first user. Generates password for the account.
   */
  async signup(
    data: { organizationName: string; email: string; firstName?: string; lastName?: string },
    req: { ip?: string; headers: { [key: string]: string | undefined } }
  ) {
    const orgName = data.organizationName?.trim() || '';
    const email = data.email?.toLowerCase().trim() || '';
    const firstName = data.firstName?.trim() || '';
    const lastName = data.lastName?.trim() || '';

    if (!orgName) {
      throw new CustomError('Organization name is required', 400);
    }
    if (!email) {
      throw new CustomError('Email is required', 400);
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new CustomError('Invalid email format', 400);
    }

    const nameExists = await organizationRepository.nameExists(orgName);
    if (nameExists) {
      throw new CustomError('Organization name is already taken', 409);
    }

    const existingUser = await userRepository.findByEmail(email);
    if (existingUser) {
      throw new CustomError('Email already exists', 409);
    }

    const generatedPassword = securityService.generateSecurePassword();

    const result = await prisma.$transaction(async (tx) => {
      const org = await tx.organization.create({
        data: {
          name: orgName,
          isActive: true,
          settings: {},
        },
      });

      const role = await tx.role.create({
        data: {
          name: 'organization_admin',
          description: 'Organization administrator',
          permissions: DEFAULT_ORG_ADMIN_PERMISSIONS as any,
          organizationId: org.id,
          isSystemRole: false,
        },
      });

      const passwordHash = await securityService.hashPassword(generatedPassword);
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          firstName: firstName || 'Admin',
          lastName: lastName || 'User',
          organizationId: org.id,
          roleId: role.id,
          emailVerified: false,
          passwordChangedAt: new Date(),
          isActive: true,
        },
      });

      await tx.organization.update({
        where: { id: org.id },
        data: { createdBy: user.id },
      });

      return { user, org, role };
    });

    const user = result.user as any;
    const verificationToken = securityService.generateVerificationToken();
    const expiresAt = new Date(Date.now() + config.security.tokenExpiry.emailVerification * 1000);

    await prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        token: verificationToken,
        expiresAt,
      },
    });

    const verificationUrl = `${config.frontendUrl}/verify-email?token=${verificationToken}`;
    await emailService.sendVerificationEmail(user.email, {
      firstName: user.firstName,
      verificationUrl,
    });

    await auditService.log({
      userId: user.id,
      action: AuditService.ACTIONS.USER_REGISTER,
      resource: AuditService.RESOURCES.USER,
      resourceId: user.id,
      details: {
        email: user.email,
        organizationId: user.organizationId,
        roleId: user.roleId,
        signup: true,
      },
      ipAddress: securityService.extractIPAddress(req),
      userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
    });

    logger.info('Signup successful', { userId: user.id, email: user.email, organizationId: user.organizationId });

    const userWithRelations = await userRepository.findById(user.id);
    return {
      user: userWithRelations
        ? {
            id: userWithRelations.id,
            email: userWithRelations.email,
            firstName: userWithRelations.firstName,
            lastName: userWithRelations.lastName,
            isActive: userWithRelations.isActive,
            emailVerified: false,
            createdAt: userWithRelations.createdAt,
            organization: userWithRelations.organization,
            role: userWithRelations.role,
          }
        : null,
      generatedPassword,
      requiresEmailVerification: true,
    };
  }

  /**
   * Register a new user
   */
  async register(
    data: {
      email: string;
      password: string;
      firstName?: string;
      lastName?: string;
      organizationId: string;
      roleId: string;
    },
    req: { ip?: string; headers: { [key: string]: string | undefined } }
  ) {
    // Business logic: Validate password strength
    const passwordValidation = securityService.validatePasswordStrength(data.password);
    if (!passwordValidation.isValid) {
      throw new CustomError(`Password validation failed: ${passwordValidation.errors.join(', ')}`, 400);
    }

    // Business logic: Check if user already exists
    const existingUser = await userRepository.findByEmail(data.email);
    if (existingUser) {
      throw new CustomError('Email already exists', 409);
    }

    // Business logic: Verify organization exists
    const organization = await organizationRepository.findById(data.organizationId);
    if (!organization) {
      throw new CustomError('Organization not found', 404);
    }

    // Business logic: Verify role exists
    const role = await roleRepository.findById(data.roleId);
    if (!role) {
      throw new CustomError('Role not found', 404);
    }

    // Business logic: Hash password
    const passwordHash = await securityService.hashPassword(data.password);

    // Data access: Create user via repository
    const user = await userRepository.create({
      email: data.email.toLowerCase().trim(),
      passwordHash,
      firstName: data.firstName?.trim() || '',
      lastName: data.lastName?.trim() || '',
      organizationId: data.organizationId,
      roleId: data.roleId,
      emailVerified: false,
      passwordChangedAt: new Date(),
    });

    // Create email verification token (no repository yet, using Prisma directly)
    const verificationToken = securityService.generateVerificationToken();
    const expiresAt = new Date(Date.now() + config.security.tokenExpiry.emailVerification * 1000);

    await prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        token: verificationToken,
        expiresAt,
      },
    });

    // Send verification email
    const verificationUrl = `${config.frontendUrl}/verify-email?token=${verificationToken}`;
    await emailService.sendVerificationEmail(user.email, {
      firstName: user.firstName,
      verificationUrl,
    });

    // Log registration
    await auditService.log({
      userId: user.id,
      action: AuditService.ACTIONS.USER_REGISTER,
      resource: AuditService.RESOURCES.USER,
      resourceId: user.id,
      details: { email: data.email, organizationId: data.organizationId, roleId: data.roleId },
      ipAddress: securityService.extractIPAddress(req),
      userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
    });

    logger.info('User registered successfully', { userId: user.id, email: user.email });

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        isActive: user.isActive,
        emailVerified: false,
        createdAt: user.createdAt,
        organization: user.organization,
        role: user.role,
      },
      requiresEmailVerification: true,
    };
  }

  /**
   * Login user
   */
  async login(
    emailOrUsername: string,
    password: string,
    req: { ip?: string; headers: { [key: string]: string | undefined } }
  ) {
    const ipAddress = securityService.extractIPAddress(req);
    const userAgent = securityService.sanitizeDeviceInfo(req.headers['user-agent'] || '');

    // Normalize email/username
    const normalizedInput = emailOrUsername.toLowerCase().trim();
    let user: UserWithRelations | null;
    
    if (normalizedInput.includes('@')) {
      // Full email address - exact match
      user = await userRepository.findByEmail(normalizedInput);
    } else {
      // Username - search for email that starts with username@
      const users = await userRepository.findMany({
        email: {
          startsWith: `${normalizedInput}@`,
        },
      }, {
        take: 1,
      });
      user = users.length > 0 ? users[0] : null;
    }

    if (!user) {
      // Log failed login attempt
      await auditService.log({
        action: AuditService.ACTIONS.FAILED_LOGIN_ATTEMPT,
        resource: AuditService.RESOURCES.USER,
        details: { emailOrUsername: normalizedInput, reason: 'User not found' },
        ipAddress,
        userAgent,
      });
      throw new CustomError('Invalid credentials', 401);
    }

    // Business logic: Check if account is locked
    if (securityService.isAccountLocked(user.lockedUntil)) {
      await auditService.log({
        userId: user.id,
        action: AuditService.ACTIONS.FAILED_LOGIN_ATTEMPT,
        resource: AuditService.RESOURCES.USER,
        resourceId: user.id,
        details: { emailOrUsername: normalizedInput, reason: 'Account locked' },
        ipAddress,
        userAgent,
      });
      throw new CustomError('Account is temporarily locked due to multiple failed login attempts', 423);
    }

    // Business logic: Check if user is active
    if (!user.isActive) {
      await auditService.log({
        userId: user.id,
        action: AuditService.ACTIONS.FAILED_LOGIN_ATTEMPT,
        resource: AuditService.RESOURCES.USER,
        resourceId: user.id,
        details: { emailOrUsername: normalizedInput, reason: 'Account deactivated' },
        ipAddress,
        userAgent,
      });
      throw new CustomError('Account is deactivated', 403);
    }

    // Business logic: Check if email is verified
    if (!user.emailVerified) {
      throw new CustomError('Please verify your email address before logging in', 403);
    }

    // Business logic: Verify password
    const isPasswordValid = await securityService.verifyPassword(password, user.passwordHash);
    
    if (!isPasswordValid) {
      // Increment failed login attempts
      const newFailedAttempts = user.failedLoginAttempts + 1;
      const shouldLock = securityService.shouldLockAccount(newFailedAttempts);
      
      await userRepository.update(user.id, {
        failedLoginAttempts: newFailedAttempts,
        lockedUntil: shouldLock ? securityService.calculateLockoutUntil() : null,
      });

      // Log failed login attempt
      await auditService.log({
        userId: user.id,
        action: AuditService.ACTIONS.FAILED_LOGIN_ATTEMPT,
        resource: AuditService.RESOURCES.USER,
        resourceId: user.id,
        details: { emailOrUsername: normalizedInput, failedAttempts: newFailedAttempts, locked: shouldLock },
        ipAddress,
        userAgent,
      });

      if (shouldLock) {
        throw new CustomError('Account locked due to multiple failed login attempts', 423);
      }

      throw new CustomError('Invalid credentials', 401);
    }

    // Reset failed login attempts on successful login
    await userRepository.update(user.id, {
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: new Date(),
    });

    // Generate tokens
    const accessToken = jwt.sign(
      { userId: user.id, email: user.email, role: user.role?.name || '' },
      config.jwt.secret as Secret,
      { expiresIn: config.jwt.accessTokenExpiry as string } as SignOptions
    );

    const refreshToken = jwt.sign(
      { userId: user.id },
      config.jwt.secret as Secret,
      { expiresIn: config.jwt.refreshTokenExpiry as string } as SignOptions
    );

    // Create session via repository
    const session = await sessionRepository.create({
      userId: user.id,
      refreshToken,
      accessToken,
      expiresAt: new Date(Date.now() + 6 * 30 * 24 * 60 * 60 * 1000), // 6 months
      deviceInfo: userAgent,
      ipAddress,
      isActive: true,
    });

    // Log successful login
    await auditService.log({
      userId: user.id,
      action: AuditService.ACTIONS.USER_LOGIN,
      resource: AuditService.RESOURCES.SESSION,
      resourceId: session.id,
      details: { email: user.email, sessionId: session.id },
      ipAddress,
      userAgent,
    });

    logger.info('User logged in successfully', { userId: user.id, email: user.email });

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        organization: user.organization,
        role: user.role,
        emailVerified: user.emailVerified,
        lastLoginAt: user.lastLoginAt,
      },
      tokens: {
        accessToken,
        refreshToken,
        expiresIn: config.jwt.accessTokenExpiry,
      },
    };
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string) {
    if (!refreshToken) {
      throw new CustomError('Refresh token required', 401);
    }

    // Verify refresh token
    let decoded: { userId: string };
    try {
      decoded = jwt.verify(refreshToken, config.jwt.secret) as { userId: string };
    } catch (jwtError) {
      throw new CustomError('Invalid refresh token', 401);
    }

    // Find active session via repository
    const session = await sessionRepository.findByRefreshToken(refreshToken);
    if (!session || session.userId !== decoded.userId) {
      throw new CustomError('Invalid refresh token - no active session', 401);
    }

    // Get user to generate new token
    const user = await userRepository.findById(session.userId);
    if (!user || !user.isActive) {
      throw new CustomError('User not found or inactive', 401);
    }

    // Generate new access token
    const newAccessToken = jwt.sign(
      { userId: user.id, email: user.email, role: user.role?.name || '' },
      config.jwt.secret as Secret,
      { expiresIn: config.jwt.accessTokenExpiry as string } as SignOptions
    );

    // Update session via repository
    await sessionRepository.update(session.id, {
      accessToken: newAccessToken,
      lastUsedAt: new Date(),
    });

    return {
      accessToken: newAccessToken,
      expiresIn: config.jwt.accessTokenExpiry,
    };
  }

  /**
   * Logout user
   */
  async logout(
    refreshToken: string | undefined,
    req: { ip?: string; headers: { [key: string]: string | undefined } }
  ) {
    const ipAddress = securityService.extractIPAddress(req);
    const userAgent = securityService.sanitizeDeviceInfo(req.headers['user-agent'] || '');

    if (refreshToken) {
      // Find and deactivate session
      const session = await sessionRepository.findByRefreshToken(refreshToken);
      if (session && session.isActive) {
        await sessionRepository.deactivate(session.id);

        // Log logout
        await auditService.log({
          userId: session.userId,
          action: AuditService.ACTIONS.USER_LOGOUT,
          resource: AuditService.RESOURCES.SESSION,
          resourceId: session.id,
          details: { sessionId: session.id },
          ipAddress,
          userAgent,
        });
      }
    }
  }

  /**
   * Verify email address
   */
  async verifyEmail(
    token: string,
    req: { ip?: string; headers: { [key: string]: string | undefined } }
  ) {
    // Find verification token (no repository yet, using Prisma directly)
    const verificationToken = await prisma.emailVerificationToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!verificationToken) {
      throw new CustomError('Invalid verification token', 400);
    }

    if (verificationToken.usedAt) {
      throw new CustomError('Verification token already used', 400);
    }

    if (verificationToken.expiresAt < new Date()) {
      throw new CustomError('Verification token expired', 400);
    }

    // Update user email verification status via repository
    await userRepository.update(verificationToken.userId, {
      emailVerified: true,
    });

    // Mark token as used
    await prisma.emailVerificationToken.update({
      where: { id: verificationToken.id },
      data: { usedAt: new Date() },
    });

    // Log email verification
    await auditService.log({
      userId: verificationToken.userId,
      action: AuditService.ACTIONS.USER_EMAIL_VERIFIED,
      resource: AuditService.RESOURCES.EMAIL_VERIFICATION,
      resourceId: verificationToken.id,
      details: { email: verificationToken.user.email },
      ipAddress: securityService.extractIPAddress(req),
      userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
    });
  }

  /**
   * Request password reset
   */
  async requestPasswordReset(
    email: string,
    req: { ip?: string; headers: { [key: string]: string | undefined } }
  ) {
    // Find user
    const user = await userRepository.findByEmail(email);
    if (!user) {
      // Don't reveal if user exists or not for security
      return { message: 'If the email exists, a password reset link has been sent' };
    }

    // Create password reset token (no repository yet, using Prisma directly)
    const resetToken = securityService.generatePasswordResetToken();
    const expiresAt = new Date(Date.now() + config.security.tokenExpiry.passwordReset * 1000);

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token: resetToken,
        expiresAt,
      },
    });

    // Send password reset email
    const resetUrl = `${config.frontendUrl}/reset-password.html?token=${resetToken}`;
    await emailService.sendPasswordResetEmail(email, {
      firstName: user.firstName,
      resetUrl,
      expiresIn: '1 hour',
    });

    // Log password reset request
    await auditService.log({
      userId: user.id,
      action: AuditService.ACTIONS.USER_PASSWORD_RESET_REQUESTED,
      resource: AuditService.RESOURCES.PASSWORD_RESET,
      details: { email },
      ipAddress: securityService.extractIPAddress(req),
      userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
    });

    return { message: 'If the email exists, a password reset link has been sent' };
  }

  /**
   * Reset password with token
   */
  async resetPassword(
    token: string,
    password: string,
    req: { ip?: string; headers: { [key: string]: string | undefined } }
  ) {
    // Validate password strength
    const passwordValidation = securityService.validatePasswordStrength(password);
    if (!passwordValidation.isValid) {
      throw new CustomError(`Password validation failed: ${passwordValidation.errors.join(', ')}`, 400);
    }

    // Find password reset token (no repository yet, using Prisma directly)
    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!resetToken) {
      throw new CustomError('Invalid reset token', 400);
    }

    if (resetToken.usedAt) {
      throw new CustomError('Reset token already used', 400);
    }

    if (resetToken.expiresAt < new Date()) {
      throw new CustomError('Reset token expired', 400);
    }

    // Hash new password
    const passwordHash = await securityService.hashPassword(password);

    // Update user password via repository
    await userRepository.update(resetToken.userId, {
      passwordHash,
      passwordChangedAt: new Date(),
      failedLoginAttempts: 0,
      lockedUntil: null,
    });

    // Mark token as used
    await prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { usedAt: new Date() },
    });

    // Invalidate all existing sessions
    await sessionRepository.deactivateAllForUser(resetToken.userId);

    // Log password reset completion
    await auditService.log({
      userId: resetToken.userId,
      action: AuditService.ACTIONS.USER_PASSWORD_RESET_COMPLETED,
      resource: AuditService.RESOURCES.PASSWORD_RESET,
      resourceId: resetToken.id,
      details: { email: resetToken.user.email },
      ipAddress: securityService.extractIPAddress(req),
      userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
    });
  }

  /**
   * Change password for authenticated user
   */
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
    req: { ip?: string; headers: { [key: string]: string | undefined } }
  ) {
    // Validate new password strength
    const passwordValidation = securityService.validatePasswordStrength(newPassword);
    if (!passwordValidation.isValid) {
      throw new CustomError(`Password validation failed: ${passwordValidation.errors.join(', ')}`, 400);
    }

    // Find user
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    // Verify current password
    const isCurrentPasswordValid = await securityService.verifyPassword(currentPassword, user.passwordHash);
    if (!isCurrentPasswordValid) {
      throw new CustomError('Current password is incorrect', 400);
    }

    // Hash new password
    const passwordHash = await securityService.hashPassword(newPassword);

    // Update user password via repository
    await userRepository.update(userId, {
      passwordHash,
      passwordChangedAt: new Date(),
    });

    // Log password change
    await auditService.log({
      userId,
      action: AuditService.ACTIONS.USER_PASSWORD_CHANGED,
      resource: AuditService.RESOURCES.USER,
      resourceId: userId,
      details: { email: user.email },
      ipAddress: securityService.extractIPAddress(req),
      userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
    });
  }
}

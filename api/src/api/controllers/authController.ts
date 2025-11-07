import { Request, Response, NextFunction } from 'express';
import jwt, { type SignOptions, type Secret } from 'jsonwebtoken';
import { prisma } from '@/config/database';
import { config } from '@/config/config';
import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { emailService } from '@/services/emailService';
import { auditService, AuditService } from '@/services/auditService';
import { securityService } from '@/services/securityService';

export const authController = {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password, firstName, lastName, organizationId, roleId } = req.body;

      // Validate password strength
      const passwordValidation = securityService.validatePasswordStrength(password);
      if (!passwordValidation.isValid) {
        throw new CustomError(`Password validation failed: ${passwordValidation.errors.join(', ')}`, 400);
      }

      // Check if user already exists
      const existingUser = await prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        throw new CustomError('Email already exists', 409);
      }

      // Verify organization and role exist
      const organization = await prisma.organization.findUnique({
        where: { id: organizationId },
      });

      if (!organization) {
        throw new CustomError('Organization not found', 404);
      }

      const role = await prisma.role.findUnique({
        where: { id: roleId },
      });

      if (!role) {
        throw new CustomError('Role not found', 404);
      }

      // Hash password
      const passwordHash = await securityService.hashPassword(password);

      // Create user
      const user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          firstName,
          lastName,
          organizationId,
          roleId,
          passwordChangedAt: new Date(),
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          isActive: true,
          emailVerified: true,
          createdAt: true,
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
          role: {
            select: {
              id: true,
              name: true,
              permissions: true,
            },
          },
        },
      });

      // Create email verification token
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
      await emailService.sendVerificationEmail(email, {
        firstName: user.firstName,
        verificationUrl,
      });

      // Log registration
      await auditService.log({
        userId: user.id,
        action: AuditService.ACTIONS.USER_REGISTER,
        resource: AuditService.RESOURCES.USER,
        resourceId: user.id,
        details: { email, organizationId, roleId },
        ipAddress: securityService.extractIPAddress(req),
        userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
      });

      logger.info('User registered successfully', { userId: user.id, email: user.email });

      res.status(201).json({
        success: true,
        message: 'User registered successfully. Please check your email to verify your account.',
        data: { 
          user: {
            ...user,
            emailVerified: false, // Always false for new registrations
          },
          requiresEmailVerification: true,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;
      const ipAddress = securityService.extractIPAddress(req);
      const userAgent = securityService.sanitizeDeviceInfo(req.headers['user-agent'] || '');

      // Find user
      const user = await prisma.user.findUnique({
        where: { email },
        include: {
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
          role: {
            select: {
              id: true,
              name: true,
              permissions: true,
            },
          },
        },
      });

      if (!user) {
        // Log failed login attempt
        await auditService.log({
          action: AuditService.ACTIONS.FAILED_LOGIN_ATTEMPT,
          resource: AuditService.RESOURCES.USER,
          details: { email, reason: 'User not found' },
          ipAddress,
          userAgent,
        });
        throw new CustomError('Invalid credentials', 401);
      }

      // Check if account is locked
      if (securityService.isAccountLocked(user.lockedUntil)) {
        await auditService.log({
          userId: user.id,
          action: AuditService.ACTIONS.FAILED_LOGIN_ATTEMPT,
          resource: AuditService.RESOURCES.USER,
          resourceId: user.id,
          details: { email, reason: 'Account locked' },
          ipAddress,
          userAgent,
        });
        throw new CustomError('Account is temporarily locked due to multiple failed login attempts', 423);
      }

      // Check if user is active
      if (!user.isActive) {
        await auditService.log({
          userId: user.id,
          action: AuditService.ACTIONS.FAILED_LOGIN_ATTEMPT,
          resource: AuditService.RESOURCES.USER,
          resourceId: user.id,
          details: { email, reason: 'Account deactivated' },
          ipAddress,
          userAgent,
        });
        throw new CustomError('Account is deactivated', 403);
      }

      // Check if email is verified
      if (!user.emailVerified) {
        throw new CustomError('Please verify your email address before logging in', 403);
      }

      // Verify password
      const isPasswordValid = await securityService.verifyPassword(password, user.passwordHash);
      
      if (!isPasswordValid) {
        // Increment failed login attempts
        const newFailedAttempts = user.failedLoginAttempts + 1;
        const shouldLock = securityService.shouldLockAccount(newFailedAttempts);
        
        await prisma.user.update({
          where: { id: user.id },
          data: {
            failedLoginAttempts: newFailedAttempts,
            lockedUntil: shouldLock ? securityService.calculateLockoutUntil() : null,
          },
        });

        // Log failed login attempt
        await auditService.log({
          userId: user.id,
          action: AuditService.ACTIONS.FAILED_LOGIN_ATTEMPT,
          resource: AuditService.RESOURCES.USER,
          resourceId: user.id,
          details: { email, failedAttempts: newFailedAttempts, locked: shouldLock },
          ipAddress,
          userAgent,
        });

        if (shouldLock) {
          throw new CustomError('Account locked due to multiple failed login attempts', 423);
        }

        throw new CustomError('Invalid credentials', 401);
      }

      // Reset failed login attempts on successful login
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: 0,
          lockedUntil: null,
          lastLoginAt: new Date(),
        },
      });

      // Generate tokens
      const accessToken = jwt.sign(
        { userId: user.id, email: user.email, role: user.role.name },
        config.jwt.secret as Secret,
        { expiresIn: config.jwt.accessTokenExpiry as string } as SignOptions
      );

      const refreshToken = jwt.sign(
        { userId: user.id },
        config.jwt.secret as Secret,
        { expiresIn: config.jwt.refreshTokenExpiry as string } as SignOptions
      );

      // Create session
      const session = await prisma.session.create({
        data: {
          userId: user.id,
          refreshToken,
          accessToken,
          expiresAt: new Date(Date.now() + 6 * 30 * 24 * 60 * 60 * 1000), // 6 months
          deviceInfo: userAgent,
          ipAddress,
        },
      });

      // Log successful login
      await auditService.log({
        userId: user.id,
        action: AuditService.ACTIONS.USER_LOGIN,
        resource: AuditService.RESOURCES.SESSION,
        resourceId: session.id,
        details: { email, sessionId: session.id },
        ipAddress,
        userAgent,
      });

      logger.info('User logged in successfully', { userId: user.id, email: user.email });

      res.json({
        success: true,
        message: 'Login successful',
        data: {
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
        },
      });
    } catch (error) {
      next(error);
    }
  },

  async refreshToken(req: Request, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.body;

      // Verify refresh token
      const decoded = jwt.verify(refreshToken, config.jwt.secret) as { userId: string };

      // Find active session
      const session = await prisma.session.findFirst({
        where: {
          refreshToken,
          userId: decoded.userId,
          isActive: true,
          expiresAt: { gt: new Date() },
        },
        include: {
          user: {
            include: {
              role: {
                select: {
                  id: true,
                  name: true,
                  permissions: true,
                },
              },
            },
          },
        },
      });

      if (!session) {
        throw new CustomError('Invalid refresh token', 401);
      }

      // Generate new access token
      const newAccessToken = jwt.sign(
        { userId: session.user.id, email: session.user.email, role: session.user.role.name },
        config.jwt.secret as Secret,
        { expiresIn: config.jwt.accessTokenExpiry as string } as SignOptions
      );

      // Update session
      await prisma.session.update({
        where: { id: session.id },
        data: {
          accessToken: newAccessToken,
          lastUsedAt: new Date(),
        },
      });

      res.json({
        success: true,
        message: 'Token refreshed successfully',
        data: {
          accessToken: newAccessToken,
          expiresIn: config.jwt.accessTokenExpiry,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const { refreshToken } = req.body;
      const ipAddress = securityService.extractIPAddress(req);
      const userAgent = securityService.sanitizeDeviceInfo(req.headers['user-agent'] || '');

      if (refreshToken) {
        // Find and deactivate session
        const session = await prisma.session.findFirst({
          where: { refreshToken, isActive: true },
          include: { user: { select: { id: true, email: true } } },
        });

        if (session) {
          await prisma.session.update({
            where: { id: session.id },
            data: { isActive: false },
          });

          // Log logout
          await auditService.log({
            userId: session.user.id,
            action: AuditService.ACTIONS.USER_LOGOUT,
            resource: AuditService.RESOURCES.SESSION,
            resourceId: session.id,
            details: { email: session.user.email, sessionId: session.id },
            ipAddress,
            userAgent,
          });
        }
      }

      res.json({
        success: true,
        message: 'Logout successful',
      });
    } catch (error) {
      next(error);
    }
  },

  async verifyEmail(req: Request, res: Response, next: NextFunction) {
    try {
      const { token } = req.body;

      // Find verification token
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

      // Update user email verification status
      await prisma.user.update({
        where: { id: verificationToken.userId },
        data: { emailVerified: true },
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

      res.json({
        success: true,
        message: 'Email verified successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  async requestPasswordReset(req: Request, res: Response, next: NextFunction) {
    try {
      const { email } = req.body;

      // Find user
      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        // Don't reveal if user exists or not for security
        res.json({
          success: true,
          message: 'If the email exists, a password reset link has been sent',
        });
        return;
      }

      // Create password reset token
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
      const resetUrl = `${config.frontendUrl}/reset-password?token=${resetToken}`;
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

      res.json({
        success: true,
        message: 'If the email exists, a password reset link has been sent',
      });
    } catch (error) {
      next(error);
    }
  },

  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { token, password } = req.body;

      // Validate password strength
      const passwordValidation = securityService.validatePasswordStrength(password);
      if (!passwordValidation.isValid) {
        throw new CustomError(`Password validation failed: ${passwordValidation.errors.join(', ')}`, 400);
      }

      // Find password reset token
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

      // Update user password
      await prisma.user.update({
        where: { id: resetToken.userId },
        data: {
          passwordHash,
          passwordChangedAt: new Date(),
          failedLoginAttempts: 0,
          lockedUntil: null,
        },
      });

      // Mark token as used
      await prisma.passwordResetToken.update({
        where: { id: resetToken.id },
        data: { usedAt: new Date() },
      });

      // Invalidate all existing sessions
      await prisma.session.updateMany({
        where: { userId: resetToken.userId },
        data: { isActive: false },
      });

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

      res.json({
        success: true,
        message: 'Password reset successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  async changePassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { currentPassword, newPassword } = req.body;
      const userId = (req as any).user.userId;

      // Validate new password strength
      const passwordValidation = securityService.validatePasswordStrength(newPassword);
      if (!passwordValidation.isValid) {
        throw new CustomError(`Password validation failed: ${passwordValidation.errors.join(', ')}`, 400);
      }

      // Find user
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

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

      // Update user password
      await prisma.user.update({
        where: { id: userId },
        data: {
          passwordHash,
          passwordChangedAt: new Date(),
        },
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

      res.json({
        success: true,
        message: 'Password changed successfully',
      });
    } catch (error) {
      next(error);
    }
  },
};

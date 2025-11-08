import { Request, Response, NextFunction } from 'express';
import { prisma } from '@/config/database';
import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { auditService, AuditService } from '@/services/auditService';
import { securityService } from '@/services/securityService';
import { AuthenticatedRequest } from '@/api/middleware/auth';

export const userController = {
  async listUsers(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const authUser = req.user;

      if (!authUser) {
        throw new CustomError('User not authenticated', 401);
      }

      const {
        organizationId: userOrganizationId,
        role: userRole,
      } = authUser;

      const {
        search,
        role: roleFilter,
        includeInactive,
        organizationId,
        page = '1',
        limit = '25',
      } = req.query as Record<string, string | undefined>;

      const parsedPage = Math.max(parseInt(page ?? '1', 10) || 1, 1);
      const parsedLimit = Math.min(Math.max(parseInt(limit ?? '25', 10) || 25, 1), 100);
      const skip = (parsedPage - 1) * parsedLimit;

      const targetOrganizationId =
        userRole === 'super_admin' && organizationId ? organizationId : userOrganizationId;

      if (!targetOrganizationId && userRole !== 'super_admin') {
        throw new CustomError('User is not assigned to an organization', 400);
      }

      const where: any = {
        ...(targetOrganizationId ? { organizationId: targetOrganizationId } : {}),
        ...(includeInactive === 'true' ? {} : { isActive: true }),
      };

      if (search) {
        where.OR = [
          { email: { contains: search, mode: 'insensitive' } },
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
        ];
      }

      if (roleFilter) {
        where.role = {
          is: {
            name: roleFilter,
          },
        };
      }

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            isActive: true,
            emailVerified: true,
            organizationId: true,
            createdAt: true,
            updatedAt: true,
            role: {
              select: {
                id: true,
                name: true,
                description: true,
              },
            },
            locationAssignments: {
              where: { isActive: true },
              select: {
                id: true,
                locationId: true,
                assignedAt: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: parsedLimit,
        }),
        prisma.user.count({ where }),
      ]);

      res.json({
        success: true,
        users,
        pagination: {
          page: parsedPage,
          limit: parsedLimit,
          total,
          pages: Math.ceil(total / parsedLimit),
        },
      });
    } catch (error) {
      next(error);
    }
  },

  async createUser(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const authUser = req.user;

      if (!authUser) {
        throw new CustomError('User not authenticated', 401);
      }

      const rawEmail = typeof req.body.email === 'string' ? req.body.email.trim() : '';
      const rawPassword = typeof req.body.password === 'string' ? req.body.password : '';
      const rawName = typeof req.body.name === 'string' ? req.body.name.trim() : '';
      let rawFirstName = typeof req.body.firstName === 'string' ? req.body.firstName : '';
      let rawLastName = typeof req.body.lastName === 'string' ? req.body.lastName : '';
      const rawRoleName = typeof req.body.role === 'string' ? req.body.role.trim() : '';
      let rawRoleId = typeof req.body.roleId === 'string' ? req.body.roleId.trim() : '';
      const organizationInput =
        req.body.organizationId ??
        req.body.space_id ??
        req.body.spaceId ??
        req.body.organization;
      const stringifiedOrganization =
        typeof organizationInput === 'string'
          ? organizationInput.trim()
          : typeof organizationInput === 'number'
            ? String(organizationInput)
            : undefined;
      const rawOrganizationId = stringifiedOrganization?.length ? stringifiedOrganization : undefined;
      const phone = typeof req.body.phone === 'string' ? req.body.phone : undefined;

      if (!rawEmail) {
        throw new CustomError('Email is required', 400);
      }

      if (!rawFirstName && rawName) {
        const [derivedFirst, ...remaining] = rawName.split(/\s+/).filter((segment) => segment.length > 0);
        if (derivedFirst) {
          rawFirstName = derivedFirst;
        }
        if (!rawLastName && remaining.length > 0) {
          rawLastName = remaining.join(' ');
        }
      }

      const generateTemporaryPassword = (): string => {
        const uppercase = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
        const lowercase = 'abcdefghijkmnopqrstuvwxyz';
        const numbers = '23456789';
        const special = '@$!%*?&';
        const allChars = uppercase + lowercase + numbers + special;

        const pick = (chars: string) => chars[Math.floor(Math.random() * chars.length)];

        let temp = [
          pick(uppercase),
          pick(lowercase),
          pick(numbers),
          pick(special),
        ];

        for (let i = temp.length; i < 12; i += 1) {
          temp.push(pick(allChars));
        }

        // Shuffle
        for (let i = temp.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [temp[i], temp[j]] = [temp[j], temp[i]];
        }

        return temp.join('');
      };

      const targetOrganizationId =
        authUser.role === 'super_admin'
          ? rawOrganizationId || authUser.organizationId
          : authUser.organizationId;

      if (!targetOrganizationId) {
        throw new CustomError('Organization is required to create a user', 400);
      }

      if (authUser.role !== 'super_admin' && rawOrganizationId && rawOrganizationId !== authUser.organizationId) {
        throw new CustomError('Cannot create users in a different organization', 403);
      }

      const buildRoleNameCandidates = (roleName: string): string[] => {
        const trimmed = roleName.trim();
        if (!trimmed) {
          return [];
        }

        const lower = trimmed.toLowerCase();
        const underscored = lower.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
        const hyphenated = lower.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
        const compact = lower.replace(/[^a-z0-9]+/g, '');
        const spaced = trimmed.replace(/[_-]+/g, ' ');

        return Array.from(new Set([trimmed, lower, underscored, hyphenated, compact, spaced]));
      };

      const findRoleByName = async (roleName: string, organizationId?: string | null) => {
        const candidates = buildRoleNameCandidates(roleName);
        if (candidates.length === 0) {
          return null;
        }

        const nameFilters = candidates.map((candidate) => ({
          name: {
            equals: candidate,
            mode: 'insensitive' as const,
          },
        }));

        return prisma.role.findFirst({
          where: {
            ...(organizationId !== undefined ? { organizationId } : {}),
            OR: nameFilters,
          },
          select: {
            id: true,
            organizationId: true,
          },
        });
      };

      if (!rawRoleId && rawRoleName) {
        let matchedRole = targetOrganizationId
          ? await findRoleByName(rawRoleName, targetOrganizationId)
          : null;

        if (!matchedRole) {
          matchedRole = await findRoleByName(rawRoleName, null);
        }

        if (!matchedRole) {
          matchedRole = await findRoleByName(rawRoleName);
        }

        if (matchedRole) {
          rawRoleId = matchedRole.id;
        }
      }

      if (!rawRoleId) {
        const fallbackInput = (rawRoleName && rawRoleName.trim().length > 0 ? rawRoleName : 'staff').trim();
        const fallbackCandidates = buildRoleNameCandidates(fallbackInput);
        const canonicalName = fallbackCandidates.find((candidate) => candidate.length > 0) || 'staff';
        const normalizedFallback = canonicalName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '') || 'staff';
        const displayName =
          rawRoleName && rawRoleName.trim().length > 0
            ? rawRoleName.trim()
            : canonicalName.charAt(0).toUpperCase() + canonicalName.slice(1);

        const fallbackRole = await prisma.role.upsert({
          where: {
            name_organizationId: {
              name: normalizedFallback,
              organizationId: targetOrganizationId ?? null,
            },
          },
          update: {},
          create: {
            name: normalizedFallback,
            description: `Automatically created role mapped from legacy input "${displayName}"`,
            permissions: [],
            organizationId: targetOrganizationId ?? null,
            isSystemRole: !targetOrganizationId,
          },
        });

        rawRoleId = fallbackRole.id;
      }

      if (!rawRoleId) {
        throw new CustomError('Role ID is required', 400);
      }

      const providedPassword = rawPassword.trim();
      const autoGeneratedPassword = providedPassword === '' ? generateTemporaryPassword() : providedPassword;

      const deriveNameFromEmail = (value: string): string => {
        const localPart = value.split('@')[0] || 'user';
        const sanitized = localPart.replace(/[^a-zA-Z0-9]+/g, ' ').trim();
        if (sanitized.length === 0) {
          return 'User';
        }
        return sanitized
          .split(' ')
          .map((segment) => (segment.length > 0 ? segment[0].toUpperCase() + segment.slice(1).toLowerCase() : ''))
          .join(' ')
          .trim();
      };

      const sanitizedFirstName = rawFirstName.trim();
      const sanitizedLastName = rawLastName.trim();

      const resolvedFirstName = sanitizedFirstName.length > 0
        ? sanitizedFirstName
        : deriveNameFromEmail(rawEmail);

      const resolvedLastName = sanitizedLastName.length > 0
        ? sanitizedLastName
        : 'User';

      // Validate password strength
      const passwordValidation = securityService.validatePasswordStrength(autoGeneratedPassword);
      if (!passwordValidation.isValid) {
        throw new CustomError(`Password validation failed: ${passwordValidation.errors.join(', ')}`, 400);
      }

      // Ensure email is unique
      const existingUser = await prisma.user.findUnique({
        where: { email: rawEmail },
      });

      if (existingUser) {
        throw new CustomError('Email already exists', 409);
      }

      // Verify role exists and belongs to organization (or is system role)
      const role = await prisma.role.findUnique({
        where: { id: rawRoleId },
        select: {
          id: true,
          name: true,
          organizationId: true,
        },
      });

      if (!role) {
        throw new CustomError('Role not found', 404);
      }

      if (role.organizationId && role.organizationId !== targetOrganizationId) {
        throw new CustomError('Role does not belong to the target organization', 400);
      }

      // Hash password
      const passwordHash = await securityService.hashPassword(autoGeneratedPassword);

      const createdUser = await prisma.user.create({
        data: {
          email: rawEmail,
          passwordHash,
          firstName: resolvedFirstName,
          lastName: resolvedLastName,
          phone,
          organizationId: targetOrganizationId,
          roleId: rawRoleId,
          emailVerified: false,
          passwordChangedAt: new Date(),
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          isActive: true,
          emailVerified: true,
          organizationId: true,
          role: {
            select: {
              id: true,
              name: true,
              description: true,
            },
          },
          createdAt: true,
        },
      });

      await auditService.log({
        userId: authUser.userId,
        action: AuditService.ACTIONS.USER_REGISTER,
        resource: AuditService.RESOURCES.USER,
        resourceId: createdUser.id,
        details: {
          createdUserId: createdUser.id,
          createdUserEmail: createdUser.email,
          organizationId: targetOrganizationId,
          roleId: rawRoleId,
        },
        ipAddress: securityService.extractIPAddress(req),
        userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
      });

      res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: {
          user: createdUser,
          ...(providedPassword === '' && {
            temporaryPassword: autoGeneratedPassword,
          }),
          ...(sanitizedFirstName.length === 0 && {
            generatedFirstName: resolvedFirstName,
          }),
          ...(sanitizedLastName.length === 0 && {
            generatedLastName: resolvedLastName,
          }),
        },
      });
    } catch (error) {
      next(error);
    }
  },

  async getProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          isActive: true,
          emailVerified: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
          profileData: true,
          preferences: true,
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
              description: true,
              permissions: true,
            },
          },
          locationAssignments: {
            where: { isActive: true },
            select: {
              id: true,
              assignedAt: true,
              location: {
                select: {
                  id: true,
                  name: true,
                  address: true,
                },
              },
            },
          },
        },
      });

      if (!user) {
        throw new CustomError('User not found', 404);
      }

      res.json({
        success: true,
        data: { user },
      });
    } catch (error) {
      next(error);
    }
  },

  async updateProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const { firstName, lastName, phone, profileData, preferences } = req.body;

      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new CustomError('User not found', 404);
      }

      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: {
          firstName: firstName || user.firstName,
          lastName: lastName || user.lastName,
          phone: phone !== undefined ? phone : user.phone,
          profileData: profileData !== undefined ? profileData : user.profileData,
          preferences: preferences !== undefined ? preferences : user.preferences,
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          profileData: true,
          preferences: true,
          updatedAt: true,
        },
      });

      // Log profile update
      await auditService.log({
        userId,
        action: auditService.ACTIONS.USER_PROFILE_UPDATED,
        resource: auditService.RESOURCES.USER,
        resourceId: userId,
        details: { 
          email: user.email,
          changes: { firstName, lastName, phone, profileData, preferences }
        },
        ipAddress: securityService.extractIPAddress(req),
        userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
      });

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: { user: updatedUser },
      });
    } catch (error) {
      next(error);
    }
  },

  async getSessions(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;

      const sessions = await prisma.session.findMany({
        where: { 
          userId,
          isActive: true,
          expiresAt: { gt: new Date() },
        },
        select: {
          id: true,
          deviceInfo: true,
          ipAddress: true,
          createdAt: true,
          lastUsedAt: true,
        },
        orderBy: { lastUsedAt: 'desc' },
      });

      res.json({
        success: true,
        data: { sessions },
      });
    } catch (error) {
      next(error);
    }
  },

  async terminateSession(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const { sessionId } = req.params;

      const session = await prisma.session.findFirst({
        where: { 
          id: sessionId,
          userId,
          isActive: true,
        },
      });

      if (!session) {
        throw new CustomError('Session not found', 404);
      }

      await prisma.session.update({
        where: { id: sessionId },
        data: { isActive: false },
      });

      // Log session termination
      await auditService.log({
        userId,
        action: auditService.ACTIONS.SESSION_TERMINATED,
        resource: auditService.RESOURCES.SESSION,
        resourceId: sessionId,
        details: { sessionId },
        ipAddress: securityService.extractIPAddress(req),
        userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
      });

      res.json({
        success: true,
        message: 'Session terminated successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  async terminateAllSessions(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;

      const sessions = await prisma.session.findMany({
        where: { 
          userId,
          isActive: true,
        },
        select: { id: true },
      });

      await prisma.session.updateMany({
        where: { 
          userId,
          isActive: true,
        },
        data: { isActive: false },
      });

      // Log session termination
      await auditService.log({
        userId,
        action: auditService.ACTIONS.SESSION_TERMINATED,
        resource: auditService.RESOURCES.SESSION,
        details: { 
          terminatedSessions: sessions.length,
          allSessions: true 
        },
        ipAddress: securityService.extractIPAddress(req),
        userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
      });

      res.json({
        success: true,
        message: `Terminated ${sessions.length} active sessions`,
      });
    } catch (error) {
      next(error);
    }
  },

  async getAuditLogs(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;

      const result = await auditService.getUserAuditLogs(userId, limit, offset);

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async assignToLocation(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { userId, locationId } = req.body;
      const assignerId = req.user!.userId;

      // Check if user exists and is in the same organization
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { organization: true },
      });

      if (!user) {
        throw new CustomError('User not found', 404);
      }

      // Check if location exists and is in the same organization
      const location = await prisma.location.findUnique({
        where: { id: locationId },
        include: { organization: true },
      });

      if (!location) {
        throw new CustomError('Location not found', 404);
      }

      if (user.organizationId !== location.organizationId) {
        throw new CustomError('User and location must be in the same organization', 400);
      }

      // Check if assignment already exists
      const existingAssignment = await prisma.userLocationAssignment.findUnique({
        where: {
          userId_locationId: {
            userId,
            locationId,
          },
        },
      });

      if (existingAssignment) {
        if (existingAssignment.isActive) {
          throw new CustomError('User is already assigned to this location', 409);
        } else {
          // Reactivate existing assignment
          const assignment = await prisma.userLocationAssignment.update({
            where: { id: existingAssignment.id },
            data: { 
              isActive: true,
              assignedAt: new Date(),
              assignedBy: assignerId,
            },
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  firstName: true,
                  lastName: true,
                },
              },
              location: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          });

          // Log assignment
          await auditService.log({
            userId: assignerId,
            action: auditService.ACTIONS.USER_LOCATION_ASSIGNED,
            resource: auditService.RESOURCES.USER,
            resourceId: userId,
            details: { 
              assignedUserId: userId,
              locationId,
              email: user.email,
              locationName: location.name,
            },
            ipAddress: securityService.extractIPAddress(req),
            userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
          });

          res.json({
            success: true,
            message: 'User assigned to location successfully',
            data: { assignment },
          });
          return;
        }
      }

      // Create new assignment
      const assignment = await prisma.userLocationAssignment.create({
        data: {
          userId,
          locationId,
          assignedBy: assignerId,
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
          location: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      // Log assignment
      await auditService.log({
        userId: assignerId,
        action: auditService.ACTIONS.USER_LOCATION_ASSIGNED,
        resource: auditService.RESOURCES.USER,
        resourceId: userId,
        details: { 
          assignedUserId: userId,
          locationId,
          email: user.email,
          locationName: location.name,
        },
        ipAddress: securityService.extractIPAddress(req),
        userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
      });

      res.json({
        success: true,
        message: 'User assigned to location successfully',
        data: { assignment },
      });
    } catch (error) {
      next(error);
    }
  },

  async unassignFromLocation(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { userId, locationId } = req.body;
      const unassignerId = req.user!.userId;

      const assignment = await prisma.userLocationAssignment.findUnique({
        where: {
          userId_locationId: {
            userId,
            locationId,
          },
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
          location: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      if (!assignment) {
        throw new CustomError('Assignment not found', 404);
      }

      if (!assignment.isActive) {
        throw new CustomError('User is not currently assigned to this location', 400);
      }

      await prisma.userLocationAssignment.update({
        where: { id: assignment.id },
        data: { isActive: false },
      });

      // Log unassignment
      await auditService.log({
        userId: unassignerId,
        action: auditService.ACTIONS.USER_LOCATION_UNASSIGNED,
        resource: auditService.RESOURCES.USER,
        resourceId: userId,
        details: { 
          unassignedUserId: userId,
          locationId,
          email: assignment.user.email,
          locationName: assignment.location.name,
        },
        ipAddress: securityService.extractIPAddress(req),
        userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
      });

      res.json({
        success: true,
        message: 'User unassigned from location successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  async getLocationAssignments(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;

      const assignments = await prisma.userLocationAssignment.findMany({
        where: { 
          userId,
          isActive: true,
        },
        include: {
          location: {
            select: {
              id: true,
              name: true,
              address: true,
            },
          },
        },
        orderBy: { assignedAt: 'desc' },
      });

      res.json({
        success: true,
        data: { assignments },
      });
    } catch (error) {
      next(error);
    }
  },
};

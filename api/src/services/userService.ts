import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { auditService, AuditService } from './auditService';
import { securityService } from './securityService';
import { 
  userRepository, 
  organizationRepository,
  locationRepository,
  roleRepository,
  sessionRepository,
  UserWithRelations, 
  CreateUserInput, 
  UpdateUserInput, 
  UserWhereInput 
} from '@/repositories';
import { AuthenticatedRequest } from '@/api/middleware/auth';

/**
 * Authenticated user type from request
 */
export interface AuthenticatedUser {
  userId: string;
  email: string;
  role: string;
  organizationId?: string | null;
}

/**
 * Filters for listing users
 */
export interface ListUsersFilters {
  search?: string;
  role?: string;
  includeInactive?: boolean;
  organizationId?: string;
  page?: number;
  limit?: number;
}

/**
 * Result of listing users
 */
export interface ListUsersResult {
  users: UserWithRelations[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

/**
 * User Service - contains all business logic for user operations
 */
export class UserService {
  /**
   * List users with filtering and pagination
   */
  async listUsers(filters: ListUsersFilters, authUser: AuthenticatedUser): Promise<ListUsersResult> {
    const {
      search,
      role: roleFilter,
      includeInactive,
      organizationId,
      page = 1,
      limit = 25,
    } = filters;

    // Business logic: Determine target organization
    const targetOrganizationId = this.determineTargetOrganization(
      authUser,
      organizationId
    );

    if (!targetOrganizationId && authUser.role !== 'super_admin') {
      throw new CustomError('User is not assigned to an organization', 400);
    }

    // Build where clause
    const where: UserWhereInput = {
      ...(targetOrganizationId ? { organizationId: targetOrganizationId } : {}),
      ...(includeInactive !== true ? { isActive: true } : {}),
    };

    // Add search criteria
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Add role filter
    if (roleFilter) {
      where.role = {
        is: {
          name: roleFilter,
        },
      };
    }

    // Calculate pagination
    const skip = (page - 1) * limit;
    const parsedLimit = Math.min(Math.max(limit, 1), 100);

    // Fetch users and count
    let users: UserWithRelations[];
    let total: number;

    try {
      [users, total] = await Promise.all([
        userRepository.findMany(where, {
          skip,
          take: parsedLimit,
          orderBy: { createdAt: 'desc' },
        }),
        userRepository.count(where),
      ]);
    } catch (error: any) {
      // Handle missing locationAssignments table gracefully
      if (
        error?.message?.includes('user_location_assignments') ||
        error?.code === 'P2021' ||
        error?.code === 'P2001'
      ) {
        logger.warn(
          'user_location_assignments table not found, fetching users without location assignments'
        );
        // Retry without locationAssignments
        users = await userRepository.findMany(where, {
          skip,
          take: parsedLimit,
          orderBy: { createdAt: 'desc' },
        });
        users = users.map((user) => ({ ...user, locationAssignments: [] }));
        total = await userRepository.count(where);
      } else {
        throw error;
      }
    }

    return {
      users,
      pagination: {
        page,
        limit: parsedLimit,
        total,
        pages: Math.ceil(total / parsedLimit),
      },
    };
  }

  /**
   * Create a new user
   */
  async createUser(
    input: {
      email: string;
      password?: string;
      firstName?: string;
      lastName?: string;
      name?: string;
      phone?: string;
      roleId?: string;
      role?: string;
      organizationId?: string;
      space_id?: string;
      spaceId?: string;
      organization?: string;
    },
    authUser: AuthenticatedUser
  ): Promise<UserWithRelations> {
    // Business logic: Normalize input
    const rawEmail = typeof input.email === 'string' ? input.email.trim() : '';
    const rawPassword = typeof input.password === 'string' ? input.password : '';
    const rawName = typeof input.name === 'string' ? input.name.trim() : '';
    let rawFirstName = typeof input.firstName === 'string' ? input.firstName : '';
    let rawLastName = typeof input.lastName === 'string' ? input.lastName : '';
    const rawRoleName = typeof input.role === 'string' ? input.role.trim() : '';
    let rawRoleId = typeof input.roleId === 'string' ? input.roleId.trim() : '';

    const organizationInput =
      input.organizationId ??
      input.space_id ??
      input.spaceId ??
      input.organization;
    const stringifiedOrganization =
      typeof organizationInput === 'string'
        ? organizationInput.trim()
        : typeof organizationInput === 'number'
          ? String(organizationInput)
          : undefined;
    const rawOrganizationId = stringifiedOrganization?.length
      ? stringifiedOrganization
      : undefined;
    const phone = typeof input.phone === 'string' ? input.phone : undefined;

    if (!rawEmail) {
      throw new CustomError('Email is required', 400);
    }

    // Business logic: Derive firstName/lastName from name if not provided
    if (!rawFirstName && rawName) {
      const [derivedFirst, ...remaining] = rawName
        .split(/\s+/)
        .filter((segment) => segment.length > 0);
      if (derivedFirst) {
        rawFirstName = derivedFirst;
      }
      if (!rawLastName && remaining.length > 0) {
        rawLastName = remaining.join(' ');
      }
    }

    // Business logic: Determine target organization
    const targetOrganizationId =
      authUser.role === 'super_admin'
        ? rawOrganizationId || authUser.organizationId
        : authUser.organizationId;

    if (!targetOrganizationId) {
      throw new CustomError('Organization is required to create a user', 400);
    }

    if (
      authUser.role !== 'super_admin' &&
      rawOrganizationId &&
      rawOrganizationId !== authUser.organizationId
    ) {
      throw new CustomError('Cannot create users in a different organization', 403);
    }

    // Business logic: Resolve role
    if (!rawRoleId && rawRoleName) {
      rawRoleId = await this.resolveRoleByName(rawRoleName, targetOrganizationId);
    }

    if (!rawRoleId) {
      rawRoleId = await this.getOrCreateDefaultRole(targetOrganizationId, rawRoleName);
    }

    // Business logic: Generate password if not provided
    const providedPassword = rawPassword.trim();
    const autoGeneratedPassword =
      providedPassword === '' ? this.generateTemporaryPassword() : providedPassword;

    // Business logic: Validate password strength
    const passwordValidation = securityService.validatePasswordStrength(autoGeneratedPassword);
    if (!passwordValidation.isValid) {
      throw new CustomError(
        `Password validation failed: ${passwordValidation.errors.join(', ')}`,
        400
      );
    }

    // Business logic: Check email uniqueness
    const existingUser = await userRepository.findByEmail(rawEmail);
    if (existingUser) {
      throw new CustomError('Email already exists', 409);
    }

    // Business logic: Verify role exists and belongs to organization
    const role = await roleRepository.findById(rawRoleId);

    if (!role) {
      throw new CustomError('Role not found', 404);
    }

    if (role.organizationId && role.organizationId !== targetOrganizationId) {
      throw new CustomError('Role does not belong to the target organization', 400);
    }

    // Business logic: Derive names from email if not provided
    const resolvedFirstName =
      rawFirstName.length > 0
        ? rawFirstName
        : this.deriveNameFromEmail(rawEmail);
    const resolvedLastName = rawLastName.length > 0 ? rawLastName : 'User';

    // Business logic: Hash password
    const passwordHash = await securityService.hashPassword(autoGeneratedPassword);

    // Data access: Create user via repository
    const createdUser = await userRepository.create({
      email: rawEmail,
      passwordHash,
      firstName: resolvedFirstName,
      lastName: resolvedLastName,
      phone,
      organizationId: targetOrganizationId,
      roleId: rawRoleId,
      emailVerified: false,
      passwordChangedAt: new Date(),
    });

    // Business logic: Audit logging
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
    });

    return createdUser;
  }

  /**
   * Get user profile
   */
  async getProfile(userId: string): Promise<UserWithRelations> {
    let user = await userRepository.findById(userId);

    if (!user) {
      throw new CustomError('User not found', 404);
    }

    // Handle missing locationAssignments table gracefully
    if (!user.locationAssignments) {
      user = { ...user, locationAssignments: [] };
    }

    return user;
  }

  /**
   * Update user profile
   */
  async updateProfile(
    userId: string,
    input: {
      firstName?: string;
      lastName?: string;
      phone?: string;
      profileData?: any;
      preferences?: any;
    },
    req: AuthenticatedRequest
  ): Promise<UserWithRelations> {
    const user = await userRepository.findById(userId);

    if (!user) {
      throw new CustomError('User not found', 404);
    }

    const updatedUser = await userRepository.update(userId, {
      firstName: input.firstName || user.firstName,
      lastName: input.lastName || user.lastName,
      phone: input.phone !== undefined ? input.phone : user.phone,
      profileData: input.profileData !== undefined ? input.profileData : user.profileData,
      preferences: input.preferences !== undefined ? input.preferences : user.preferences,
    });

    // Audit logging
    await auditService.log({
      userId,
      action: auditService.ACTIONS.USER_PROFILE_UPDATED,
      resource: auditService.RESOURCES.USER,
      resourceId: userId,
      details: {
        email: user.email,
        changes: {
          firstName: input.firstName,
          lastName: input.lastName,
          phone: input.phone,
          profileData: input.profileData,
          preferences: input.preferences,
        },
      },
      ipAddress: securityService.extractIPAddress(req),
      userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
    });

    return updatedUser;
  }

  /**
   * Get user sessions
   */
  async getSessions(userId: string) {
    const sessions = await sessionRepository.findActiveByUser(userId, {
      orderBy: { lastUsedAt: 'desc' },
    });

    return { 
      sessions: sessions.map(session => ({
        id: session.id,
        deviceInfo: session.deviceInfo,
        ipAddress: session.ipAddress,
        createdAt: session.createdAt,
        lastUsedAt: session.lastUsedAt,
      }))
    };
  }

  /**
   * Terminate a specific session
   */
  async terminateSession(userId: string, sessionId: string, req: AuthenticatedRequest) {
    const session = await sessionRepository.findById(sessionId);

    if (!session) {
      throw new CustomError('Session not found', 404);
    }

    if (session.userId !== userId) {
      throw new CustomError('Session does not belong to user', 403);
    }

    if (!session.isActive) {
      throw new CustomError('Session is already inactive', 400);
    }

    await sessionRepository.deactivate(sessionId);

    await auditService.log({
      userId,
      action: auditService.ACTIONS.SESSION_TERMINATED,
      resource: auditService.RESOURCES.SESSION,
      resourceId: sessionId,
      details: { sessionId },
      ipAddress: securityService.extractIPAddress(req),
      userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
    });
  }

  /**
   * Terminate all user sessions
   */
  async terminateAllSessions(userId: string, req: AuthenticatedRequest) {
    const sessions = await sessionRepository.findActiveByUser(userId);
    const terminatedCount = await sessionRepository.deactivateAllForUser(userId);

    await auditService.log({
      userId,
      action: auditService.ACTIONS.SESSION_TERMINATED,
      resource: auditService.RESOURCES.SESSION,
      details: {
        terminatedSessions: sessions.length,
        allSessions: true,
      },
      ipAddress: securityService.extractIPAddress(req),
      userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
    });

      return { terminatedCount };
  }

  /**
   * Get user audit logs
   */
  async getAuditLogs(userId: string, limit: number = 50, offset: number = 0) {
    return auditService.getUserAuditLogs(userId, limit, offset);
  }

  /**
   * Assign user to location
   */
  async assignToLocation(
    userId: string,
    locationId: string,
    assignerId: string,
    req: AuthenticatedRequest
  ) {
    // Business logic: Verify user and location exist and are in same organization
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    const location = await locationRepository.findById(locationId);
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

        return assignment;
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

    return assignment;
  }

  /**
   * Unassign user from location
   */
  async unassignFromLocation(
    userId: string,
    locationId: string,
    unassignerId: string,
    req: AuthenticatedRequest
  ) {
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
  }

  /**
   * Get user location assignments
   */
  async getLocationAssignments(userId: string) {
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

    return { assignments };
  }

  // Private helper methods

  private determineTargetOrganization(
    authUser: AuthenticatedUser,
    requestedOrganizationId?: string
  ): string | null | undefined {
    if (authUser.role === 'super_admin' && requestedOrganizationId) {
      return requestedOrganizationId;
    }
    return authUser.organizationId;
  }

  private async resolveRoleByName(
    roleName: string,
    organizationId: string
  ): Promise<string | null> {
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

    const candidates = buildRoleNameCandidates(roleName);
    if (candidates.length === 0) {
      return null;
    }

    // Try organization-specific role first
    for (const candidate of candidates) {
      const role = await roleRepository.findByNameAndOrganization(candidate, organizationId);
      if (role) {
        return role.id;
      }
    }

    // Fallback to system role
    for (const candidate of candidates) {
      const role = await roleRepository.findByNameAndOrganization(candidate, null);
      if (role) {
        return role.id;
      }
    }

    return null;
  }

  private async getOrCreateDefaultRole(
    organizationId: string,
    roleName?: string
  ): Promise<string> {
    const fallbackInput = (roleName && roleName.trim().length > 0 ? roleName : 'staff').trim();
    const normalizedFallback = fallbackInput
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'staff';
    const displayName =
      roleName && roleName.trim().length > 0
        ? roleName.trim()
        : normalizedFallback.charAt(0).toUpperCase() + normalizedFallback.slice(1);

    const fallbackRole = await roleRepository.upsertByNameAndOrganization(
      normalizedFallback,
      organizationId ?? null,
      {
        name: normalizedFallback,
        description: `Automatically created role mapped from legacy input "${displayName}"`,
        permissions: [],
        organizationId: organizationId ?? null,
        isSystemRole: !organizationId,
      },
      {} // No update needed
    );

    return fallbackRole.id;
  }

  private generateTemporaryPassword(): string {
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
  }

  private deriveNameFromEmail(value: string): string {
    const localPart = value.split('@')[0] || 'user';
    const sanitized = localPart.replace(/[^a-zA-Z0-9]+/g, ' ').trim();
    if (sanitized.length === 0) {
      return 'User';
    }
    return sanitized
      .split(' ')
      .map((segment) =>
        segment.length > 0 ? segment[0].toUpperCase() + segment.slice(1).toLowerCase() : ''
      )
      .join(' ')
      .trim();
  }
}

// Export singleton instance
export const userService = new UserService();

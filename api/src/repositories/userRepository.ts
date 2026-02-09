import { PrismaClient, User, Prisma } from '@prisma/client';
import { BaseRepository } from './base/BaseRepository';
import { FindManyOptions } from './base/IRepository';

/**
 * User entity with relations
 */
export type UserWithRelations = User & {
  role?: {
    id: string;
    name: string;
    description: string | null;
    permissions: Prisma.JsonValue;
  };
  organization?: {
    id: string;
    name: string;
  };
  locationAssignments?: Array<{
    id: string;
    locationId: string;
    assignedAt: Date;
    location?: {
      id: string;
      name: string;
      address: Prisma.JsonValue;
    };
  }>;
};

/**
 * Input types for repository operations
 */
export type CreateUserInput = {
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  organizationId: string;
  roleId: string;
  emailVerified?: boolean;
  passwordChangedAt?: Date;
  profileData?: Prisma.JsonValue;
  preferences?: Prisma.JsonValue;
};

export type UpdateUserInput = {
  firstName?: string;
  lastName?: string;
  phone?: string | null;
  isActive?: boolean;
  emailVerified?: boolean;
  profileData?: Prisma.JsonValue;
  preferences?: Prisma.JsonValue;
  lastLoginAt?: Date;
  failedLoginAttempts?: number;
  lockedUntil?: Date | null;
  passwordHash?: string;
  passwordChangedAt?: Date;
};

export type UserWhereInput = Prisma.UserWhereInput;

/**
 * User Repository - handles all database operations for User entity
 */
export class UserRepository extends BaseRepository<
  UserWithRelations,
  CreateUserInput,
  UpdateUserInput,
  UserWhereInput
> {
  /**
   * Find user by ID with relations
   */
  async findById(id: string): Promise<UserWithRelations | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        role: {
          select: {
            id: true,
            name: true,
            description: true,
            permissions: true,
          },
        },
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        locationAssignments: {
          where: { isActive: true },
          select: {
            id: true,
            locationId: true,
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

    return user as UserWithRelations | null;
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<UserWithRelations | null> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        role: {
          select: {
            id: true,
            name: true,
            description: true,
            permissions: true,
          },
        },
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return user as UserWithRelations | null;
  }

  /**
   * Find many users with optional filtering and pagination
   */
  async findMany(
    where?: UserWhereInput,
    options?: FindManyOptions
  ): Promise<UserWithRelations[]> {
    const users = await this.prisma.user.findMany({
      where,
      skip: options?.skip,
      take: options?.take,
      orderBy: options?.orderBy || { createdAt: 'desc' },
      include: {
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
    });

    return users as UserWithRelations[];
  }

  /**
   * Create a new user
   */
  async create(data: CreateUserInput): Promise<UserWithRelations> {
    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        passwordHash: data.passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        organizationId: data.organizationId,
        roleId: data.roleId,
        emailVerified: data.emailVerified ?? false,
        passwordChangedAt: data.passwordChangedAt ?? new Date(),
        profileData: data.profileData,
        preferences: data.preferences,
      },
      include: {
        role: {
          select: {
            id: true,
            name: true,
            description: true,
            permissions: true,
          },
        },
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return user as UserWithRelations;
  }

  /**
   * Update an existing user
   */
  async update(id: string, data: UpdateUserInput): Promise<UserWithRelations> {
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        ...(data.firstName !== undefined && { firstName: data.firstName }),
        ...(data.lastName !== undefined && { lastName: data.lastName }),
        ...(data.phone !== undefined && { phone: data.phone }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.emailVerified !== undefined && { emailVerified: data.emailVerified }),
        ...(data.profileData !== undefined && { profileData: data.profileData }),
        ...(data.preferences !== undefined && { preferences: data.preferences }),
        ...(data.lastLoginAt !== undefined && { lastLoginAt: data.lastLoginAt }),
        ...(data.failedLoginAttempts !== undefined && { failedLoginAttempts: data.failedLoginAttempts }),
        ...(data.lockedUntil !== undefined && { lockedUntil: data.lockedUntil }),
        ...(data.passwordHash !== undefined && { passwordHash: data.passwordHash }),
        ...(data.passwordChangedAt !== undefined && { passwordChangedAt: data.passwordChangedAt }),
      },
      include: {
        role: {
          select: {
            id: true,
            name: true,
            description: true,
            permissions: true,
          },
        },
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return user as UserWithRelations;
  }

  /**
   * Delete a user (hard delete)
   */
  async delete(id: string): Promise<void> {
    await this.prisma.user.delete({
      where: { id },
    });
  }

  /**
   * Count users matching the where clause
   */
  async count(where?: UserWhereInput): Promise<number> {
    return this.prisma.user.count({ where });
  }

  /**
   * Find users by organization ID
   */
  async findByOrganization(
    organizationId: string,
    options?: FindManyOptions
  ): Promise<UserWithRelations[]> {
    return this.findMany(
      { organizationId },
      options
    );
  }

  /**
   * Find users by role
   */
  async findByRole(
    roleId: string,
    options?: FindManyOptions
  ): Promise<UserWithRelations[]> {
    return this.findMany(
      { roleId },
      options
    );
  }

  /**
   * Search users by email, firstName, or lastName
   */
  async search(
    searchTerm: string,
    organizationId?: string,
    options?: FindManyOptions
  ): Promise<UserWithRelations[]> {
    const where: UserWhereInput = {
      ...(organizationId && { organizationId }),
      OR: [
        { email: { contains: searchTerm, mode: 'insensitive' } },
        { firstName: { contains: searchTerm, mode: 'insensitive' } },
        { lastName: { contains: searchTerm, mode: 'insensitive' } },
      ],
    };

    return this.findMany(where, options);
  }

  /**
   * Find active users only
   */
  async findActive(
    organizationId?: string,
    options?: FindManyOptions
  ): Promise<UserWithRelations[]> {
    const where: UserWhereInput = {
      isActive: true,
      ...(organizationId && { organizationId }),
    };

    return this.findMany(where, options);
  }

  /**
   * Update user's last login timestamp
   */
  async updateLastLogin(id: string): Promise<UserWithRelations> {
    return this.update(id, {
      lastLoginAt: new Date(),
    });
  }

  /**
   * Increment failed login attempts
   */
  async incrementFailedLoginAttempts(id: string): Promise<UserWithRelations> {
    const user = await this.findById(id);
    if (!user) {
      throw new Error('User not found');
    }

    return this.update(id, {
      failedLoginAttempts: (user.failedLoginAttempts || 0) + 1,
    });
  }

  /**
   * Reset failed login attempts
   */
  async resetFailedLoginAttempts(id: string): Promise<UserWithRelations> {
    return this.update(id, {
      failedLoginAttempts: 0,
      lockedUntil: null,
    });
  }

  /**
   * Lock user account
   */
  async lockAccount(id: string, lockedUntil: Date): Promise<UserWithRelations> {
    return this.update(id, {
      lockedUntil,
    });
  }

  /**
   * Unlock user account
   */
  async unlockAccount(id: string): Promise<UserWithRelations> {
    return this.update(id, {
      lockedUntil: null,
      failedLoginAttempts: 0,
    });
  }
}

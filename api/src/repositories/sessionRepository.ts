import { PrismaClient, Session, Prisma } from '@prisma/client';
import { BaseRepository } from './base/BaseRepository';
import { FindManyOptions } from './base/IRepository';

/**
 * Session entity with relations
 */
export type SessionWithRelations = Session & {
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
};

/**
 * Input types for repository operations
 */
export type CreateSessionInput = {
  userId: string;
  refreshToken: string;
  accessToken: string;
  expiresAt: Date;
  deviceInfo: Prisma.JsonValue;
  ipAddress: string;
  isActive?: boolean;
};

export type UpdateSessionInput = {
  refreshToken?: string;
  accessToken?: string;
  expiresAt?: Date;
  isActive?: boolean;
  lastUsedAt?: Date;
};

export type SessionWhereInput = Prisma.SessionWhereInput;

/**
 * Session Repository - handles all database operations for Session entity
 */
export class SessionRepository extends BaseRepository<
  SessionWithRelations,
  CreateSessionInput,
  UpdateSessionInput,
  SessionWhereInput
> {
  /**
   * Find session by ID with relations
   */
  async findById(id: string): Promise<SessionWithRelations | null> {
    const session = await this.prisma.session.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return session as SessionWithRelations | null;
  }

  /**
   * Find many sessions with optional filtering and pagination
   */
  async findMany(
    where?: SessionWhereInput,
    options?: FindManyOptions
  ): Promise<SessionWithRelations[]> {
    const sessions = await this.prisma.session.findMany({
      where,
      skip: options?.skip,
      take: options?.take,
      orderBy: options?.orderBy || { lastUsedAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return sessions as SessionWithRelations[];
  }

  /**
   * Create a new session
   */
  async create(data: CreateSessionInput): Promise<SessionWithRelations> {
    const session = await this.prisma.session.create({
      data: {
        userId: data.userId,
        refreshToken: data.refreshToken,
        accessToken: data.accessToken,
        expiresAt: data.expiresAt,
        deviceInfo: data.deviceInfo,
        ipAddress: data.ipAddress,
        isActive: data.isActive ?? true,
        lastUsedAt: new Date(),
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
      },
    });

    return session as SessionWithRelations;
  }

  /**
   * Update an existing session
   */
  async update(
    id: string,
    data: UpdateSessionInput
  ): Promise<SessionWithRelations> {
    const session = await this.prisma.session.update({
      where: { id },
      data: {
        ...(data.refreshToken !== undefined && { refreshToken: data.refreshToken }),
        ...(data.accessToken !== undefined && { accessToken: data.accessToken }),
        ...(data.expiresAt !== undefined && { expiresAt: data.expiresAt }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.lastUsedAt !== undefined && { lastUsedAt: data.lastUsedAt }),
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
      },
    });

    return session as SessionWithRelations;
  }

  /**
   * Delete a session (hard delete)
   */
  async delete(id: string): Promise<void> {
    await this.prisma.session.delete({
      where: { id },
    });
  }

  /**
   * Count sessions matching the where clause
   */
  async count(where?: SessionWhereInput): Promise<number> {
    return this.prisma.session.count({ where });
  }

  /**
   * Find active sessions by user
   */
  async findActiveByUser(
    userId: string,
    options?: FindManyOptions
  ): Promise<SessionWithRelations[]> {
    return this.findMany(
      {
        userId,
        isActive: true,
        expiresAt: { gt: new Date() },
      },
      options
    );
  }

  /**
   * Find expired sessions
   */
  async findExpired(
    options?: FindManyOptions
  ): Promise<SessionWithRelations[]> {
    return this.findMany(
      {
        expiresAt: { lt: new Date() },
      },
      options
    );
  }

  /**
   * Find session by refresh token
   */
  async findByRefreshToken(
    refreshToken: string
  ): Promise<SessionWithRelations | null> {
    const session = await this.prisma.session.findFirst({
      where: {
        refreshToken,
        isActive: true,
        expiresAt: { gt: new Date() },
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
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return session as SessionWithRelations | null;
  }

  /**
   * Find session by access token
   */
  async findByAccessToken(
    accessToken: string
  ): Promise<SessionWithRelations | null> {
    const session = await this.prisma.session.findFirst({
      where: {
        accessToken,
        isActive: true,
        expiresAt: { gt: new Date() },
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
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return session as SessionWithRelations | null;
  }

  /**
   * Deactivate all sessions for a user
   */
  async deactivateAllForUser(userId: string): Promise<number> {
    const result = await this.prisma.session.updateMany({
      where: {
        userId,
        isActive: true,
      },
      data: {
        isActive: false,
      },
    });

    return result.count;
  }

  /**
   * Deactivate a specific session
   */
  async deactivate(id: string): Promise<SessionWithRelations> {
    return this.update(id, { isActive: false });
  }

  /**
   * Update last used timestamp
   */
  async updateLastUsed(id: string): Promise<SessionWithRelations> {
    return this.update(id, { lastUsedAt: new Date() });
  }

  /**
   * Clean up expired sessions (deactivate them)
   */
  async cleanupExpired(): Promise<number> {
    const result = await this.prisma.session.updateMany({
      where: {
        expiresAt: { lt: new Date() },
        isActive: true,
      },
      data: {
        isActive: false,
      },
    });

    return result.count;
  }
}

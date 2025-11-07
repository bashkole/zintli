import { prisma } from '@/config/database';
import { logger } from '@/utils/logger';

export interface AuditLogData {
  userId?: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: any;
  ipAddress?: string;
  userAgent?: string;
}

export class AuditService {
  async log(data: AuditLogData): Promise<void> {
    try {
      await prisma.auditLog.create({
        data: {
          userId: data.userId,
          action: data.action,
          resource: data.resource,
          resourceId: data.resourceId,
          details: data.details,
          ipAddress: data.ipAddress,
          userAgent: data.userAgent,
        },
      });
    } catch (error) {
      logger.error('Failed to create audit log', { error, data });
    }
  }

  async getUserAuditLogs(userId: string, limit: number = 50, offset: number = 0) {
    try {
      const logs = await prisma.auditLog.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        select: {
          id: true,
          action: true,
          resource: true,
          resourceId: true,
          details: true,
          ipAddress: true,
          userAgent: true,
          createdAt: true,
        },
      });

      const total = await prisma.auditLog.count({
        where: { userId },
      });

      return {
        logs,
        total,
        limit,
        offset,
      };
    } catch (error) {
      logger.error('Failed to fetch user audit logs', { error, userId });
      throw error;
    }
  }

  async getSystemAuditLogs(limit: number = 100, offset: number = 0) {
    try {
      const logs = await prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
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

      const total = await prisma.auditLog.count();

      return {
        logs,
        total,
        limit,
        offset,
      };
    } catch (error) {
      logger.error('Failed to fetch system audit logs', { error });
      throw error;
    }
  }

  // Common audit actions
  static readonly ACTIONS = {
    USER_LOGIN: 'USER_LOGIN',
    USER_LOGOUT: 'USER_LOGOUT',
    USER_REGISTER: 'USER_REGISTER',
    USER_EMAIL_VERIFIED: 'USER_EMAIL_VERIFIED',
    USER_PASSWORD_CHANGED: 'USER_PASSWORD_CHANGED',
    USER_PASSWORD_RESET_REQUESTED: 'USER_PASSWORD_RESET_REQUESTED',
    USER_PASSWORD_RESET_COMPLETED: 'USER_PASSWORD_RESET_COMPLETED',
    USER_PROFILE_UPDATED: 'USER_PROFILE_UPDATED',
    USER_ACCOUNT_LOCKED: 'USER_ACCOUNT_LOCKED',
    USER_ACCOUNT_UNLOCKED: 'USER_ACCOUNT_UNLOCKED',
    USER_ROLE_CHANGED: 'USER_ROLE_CHANGED',
    USER_LOCATION_ASSIGNED: 'USER_LOCATION_ASSIGNED',
    USER_LOCATION_UNASSIGNED: 'USER_LOCATION_UNASSIGNED',
    FAILED_LOGIN_ATTEMPT: 'FAILED_LOGIN_ATTEMPT',
    SESSION_CREATED: 'SESSION_CREATED',
    SESSION_TERMINATED: 'SESSION_TERMINATED',
    ORGANIZATION_CREATED: 'ORGANIZATION_CREATED',
    ORGANIZATION_UPDATED: 'ORGANIZATION_UPDATED',
    LOCATION_CREATED: 'LOCATION_CREATED',
    LOCATION_UPDATED: 'LOCATION_UPDATED',
    RECIPE_CREATED: 'RECIPE_CREATED',
    RECIPE_UPDATED: 'RECIPE_UPDATED',
    RECIPE_DELETED: 'RECIPE_DELETED',
  } as const;

  static readonly RESOURCES = {
    USER: 'USER',
    SESSION: 'SESSION',
    ORGANIZATION: 'ORGANIZATION',
    LOCATION: 'LOCATION',
    RECIPE: 'RECIPE',
    ROLE: 'ROLE',
    EMAIL_VERIFICATION: 'EMAIL_VERIFICATION',
    PASSWORD_RESET: 'PASSWORD_RESET',
  } as const;
}

export const auditService = new AuditService();

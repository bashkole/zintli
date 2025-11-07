import { Request, Response, NextFunction } from 'express';
import { prisma } from '@/config/database';
import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { auditService } from '@/services/auditService';
import { securityService } from '@/services/securityService';
import { AuthenticatedRequest } from '@/api/middleware/auth';

export const userController = {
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

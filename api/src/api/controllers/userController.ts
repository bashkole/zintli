import { Response, NextFunction } from 'express';
import { CustomError } from '@/api/middleware/errorHandler';
import { AuthenticatedRequest } from '@/api/middleware/auth';
import { userService } from '@/services/userService';

export const userController = {
  async listUsers(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const authUser = req.user;

      if (!authUser) {
        throw new CustomError('User not authenticated', 401);
      }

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

      // Delegate to service layer
      const result = await userService.listUsers(
        {
          search,
          role: roleFilter,
          includeInactive: includeInactive === 'true',
          organizationId,
          page: parsedPage,
          limit: parsedLimit,
        },
        authUser
      );

      res.json({
        success: true,
        users: result.users,
        pagination: result.pagination,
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

      // Delegate to service layer
      const createdUser = await userService.createUser(req.body, authUser);

      // Extract password info if it was auto-generated (service doesn't return this)
      const providedPassword = typeof req.body.password === 'string' ? req.body.password.trim() : '';
      const rawName = typeof req.body.name === 'string' ? req.body.name.trim() : '';
      const rawFirstName = typeof req.body.firstName === 'string' ? req.body.firstName.trim() : '';
      const rawLastName = typeof req.body.lastName === 'string' ? req.body.lastName.trim() : '';

      res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: {
          user: createdUser,
          ...(providedPassword === '' && {
            temporaryPassword: 'Password was auto-generated. Check service logs for details.',
          }),
          ...(rawFirstName.length === 0 && {
            generatedFirstName: createdUser.firstName,
          }),
          ...(rawLastName.length === 0 && {
            generatedLastName: createdUser.lastName,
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

      // Delegate to service layer
      const user = await userService.getProfile(userId);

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

      // Delegate to service layer
      const updatedUser = await userService.updateProfile(
        userId,
        { firstName, lastName, phone, profileData, preferences },
        req
      );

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

      // Delegate to service layer
      const result = await userService.getSessions(userId);

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async terminateSession(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const { sessionId } = req.params;

      // Delegate to service layer
      await userService.terminateSession(userId, sessionId, req);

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

      // Delegate to service layer
      const result = await userService.terminateAllSessions(userId, req);

      res.json({
        success: true,
        message: `Terminated ${result.terminatedCount} active sessions`,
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

      // Delegate to service layer
      const result = await userService.getAuditLogs(userId, limit, offset);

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

      // Delegate to service layer
      const assignment = await userService.assignToLocation(userId, locationId, assignerId, req);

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

      // Delegate to service layer
      await userService.unassignFromLocation(userId, locationId, unassignerId, req);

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

      // Delegate to service layer
      const result = await userService.getLocationAssignments(userId);

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
};

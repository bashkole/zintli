import { Request, Response, NextFunction } from 'express';
import { LocationService } from '@/services/locationService';
import { UserService } from '@/services/userService';
import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { prisma } from '@/config/database';

const locationService = new LocationService();
const userService = new UserService();

export const locationController = {
  async createLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const authUser = (req as any).user;
      const { name, address, city, country, postalCode, description, settings } = req.body;

      if (!authUser?.userId || !authUser?.organizationId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Build address object
      const addressObj = address ? {
        street: address,
        city,
        country,
        postalCode: postalCode || null,
      } : undefined;

      const location = await locationService.createLocation(
        {
          name,
          address: addressObj,
          description,
          settings,
          organizationId: authUser.organizationId,
        },
        authUser
      );

      res.status(201).json({
        success: true,
        message: 'Location created successfully',
        data: { location }
      });
    } catch (error) {
      next(error);
    }
  },

  async getUserLocations(req: Request, res: Response, next: NextFunction) {
    try {
      const authUser = (req as any).user;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      const result = await locationService.getUserLocations(authUser);

      res.json({
        success: true,
        data: { locations: result.locations },
      });
    } catch (error) {
      next(error);
    }
  },

  async getLocationById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const authUser = (req as any).user;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      const location = await locationService.getLocationById(id, authUser);

      res.json({
        success: true,
        data: { location },
      });
    } catch (error) {
      next(error);
    }
  },

  async updateLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const authUser = (req as any).user;
      const { name, description, address, settings } = req.body;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      const location = await locationService.updateLocation(
        id,
        { name, description, address, settings },
        authUser
      );

      res.json({
        success: true,
        message: 'Location updated successfully',
        data: { location },
      });
    } catch (error) {
      next(error);
    }
  },

  async getLocationUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const authUser = (req as any).user;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      const result = await locationService.getLocationUsers(id, authUser);

      res.json({
        success: true,
        data: { users: result.users },
      });
    } catch (error) {
      next(error);
    }
  },

  async assignUserToLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const authUser = (req as any).user;
      const { userId: targetUserId } = req.body;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Use UserService for user assignment operations
      await userService.assignToLocation(
        targetUserId,
        id,
        authUser.userId,
        req
      );

      res.status(201).json({
        success: true,
        message: 'User assigned to location successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  async removeUserFromLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const { id, userId: targetUserId } = req.params;
      const authUser = (req as any).user;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Use UserService for user unassignment operations
      await userService.unassignFromLocation(
        targetUserId,
        id,
        authUser.userId,
        req
      );

      res.json({
        success: true,
        message: 'User removed from location successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  async switchToLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const authUser = (req as any).user;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify user has access to location
      const location = await locationService.getLocationById(id, authUser);

      // Build location context
      const locationContext = {
        locationId: location.id,
        locationName: location.name,
        organizationId: location.organizationId,
        organizationName: location.organization?.name || null,
        switchedAt: new Date(),
      };

      logger.info('User switched to location context', { 
        userId: authUser.userId, 
        locationId: id 
      });

      res.json({
        success: true,
        message: 'Location context switched successfully',
        data: { locationContext },
      });
    } catch (error) {
      next(error);
    }
  },

  async deleteLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const authUser = (req as any).user;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      const result = await locationService.deleteLocation(id, authUser, req);

      res.json({
        success: true,
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  },
};

// Legacy site controller - alias for location controller for backward compatibility
// Maps legacy "site" endpoints to location endpoints
export const legacySiteController = {
  listSites: locationController.getUserLocations,
  createSite: locationController.createLocation,
  getSiteById: locationController.getLocationById,
  updateSite: locationController.updateLocation,
  partialUpdateSite: locationController.updateLocation, // PATCH uses same handler as PUT
  deleteSite: locationController.deleteLocation,
};
import { Request, Response, NextFunction } from 'express';
import { OrganizationService } from '@/services/organizationService';
import { LocationService } from '@/services/locationService';
import { userRepository } from '@/repositories';
import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';

const organizationService = new OrganizationService();
const locationService = new LocationService();

export const organizationController = {
  async getOrganizations(req: Request, res: Response, next: NextFunction) {
    try {
      const authUser = (req as any).user;
      
      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      const result = await organizationService.listOrganizations(authUser);

      res.json({
        success: true,
        data: {
          organizations: result.organizations,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  async createOrganization(req: Request, res: Response, next: NextFunction) {
    try {
      const authUser = (req as any).user;
      const { name, description, settings } = req.body;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Create organization via service
      const organization = await organizationService.createOrganization(
        { name, description, settings },
        authUser
      );

      // If user doesn't have an organization, assign them to the new one
      // This allows users to create and switch organizations
      const user = await userRepository.findById(authUser.userId);
      if (user && !user.organizationId) {
        await userRepository.update(authUser.userId, {
          organizationId: organization.id,
        });
        
        logger.info('User assigned to new organization', {
          userId: authUser.userId,
          organizationId: organization.id,
        });
      }

      res.status(201).json({
        success: true,
        message: 'Organization created successfully',
        data: { organization },
      });
    } catch (error) {
      next(error);
    }
  },

  async getOrganizationById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const authUser = (req as any).user;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      const organization = await organizationService.getOrganizationById(id, authUser);

      res.json({
        success: true,
        data: { organization },
      });
    } catch (error) {
      next(error);
    }
  },

  async updateOrganization(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const authUser = (req as any).user;
      const { name, description, settings } = req.body;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      const organization = await organizationService.updateOrganization(
        id,
        { name, description, settings },
        authUser
      );

      res.json({
        success: true,
        message: 'Organization updated successfully',
        data: { organization },
      });
    } catch (error) {
      next(error);
    }
  },

  async deleteOrganization(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const authUser = (req as any).user;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Check if organization has users - if so, use soft delete
      const organization = await organizationService.getOrganizationById(id, authUser);
      
      // Note: This check would ideally be in the service, but we need to check user count
      // For now, we'll handle soft delete in controller
      // TODO: Move this logic to service layer
      const userCount = await userRepository.count({ organizationId: id });
      
      if (userCount > 0) {
        // Soft delete (deactivate) if organization has users
        await organizationService.deactivateOrganization(id, authUser);
        
        return res.json({
          success: true,
          message: 'Organization deactivated successfully. It cannot be deleted while it has active users.',
        });
      }

      // Hard delete if no users
      await organizationService.deleteOrganization(id, authUser);

      res.json({
        success: true,
        message: 'Organization deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  // Note: Location-related endpoints should be moved to LocationController
  // Keeping them here for backward compatibility
  async getOrganizationLocations(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const authUser = (req as any).user;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify user has access to organization
      await organizationService.getOrganizationById(id, authUser);

      // Get locations using LocationService
      const result = await locationService.getOrganizationLocations(id, authUser);

      res.json({
        success: true,
        data: { locations: result.locations },
      });
    } catch (error) {
      next(error);
    }
  },

  async createLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const authUser = (req as any).user;
      const { name, description, address, settings } = req.body;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify user has access to organization
      await organizationService.getOrganizationById(id, authUser);

      // Create location using LocationService
      const addressObj = address ? {
        street: address.street || address,
        city: address.city,
        country: address.country,
        postalCode: address.postalCode || null,
      } : undefined;

      const location = await locationService.createLocation(
        {
          name,
          description: description || null,
          address: addressObj,
          settings: settings || {},
          organizationId: id,
        },
        authUser
      );

      res.status(201).json({
        success: true,
        message: 'Location created successfully',
        data: { location },
      });
    } catch (error) {
      next(error);
    }
  },
};

import { Request, Response, NextFunction } from 'express';
import { prisma } from '@/config/database';
import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';

export const organizationController = {
  async getOrganizations(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?.userId;
      
      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Get all organizations the user created OR belongs to
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { 
          organizationId: true,
          role: {
            select: { name: true }
          }
        },
      });

      if (!user) {
        throw new CustomError('User not found', 404);
      }

      // For super_admin, return all organizations
      // For other users, return organizations they created OR belong to
      // Always filter to active organizations only
      const whereClause = user.role?.name === 'super_admin' 
        ? { isActive: true }
        : {
            isActive: true,
            OR: [
              { createdBy: userId },
              { id: user.organizationId || undefined },
            ].filter(Boolean),
          };

      const organizations = await prisma.organization.findMany({
        where: whereClause,
        include: {
          locations: {
            where: { isActive: true },
            select: {
              id: true,
              name: true,
              address: true,
              isActive: true,
              createdAt: true,
            },
          },
          _count: {
            select: {
              users: true,
              locations: true,
              recipes: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      res.json({
        success: true,
        data: {
          organizations: organizations,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  async createOrganization(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?.userId;
      const { name, description, settings } = req.body;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Check if organization name already exists (case-insensitive)
      // Get all organizations and do case-insensitive comparison
      const allOrgs = await prisma.organization.findMany({
        select: { id: true, name: true },
      });
      
      const trimmedName = name.trim();
      const existingOrg = allOrgs.find(
        org => org.name.toLowerCase().trim() === trimmedName.toLowerCase()
      );

      if (existingOrg) {
        throw new CustomError('Organization name already exists', 409);
      }

      // Get user to check if they already have an organization
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { organizationId: true },
      });

      // Create organization
      const organization = await prisma.organization.create({
        data: {
          name,
          settings: settings || {},
          createdBy: userId,
        },
        include: {
          locations: true,
          _count: {
            select: {
              users: true,
              locations: true,
              recipes: true,
            },
          },
        },
      });

      // If user doesn't have an organization, assign them to the new one
      // This allows users to create and switch organizations
      if (!user?.organizationId) {
        await prisma.user.update({
          where: { id: userId },
          data: { organizationId: organization.id },
        });
        
        logger.info('User assigned to new organization', {
          userId,
          organizationId: organization.id,
        });
      }

      logger.info('Organization created successfully', { 
        organizationId: organization.id, 
        name: organization.name,
        createdBy: userId 
      });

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
      const userId = (req as any).user?.userId;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify user belongs to organization
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { organizationId: true },
      });

      if (!user || user.organizationId !== id) {
        throw new CustomError('Access denied to organization', 403);
      }

      const organization = await prisma.organization.findUnique({
        where: { id },
        include: {
          locations: {
            where: { isActive: true },
            select: {
              id: true,
              name: true,
              address: true,
              isActive: true,
              createdAt: true,
            },
          },
          _count: {
            select: {
              users: true,
              locations: true,
            },
          },
        },
      });

      if (!organization) {
        throw new CustomError('Organization not found', 404);
      }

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
      const userId = (req as any).user?.userId;
      const { name, description, settings } = req.body;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify user belongs to organization and has permission to update
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          role: true,
        },
      });

      if (!user || user.organizationId !== id) {
        throw new CustomError('Access denied to organization', 403);
      }

      // Check if user has permission to update organization
      if (!['super_admin', 'organization_admin'].includes(user.role.name)) {
        throw new CustomError('Insufficient permissions to update organization', 403);
      }

      // Check if new name conflicts with existing organization
      if (name) {
        const existingOrg = await prisma.organization.findFirst({
          where: {
            name,
            id: { not: id },
          },
        });

        if (existingOrg) {
          throw new CustomError('Organization name already exists', 409);
        }
      }

      const organization = await prisma.organization.update({
        where: { id },
        data: {
          ...(name && { name }),
          ...(description !== undefined && { description }),
          ...(settings && { settings }),
        },
        include: {
          locations: {
            where: { isActive: true },
          },
        },
      });

      logger.info('Organization updated successfully', { 
        organizationId: organization.id, 
        updatedBy: userId 
      });

      res.json({
        success: true,
        message: 'Organization updated successfully',
        data: { organization },
      });
    } catch (error) {
      next(error);
    }
  },

  async getOrganizationLocations(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = (req as any).user?.userId;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify user belongs to organization
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { organizationId: true },
      });

      if (!user || user.organizationId !== id) {
        throw new CustomError('Access denied to organization', 403);
      }

      const locations = await prisma.location.findMany({
        where: {
          organizationId: id,
          isActive: true,
        },
        select: {
          id: true,
          name: true,
          description: true,
          address: true,
          settings: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              userAssignments: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      res.json({
        success: true,
        data: { locations },
      });
    } catch (error) {
      next(error);
    }
  },

  async createLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = (req as any).user?.userId;
      const { name, description, address, settings } = req.body;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify user belongs to organization and has permission to create locations
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          role: true,
        },
      });

      if (!user || user.organizationId !== id) {
        throw new CustomError('Access denied to organization', 403);
      }

      // Check if user has permission to create locations
      if (!['super_admin', 'organization_admin', 'operations_manager'].includes(user.role.name)) {
        throw new CustomError('Insufficient permissions to create locations', 403);
      }

      // Check if location name already exists in organization
      const existingLocation = await prisma.location.findFirst({
        where: {
          name,
          organizationId: id,
        },
      });

      if (existingLocation) {
        throw new CustomError('Location name already exists in organization', 409);
      }

      const location = await prisma.location.create({
        data: {
          name,
          description,
          address,
          settings: settings || {},
          organizationId: id,
          createdBy: userId,
        },
      });

      logger.info('Location created successfully', { 
        locationId: location.id, 
        name: location.name,
        organizationId: id,
        createdBy: userId 
      });

      res.status(201).json({
        success: true,
        message: 'Location created successfully',
        data: { location },
      });
    } catch (error) {
      next(error);
    }
  },

  async deleteOrganization(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = (req as any).user?.userId;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify user has permission to delete
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          role: true,
        },
      });

      if (!user) {
        throw new CustomError('User not found', 404);
      }

      // Check if organization exists and user has access
      const organization = await prisma.organization.findUnique({
        where: { id },
        include: {
          _count: {
            select: {
              users: true,
              locations: true,
              recipes: true,
            },
          },
        },
      });

      if (!organization) {
        throw new CustomError('Organization not found', 404);
      }

      // Only allow deletion if:
      // 1. User is super_admin, OR
      // 2. User created the organization, OR
      // 3. User belongs to the organization and is organization_admin
      const canDelete = 
        user.role?.name === 'super_admin' ||
        organization.createdBy === userId ||
        (user.organizationId === id && ['organization_admin', 'super_admin'].includes(user.role?.name || ''));

      if (!canDelete) {
        throw new CustomError('Insufficient permissions to delete organization', 403);
      }

      // Prevent deletion of demo organization
      if (id === '11111111-1111-1111-1111-111111111111' || organization.name === 'Zintli Demo Organization') {
        throw new CustomError('Cannot delete the demo organization. This is a system-protected organization.', 403);
      }

      // Check if organization has users
      if (organization._count.users > 0) {
        // Get all users in this organization
        const users = await prisma.user.findMany({
          where: { organizationId: id },
          select: { id: true, email: true },
        });

        // If there are users, we need to handle them before deletion
        // Option 1: Reassign to another organization if user created multiple
        // Option 2: Delete users (if user is the creator and only user)
        // Option 3: Soft delete (set isActive: false)
        
        // For now, we'll use soft delete for organizations with users
        // This preserves data integrity while allowing "deletion"
        await prisma.organization.update({
          where: { id },
          data: { isActive: false },
        });

        logger.info('Organization soft deleted (deactivated)', {
          organizationId: id,
          name: organization.name,
          deletedBy: userId,
          usersCount: users.length,
        });

        return res.json({
          success: true,
          message: 'Organization deactivated successfully. It cannot be deleted while it has active users.',
        });
      }

      // No users - safe to hard delete
      await prisma.organization.delete({
        where: { id },
      });

      logger.info('Organization deleted successfully', {
        organizationId: id,
        name: organization.name,
        deletedBy: userId,
      });

      res.json({
        success: true,
        message: 'Organization deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },
};

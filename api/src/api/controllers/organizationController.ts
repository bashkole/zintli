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

      // Get user's organization
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          organization: {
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
            },
          },
        },
      });

      if (!user) {
        throw new CustomError('User not found', 404);
      }

      res.json({
        success: true,
        data: {
          organization: user.organization,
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

      // Check if organization name already exists
      const existingOrg = await prisma.organization.findUnique({
        where: { name },
      });

      if (existingOrg) {
        throw new CustomError('Organization name already exists', 409);
      }

      // Create organization
      const organization = await prisma.organization.create({
        data: {
          name,
          settings: settings || {},
          createdBy: userId,
        },
        include: {
          locations: true,
        },
      });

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
};

import { Request, Response, NextFunction } from 'express';
import { prisma } from '@/config/database';
import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';

export const locationController = {
  async createLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?.userId;
      const organizationId = (req as any).user?.organizationId;

      if (!userId || !organizationId) {
        throw new CustomError('User not authenticated', 401);
      }

      const { name, address, city, country, postalCode } = req.body;

      if (!name || !address || !city || !country) {
        throw new CustomError('Name, address, city, and country are required', 400);
      }

      const location = await prisma.location.create({
        data: {
          name,
          address: {
            street: address,
            city,
            country,
            postalCode: postalCode || null,
          },
          organizationId,
          createdBy: userId,
        },
      });

      logger.info('Location created successfully', { 
        locationId: location.id, 
        name: location.name,
        createdBy: userId 
      });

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
      const userId = (req as any).user?.userId;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Get user's assigned locations
      const userLocations = await prisma.userLocationAssignment.findMany({
        where: {
          userId,
          isActive: true,
        },
        include: {
          location: {
            include: {
              organization: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
        orderBy: {
          assignedAt: 'desc',
        },
      });

      const locations = userLocations.map(assignment => ({
        ...assignment.location,
        assignedAt: assignment.assignedAt,
      }));

      res.json({
        success: true,
        data: { locations },
      });
    } catch (error) {
      next(error);
    }
  },

  async getLocationById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = (req as any).user?.userId;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify user has access to location
      const userAssignment = await prisma.userLocationAssignment.findFirst({
        where: {
          userId,
          locationId: id,
          isActive: true,
        },
      });

      if (!userAssignment) {
        throw new CustomError('Access denied to location', 403);
      }

      const location = await prisma.location.findUnique({
        where: { id },
        include: {
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
          _count: {
            select: {
              userAssignments: true,
              recipes: true,
            },
          },
        },
      });

      if (!location) {
        throw new CustomError('Location not found', 404);
      }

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
      const userId = (req as any).user?.userId;
      const { name, description, address, settings } = req.body;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify user has permission to update location
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          role: true,
          locationAssignments: {
            where: {
              locationId: id,
              isActive: true,
            },
          },
        },
      });

      if (!user) {
        throw new CustomError('User not found', 404);
      }

      // Check if user has permission (admin roles or location manager)
      const hasPermission = ['super_admin', 'organization_admin', 'operations_manager'].includes(user.role.name) ||
        (user.role.name === 'location_manager' && user.locationAssignments.length > 0);

      if (!hasPermission) {
        throw new CustomError('Insufficient permissions to update location', 403);
      }

      // Check if new name conflicts with existing location in same organization
      if (name) {
        const location = await prisma.location.findUnique({
          where: { id },
          select: { organizationId: true },
        });

        if (location) {
          const existingLocation = await prisma.location.findFirst({
            where: {
              name,
              organizationId: location.organizationId,
              id: { not: id },
            },
          });

          if (existingLocation) {
            throw new CustomError('Location name already exists in organization', 409);
          }
        }
      }

      const updatedLocation = await prisma.location.update({
        where: { id },
        data: {
          ...(name && { name }),
          ...(description !== undefined && { description }),
          ...(address && { address }),
          ...(settings && { settings }),
        },
        include: {
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      logger.info('Location updated successfully', { 
        locationId: updatedLocation.id, 
        updatedBy: userId 
      });

      res.json({
        success: true,
        message: 'Location updated successfully',
        data: { location: updatedLocation },
      });
    } catch (error) {
      next(error);
    }
  },

  async getLocationUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = (req as any).user?.userId;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify user has access to location
      const userAssignment = await prisma.userLocationAssignment.findFirst({
        where: {
          userId,
          locationId: id,
          isActive: true,
        },
      });

      if (!userAssignment) {
        throw new CustomError('Access denied to location', 403);
      }

      const locationUsers = await prisma.userLocationAssignment.findMany({
        where: {
          locationId: id,
          isActive: true,
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              isActive: true,
              role: {
                select: {
                  id: true,
                  name: true,
                  description: true,
                },
              },
            },
          },
        },
        orderBy: {
          assignedAt: 'desc',
        },
      });

      const users = locationUsers.map(assignment => ({
        ...assignment.user,
        assignedAt: assignment.assignedAt,
      }));

      res.json({
        success: true,
        data: { users },
      });
    } catch (error) {
      next(error);
    }
  },

  async assignUserToLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = (req as any).user?.userId;
      const { userId: targetUserId } = req.body;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify requesting user has permission to assign users
      const requestingUser = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          role: true,
          locationAssignments: {
            where: {
              locationId: id,
              isActive: true,
            },
          },
        },
      });

      if (!requestingUser) {
        throw new CustomError('User not found', 404);
      }

      // Check if user has permission (admin roles or location manager for this location)
      const hasPermission = ['super_admin', 'organization_admin', 'operations_manager'].includes(requestingUser.role.name) ||
        (requestingUser.role.name === 'location_manager' && requestingUser.locationAssignments.length > 0);

      if (!hasPermission) {
        throw new CustomError('Insufficient permissions to assign users to location', 403);
      }

      // Verify target user exists and belongs to same organization
      const targetUser = await prisma.user.findUnique({
        where: { id: targetUserId },
        include: {
          organization: true,
        },
      });

      if (!targetUser) {
        throw new CustomError('Target user not found', 404);
      }

      // Verify both users belong to same organization
      if (requestingUser.organizationId !== targetUser.organizationId) {
        throw new CustomError('Cannot assign user from different organization', 403);
      }

      // Check if assignment already exists
      const existingAssignment = await prisma.userLocationAssignment.findFirst({
        where: {
          userId: targetUserId,
          locationId: id,
        },
      });

      if (existingAssignment) {
        if (existingAssignment.isActive) {
          throw new CustomError('User already assigned to location', 409);
        } else {
          // Reactivate existing assignment
          const assignment = await prisma.userLocationAssignment.update({
            where: { id: existingAssignment.id },
            data: {
              isActive: true,
              assignedAt: new Date(),
              assignedBy: userId,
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

          logger.info('User reassigned to location', { 
            userId: targetUserId, 
            locationId: id, 
            assignedBy: userId 
          });

          return res.status(200).json({
            success: true,
            message: 'User reassigned to location successfully',
            data: { assignment },
          });
        }
      }

      // Create new assignment
      const assignment = await prisma.userLocationAssignment.create({
        data: {
          userId: targetUserId,
          locationId: id,
          assignedBy: userId,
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

      logger.info('User assigned to location', { 
        userId: targetUserId, 
        locationId: id, 
        assignedBy: userId 
      });

      res.status(201).json({
        success: true,
        message: 'User assigned to location successfully',
        data: { assignment },
      });
    } catch (error) {
      next(error);
    }
  },

  async removeUserFromLocation(req: Request, res: Response, next: NextFunction) {
    try {
      const { id, userId: targetUserId } = req.params;
      const userId = (req as any).user?.userId;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify requesting user has permission to remove users
      const requestingUser = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          role: true,
          locationAssignments: {
            where: {
              locationId: id,
              isActive: true,
            },
          },
        },
      });

      if (!requestingUser) {
        throw new CustomError('User not found', 404);
      }

      // Check if user has permission (admin roles or location manager for this location)
      const hasPermission = ['super_admin', 'organization_admin', 'operations_manager'].includes(requestingUser.role.name) ||
        (requestingUser.role.name === 'location_manager' && requestingUser.locationAssignments.length > 0);

      if (!hasPermission) {
        throw new CustomError('Insufficient permissions to remove users from location', 403);
      }

      // Find and deactivate assignment
      const assignment = await prisma.userLocationAssignment.findFirst({
        where: {
          userId: targetUserId,
          locationId: id,
          isActive: true,
        },
      });

      if (!assignment) {
        throw new CustomError('User assignment not found', 404);
      }

      await prisma.userLocationAssignment.update({
        where: { id: assignment.id },
        data: { isActive: false },
      });

      logger.info('User removed from location', { 
        userId: targetUserId, 
        locationId: id, 
        removedBy: userId 
      });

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
      const userId = (req as any).user?.userId;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Verify user has access to location
      const userAssignment = await prisma.userLocationAssignment.findFirst({
        where: {
          userId,
          locationId: id,
          isActive: true,
        },
        include: {
          location: {
            include: {
              organization: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      });

      if (!userAssignment) {
        throw new CustomError('User not assigned to location', 403);
      }

      // Update user's last accessed location (could be stored in session or user profile)
      // For now, we'll just return the location context
      const locationContext = {
        locationId: userAssignment.location.id,
        locationName: userAssignment.location.name,
        organizationId: userAssignment.location.organization.id,
        organizationName: userAssignment.location.organization.name,
        switchedAt: new Date(),
      };

      logger.info('User switched to location context', { 
        userId, 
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
};

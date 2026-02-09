import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { 
  locationRepository,
  organizationRepository,
  userRepository,
  LocationWithRelations,
  CreateLocationInput,
  UpdateLocationInput,
} from '@/repositories';
import { AuthenticatedRequest } from '@/api/middleware/auth';
import { prisma } from '@/config/database';

/**
 * Location Service - contains all business logic for location operations
 */
export class LocationService {
  /**
   * Create a new location
   */
  async createLocation(
    data: {
      name: string;
      address?: any;
      description?: string;
      settings?: any;
      organizationId: string;
    },
    authUser: { userId: string; organizationId?: string | null }
  ): Promise<LocationWithRelations> {
    // Business logic: Verify organization exists and user has access
    const organization = await organizationRepository.findById(data.organizationId);
    if (!organization) {
      throw new CustomError('Organization not found', 404);
    }

    // Check access permissions
    if (authUser.organizationId !== data.organizationId && authUser.organizationId !== null) {
      throw new CustomError('Access denied to organization', 403);
    }

    // Business logic: Check if location name already exists in organization
    const existingLocation = await locationRepository.findByNameAndOrganization(
      data.name,
      data.organizationId
    );
    if (existingLocation) {
      throw new CustomError('Location name already exists in organization', 409);
    }

    // Business logic: Validate name
    if (!data.name || data.name.trim().length === 0) {
      throw new CustomError('Location name is required', 400);
    }

    // Data access: Create location via repository
    const location = await locationRepository.create({
      name: data.name.trim(),
      address: data.address || {},
      description: data.description?.trim() || null,
      settings: data.settings || {},
      organizationId: data.organizationId,
      createdBy: authUser.userId,
      isActive: true,
    });

    logger.info('Location created', {
      locationId: location.id,
      name: location.name,
      organizationId: data.organizationId,
      createdBy: authUser.userId,
    });

    return location;
  }

  /**
   * Get location by ID with access control
   */
  async getLocationById(
    id: string,
    authUser: { userId: string; organizationId?: string | null; role?: string }
  ): Promise<LocationWithRelations> {
    const location = await locationRepository.findById(id);
    
    if (!location) {
      throw new CustomError('Location not found', 404);
    }

    // Check access permissions
    if (authUser.role !== 'super_admin') {
      // Check if user belongs to the organization
      if (authUser.organizationId !== location.organizationId) {
        // Check if user is assigned to this location
        const assignment = await prisma.userLocationAssignment.findFirst({
          where: {
            userId: authUser.userId,
            locationId: id,
            isActive: true,
          },
        });

        if (!assignment) {
          throw new CustomError('Access denied to location', 403);
        }
      }
    }

    return location;
  }

  /**
   * Update an existing location
   */
  async updateLocation(
    id: string,
    data: { name?: string; description?: string; address?: any; settings?: any },
    authUser: { userId: string; organizationId?: string | null; role?: string }
  ): Promise<LocationWithRelations> {
    // Get existing location
    const location = await this.getLocationById(id, authUser);

    // Check permissions - admin roles or location manager
    const user = await userRepository.findById(authUser.userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    const hasPermission = 
      ['super_admin', 'organization_admin', 'operations_manager'].includes(user.role?.name || '') ||
      (user.role?.name === 'location_manager' && 
       (await prisma.userLocationAssignment.findFirst({
         where: {
           userId: authUser.userId,
           locationId: id,
           isActive: true,
         },
       })) !== null);

    if (!hasPermission) {
      throw new CustomError('Insufficient permissions to update location', 403);
    }

    // Business logic: Check name uniqueness if name is being changed
    if (data.name && data.name.trim() !== location.name) {
      const existingLocation = await locationRepository.findByNameAndOrganization(
        data.name.trim(),
        location.organizationId
      );
      if (existingLocation && existingLocation.id !== id) {
        throw new CustomError('Location name already exists in organization', 409);
      }
    }

    // Build update data
    const updateData: UpdateLocationInput = {};
    if (data.name !== undefined) {
      updateData.name = data.name.trim();
    }
    if (data.description !== undefined) {
      updateData.description = data.description?.trim() || null;
    }
    if (data.address !== undefined) {
      updateData.address = data.address;
    }
    if (data.settings !== undefined) {
      updateData.settings = data.settings;
    }

    // Data access: Update location via repository
    const updatedLocation = await locationRepository.update(id, updateData);

    logger.info('Location updated', {
      locationId: id,
      updatedBy: authUser.userId,
    });

    return updatedLocation;
  }

  /**
   * List locations for a user
   */
  async getUserLocations(authUser: { userId: string }) {
    // Get user's assigned locations
    const assignments = await prisma.userLocationAssignment.findMany({
      where: {
        userId: authUser.userId,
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

    const locations = assignments.map(assignment => ({
      ...assignment.location,
      assignedAt: assignment.assignedAt,
    }));

    return { locations };
  }

  /**
   * List locations for an organization
   */
  async getOrganizationLocations(
    organizationId: string,
    authUser: { userId: string; organizationId?: string | null; role?: string }
  ) {
    // Verify user has access to organization
    if (authUser.role !== 'super_admin' && authUser.organizationId !== organizationId) {
      throw new CustomError('Access denied to organization', 403);
    }

    const locations = await locationRepository.findByOrganization(organizationId, {
      orderBy: { createdAt: 'desc' },
    });

    return { locations };
  }

  /**
   * Get users assigned to a location
   */
  async getLocationUsers(
    locationId: string,
    authUser: { userId: string }
  ) {
    // Verify user has access to location
    await this.getLocationById(locationId, authUser);

    const assignments = await prisma.userLocationAssignment.findMany({
      where: {
        locationId,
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

    const users = assignments.map(assignment => ({
      ...assignment.user,
      assignedAt: assignment.assignedAt,
    }));

    return { users };
  }

  /**
   * Deactivate a location
   */
  async deactivateLocation(
    id: string,
    authUser: { userId: string; role?: string }
  ): Promise<LocationWithRelations> {
    const location = await this.getLocationById(id, authUser);
    
    if (!location.isActive) {
      throw new CustomError('Location is already inactive', 400);
    }

    const deactivated = await locationRepository.deactivate(id);

    logger.info('Location deactivated', {
      locationId: id,
      deactivatedBy: authUser.userId,
    });

    return deactivated;
  }

  /**
   * Activate a location
   */
  async activateLocation(
    id: string,
    authUser: { userId: string; role?: string }
  ): Promise<LocationWithRelations> {
    const location = await locationRepository.findById(id);
    
    if (!location) {
      throw new CustomError('Location not found', 404);
    }

    if (location.isActive) {
      throw new CustomError('Location is already active', 400);
    }

    // Verify user has access
    await this.getLocationById(id, authUser);

    const activated = await locationRepository.activate(id);

    logger.info('Location activated', {
      locationId: id,
      activatedBy: authUser.userId,
    });

    return activated;
  }
}

import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { 
  organizationRepository,
  userRepository,
  OrganizationWithRelations,
  CreateOrganizationInput,
  UpdateOrganizationInput,
} from '@/repositories';
import { AuthenticatedRequest } from '@/api/middleware/auth';

/**
 * Organization Service - contains all business logic for organization operations
 */
export class OrganizationService {
  /**
   * List organizations accessible to the authenticated user
   */
  async listOrganizations(authUser: { userId: string; role: string; organizationId?: string | null }) {
    // Get user to check role and organization
    const user = await userRepository.findById(authUser.userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    // Build where clause based on user role
    let where: any;
    
    if (user.role?.name === 'super_admin') {
      // Super admin can see all active organizations
      where = { isActive: true };
    } else {
      // Regular users can see organizations they created OR belong to
      const orConditions: any[] = [];
      
      if (authUser.userId) {
        orConditions.push({ createdBy: authUser.userId });
      }
      
      if (user.organizationId) {
        orConditions.push({ id: user.organizationId });
      }
      
      where = {
        isActive: true,
        ...(orConditions.length > 0 ? { OR: orConditions } : {}),
      };
    }

    const organizations = await organizationRepository.findMany(where, {
      orderBy: { createdAt: 'desc' },
    });

    return { organizations };
  }

  /**
   * Get organization by ID
   */
  async getOrganizationById(id: string, authUser: { userId: string; role: string; organizationId?: string | null }) {
    const organization = await organizationRepository.findById(id);
    
    if (!organization) {
      throw new CustomError('Organization not found', 404);
    }

    // Check access permissions
    if (authUser.role !== 'super_admin') {
      const user = await userRepository.findById(authUser.userId);
      if (!user) {
        throw new CustomError('User not found', 404);
      }

      const canAccess = 
        organization.createdBy === authUser.userId ||
        organization.id === user.organizationId;

      if (!canAccess) {
        throw new CustomError('Access denied', 403);
      }
    }

    return organization;
  }

  /**
   * Create a new organization
   */
  async createOrganization(
    data: { name: string; description?: string; settings?: any },
    authUser: { userId: string }
  ): Promise<OrganizationWithRelations> {
    // Business logic: Check if organization name already exists
    const existingOrg = await organizationRepository.findByName(data.name);
    if (existingOrg) {
      throw new CustomError('Organization name already exists', 409);
    }

    // Business logic: Validate name
    if (!data.name || data.name.trim().length === 0) {
      throw new CustomError('Organization name is required', 400);
    }

    // Data access: Create organization via repository
    const organization = await organizationRepository.create({
      name: data.name.trim(),
      description: data.description?.trim() || null,
      settings: data.settings || {},
      createdBy: authUser.userId,
      isActive: true,
    });

    logger.info('Organization created', {
      organizationId: organization.id,
      name: organization.name,
      createdBy: authUser.userId,
    });

    return organization;
  }

  /**
   * Update an existing organization
   */
  async updateOrganization(
    id: string,
    data: { name?: string; description?: string; settings?: any },
    authUser: { userId: string; role: string; organizationId?: string | null }
  ): Promise<OrganizationWithRelations> {
    // Get existing organization
    const organization = await organizationRepository.findById(id);
    if (!organization) {
      throw new CustomError('Organization not found', 404);
    }

    // Check access permissions
    if (authUser.role !== 'super_admin') {
      const user = await userRepository.findById(authUser.userId);
      if (!user) {
        throw new CustomError('User not found', 404);
      }

      const canAccess = 
        organization.createdBy === authUser.userId ||
        organization.id === user.organizationId;

      if (!canAccess) {
        throw new CustomError('Access denied', 403);
      }
    }

    // Business logic: Check name uniqueness if name is being changed
    if (data.name && data.name.trim() !== organization.name) {
      const existingOrg = await organizationRepository.findByName(data.name.trim());
      if (existingOrg && existingOrg.id !== id) {
        throw new CustomError('Organization name already exists', 409);
      }
    }

    // Build update data
    const updateData: UpdateOrganizationInput = {};
    if (data.name !== undefined) {
      updateData.name = data.name.trim();
    }
    if (data.description !== undefined) {
      updateData.description = data.description?.trim() || null;
    }
    if (data.settings !== undefined) {
      updateData.settings = data.settings;
    }

    // Data access: Update organization via repository
    const updatedOrganization = await organizationRepository.update(id, updateData);

    logger.info('Organization updated', {
      organizationId: id,
      updatedBy: authUser.userId,
    });

    return updatedOrganization;
  }

  /**
   * Delete an organization
   */
  async deleteOrganization(
    id: string,
    authUser: { userId: string; role: string }
  ): Promise<void> {
    // Get organization
    const organization = await organizationRepository.findById(id);
    if (!organization) {
      throw new CustomError('Organization not found', 404);
    }

    // Check permissions - only super_admin can delete
    if (authUser.role !== 'super_admin') {
      throw new CustomError('Only super admins can delete organizations', 403);
    }

    // Business logic: Check if organization has active users or locations
    // Note: This would require checking relations, but for now we'll allow deletion
    // In production, you might want to soft delete instead

    // Data access: Delete organization via repository
    await organizationRepository.delete(id);

    logger.info('Organization deleted', {
      organizationId: id,
      deletedBy: authUser.userId,
    });
  }

  /**
   * Deactivate an organization
   */
  async deactivateOrganization(
    id: string,
    authUser: { userId: string; role: string; organizationId?: string | null }
  ): Promise<OrganizationWithRelations> {
    const organization = await this.getOrganizationById(id, authUser);
    
    if (!organization.isActive) {
      throw new CustomError('Organization is already inactive', 400);
    }

    const deactivated = await organizationRepository.deactivate(id);

    logger.info('Organization deactivated', {
      organizationId: id,
      deactivatedBy: authUser.userId,
    });

    return deactivated;
  }

  /**
   * Activate an organization
   */
  async activateOrganization(
    id: string,
    authUser: { userId: string; role: string }
  ): Promise<OrganizationWithRelations> {
    const organization = await organizationRepository.findById(id);
    
    if (!organization) {
      throw new CustomError('Organization not found', 404);
    }

    if (organization.isActive) {
      throw new CustomError('Organization is already active', 400);
    }

    // Only super_admin can activate organizations
    if (authUser.role !== 'super_admin') {
      throw new CustomError('Only super admins can activate organizations', 403);
    }

    const activated = await organizationRepository.activate(id);

    logger.info('Organization activated', {
      organizationId: id,
      activatedBy: authUser.userId,
    });

    return activated;
  }
}

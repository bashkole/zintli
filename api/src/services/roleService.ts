import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { 
  roleRepository,
  userRepository,
  RoleWithRelations,
  CreateRoleInput,
  UpdateRoleInput,
} from '@/repositories';
import { ROLE_PERMISSIONS } from './rbacService';

/**
 * Role Service - contains all business logic for role operations
 */
export class RoleService {
  /**
   * List roles for an organization
   */
  async listRoles(
    organizationId: string | null,
    authUser: { userId: string; organizationId?: string | null }
  ) {
    // Get user to check organization
    const user = await userRepository.findById(authUser.userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    const targetOrganizationId = organizationId || user.organizationId;

    // Build where clause - include organization roles and system roles
    const roles = await roleRepository.findMany({
      OR: [
        { organizationId: targetOrganizationId },
        { isSystemRole: true },
      ],
    }, {
      orderBy: [
        { isSystemRole: 'desc' },
        { name: 'asc' },
      ],
    });

    // Add default permissions for system roles
    const rolesWithPermissions = roles.map(role => ({
      ...role,
      effectivePermissions: role.isSystemRole 
        ? ROLE_PERMISSIONS[role.name] || []
        : (role.permissions as any) || [],
    }));

    return { roles: rolesWithPermissions };
  }

  /**
   * Get role by ID
   */
  async getRoleById(
    roleId: string,
    authUser: { userId: string; organizationId?: string | null }
  ): Promise<RoleWithRelations & { effectivePermissions: any[] }> {
    const role = await roleRepository.findById(roleId);
    
    if (!role) {
      throw new CustomError('Role not found', 404);
    }

    // Check access permissions
    if (authUser.organizationId && role.organizationId && authUser.organizationId !== role.organizationId) {
      throw new CustomError('Access denied to role', 403);
    }

    // Get users with this role for the response
    const users = await userRepository.findMany({
      roleId: roleId,
    }, {
      take: 100, // Limit to prevent large responses
    });

    const roleWithPermissions = {
      ...role,
      users: users.map(u => ({
        id: u.id,
        email: u.email,
        firstName: u.firstName,
        lastName: u.lastName,
        isActive: u.isActive,
      })),
      effectivePermissions: role.isSystemRole 
        ? ROLE_PERMISSIONS[role.name] || []
        : (role.permissions as any) || [],
    };

    return roleWithPermissions;
  }

  /**
   * Create a new role
   */
  async createRole(
    data: { name: string; description?: string; permissions?: any[] },
    authUser: { userId: string; organizationId?: string | null }
  ): Promise<RoleWithRelations> {
    // Get user to get organization
    const user = await userRepository.findById(authUser.userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    // Business logic: Validate name
    if (!data.name || data.name.trim().length === 0) {
      throw new CustomError('Role name is required', 400);
    }

    // Business logic: Check if role name already exists in organization
    const existingRole = await roleRepository.findByNameAndOrganization(
      data.name.trim(),
      user.organizationId
    );

    if (existingRole) {
      throw new CustomError('Role name already exists in this organization', 409);
    }

    // Data access: Create role via repository
    const role = await roleRepository.create({
      name: data.name.trim(),
      description: data.description?.trim() || null,
      permissions: data.permissions || [],
      organizationId: user.organizationId,
      isSystemRole: false,
    });

    logger.info('Role created', {
      roleId: role.id,
      name: role.name,
      organizationId: user.organizationId,
      createdBy: authUser.userId,
    });

    return role;
  }

  /**
   * Update an existing role
   */
  async updateRole(
    roleId: string,
    data: { name?: string; description?: string; permissions?: any[] },
    authUser: { userId: string; organizationId?: string | null }
  ): Promise<RoleWithRelations> {
    // Get existing role
    const existingRole = await roleRepository.findById(roleId);
    if (!existingRole) {
      throw new CustomError('Role not found', 404);
    }

    // Business logic: Cannot modify system roles
    if (existingRole.isSystemRole) {
      throw new CustomError('Cannot modify system roles', 403);
    }

    // Check access permissions
    if (authUser.organizationId && existingRole.organizationId && authUser.organizationId !== existingRole.organizationId) {
      throw new CustomError('Access denied to role', 403);
    }

    // Business logic: Check name uniqueness if name is being changed
    if (data.name && data.name.trim() !== existingRole.name) {
      const conflictingRole = await roleRepository.findByNameAndOrganization(
        data.name.trim(),
        existingRole.organizationId
      );

      if (conflictingRole && conflictingRole.id !== roleId) {
        throw new CustomError('Role name already exists in this organization', 409);
      }
    }

    // Build update data
    const updateData: UpdateRoleInput = {};
    if (data.name !== undefined) {
      updateData.name = data.name.trim();
    }
    if (data.description !== undefined) {
      updateData.description = data.description?.trim() || null;
    }
    if (data.permissions !== undefined) {
      updateData.permissions = data.permissions;
    }

    // Data access: Update role via repository
    const updatedRole = await roleRepository.update(roleId, updateData);

    logger.info('Role updated', {
      roleId,
      updatedBy: authUser.userId,
    });

    return updatedRole;
  }

  /**
   * Delete a role
   */
  async deleteRole(
    roleId: string,
    authUser: { userId: string; organizationId?: string | null }
  ): Promise<void> {
    // Get role
    const role = await roleRepository.findById(roleId);
    if (!role) {
      throw new CustomError('Role not found', 404);
    }

    // Business logic: Cannot delete system roles
    if (role.isSystemRole) {
      throw new CustomError('Cannot delete system roles', 403);
    }

    // Check access permissions
    if (authUser.organizationId && role.organizationId && authUser.organizationId !== role.organizationId) {
      throw new CustomError('Access denied to role', 403);
    }

    // Business logic: Check if role is assigned to any users
    const usersWithRole = await userRepository.count({ roleId });
    if (usersWithRole > 0) {
      throw new CustomError('Cannot delete role that is assigned to users', 409);
    }

    // Data access: Delete role via repository
    await roleRepository.delete(roleId);

    logger.info('Role deleted', {
      roleId,
      deletedBy: authUser.userId,
    });
  }

  /**
   * Get permissions for a role name
   */
  getRolePermissions(roleName: string): any[] {
    return ROLE_PERMISSIONS[roleName] || [];
  }
}

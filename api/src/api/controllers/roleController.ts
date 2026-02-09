import { Response, NextFunction } from 'express';
import { RoleService } from '@/services/roleService';
import { UserService } from '@/services/userService';
import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { auditService } from '@/services/auditService';
import { securityService } from '@/services/securityService';
import { AuthenticatedRequest } from '@/api/middleware/auth';

const roleService = new RoleService();
const userService = new UserService();

export const roleController = {
  async getRoles(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const authUser = req.user!;
      const organizationId = req.query['organizationId'] as string | null;

      const result = await roleService.listRoles(organizationId || null, authUser);

      res.json({
        success: true,
        data: { roles: result.roles },
      });
    } catch (error) {
      next(error);
    }
  },

  async getRole(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { roleId } = req.params;
      const authUser = req.user!;

      const role = await roleService.getRoleById(roleId, authUser);

      res.json({
        success: true,
        data: { role },
      });
    } catch (error) {
      next(error);
    }
  },

  async createRole(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { name, description, permissions } = req.body;
      const authUser = req.user!;

      const role = await roleService.createRole(
        { name, description, permissions },
        authUser
      );

      // Log role creation
      await auditService.log({
        userId: authUser.userId,
        action: 'ROLE_CREATED',
        resource: 'ROLE',
        resourceId: role.id,
        details: { 
          roleName: name,
          organizationId: role.organizationId,
          permissions,
        },
        ipAddress: securityService.extractIPAddress(req),
        userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
      });

      res.status(201).json({
        success: true,
        message: 'Role created successfully',
        data: { role },
      });
    } catch (error) {
      next(error);
    }
  },

  async updateRole(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { roleId } = req.params;
      const { name, description, permissions } = req.body;
      const authUser = req.user!;

      const existingRole = await roleService.getRoleById(roleId, authUser);
      const updatedRole = await roleService.updateRole(
        roleId,
        { name, description, permissions },
        authUser
      );

      // Log role update
      await auditService.log({
        userId: authUser.userId,
        action: 'ROLE_UPDATED',
        resource: 'ROLE',
        resourceId: roleId,
        details: { 
          roleName: updatedRole.name,
          organizationId: existingRole.organizationId,
          changes: { name, description, permissions },
        },
        ipAddress: securityService.extractIPAddress(req),
        userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
      });

      res.json({
        success: true,
        message: 'Role updated successfully',
        data: { role: updatedRole },
      });
    } catch (error) {
      next(error);
    }
  },

  async deleteRole(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { roleId } = req.params;
      const authUser = req.user!;

      const role = await roleService.getRoleById(roleId, authUser);
      await roleService.deleteRole(roleId, authUser);

      // Log role deletion
      await auditService.log({
        userId: authUser.userId,
        action: 'ROLE_DELETED',
        resource: 'ROLE',
        resourceId: roleId,
        details: { 
          roleName: role.name,
          organizationId: role.organizationId,
        },
        ipAddress: securityService.extractIPAddress(req),
        userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
      });

      res.json({
        success: true,
        message: 'Role deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  async assignRoleToUser(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { userId: targetUserId, roleId } = req.body;
      const authUser = req.user!;

      // Verify role exists
      const role = await roleService.getRoleById(roleId, authUser);
      
      // Verify target user exists and get their current role
      const { userRepository } = await import('@/repositories');
      const targetUser = await userRepository.findById(targetUserId);
      
      if (!targetUser) {
        throw new CustomError('Target user not found', 404);
      }

      // Verify role and user are in same organization
      if (role.organizationId && role.organizationId !== targetUser.organizationId) {
        throw new CustomError('Role and user must be in the same organization', 400);
      }

      // Update user's role
      const updatedUser = await userRepository.update(targetUserId, {
        roleId,
      });

      // Log role assignment
      await auditService.log({
        userId: authUser.userId,
        action: auditService.ACTIONS.USER_ROLE_CHANGED,
        resource: auditService.RESOURCES.USER,
        resourceId: targetUserId,
        details: { 
          targetUserId,
          targetUserEmail: targetUser.email,
          oldRole: targetUser.role?.name || 'none',
          newRole: role.name,
          organizationId: targetUser.organizationId,
        },
        ipAddress: securityService.extractIPAddress(req),
        userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
      });

      res.json({
        success: true,
        message: 'Role assigned successfully',
        data: { user: updatedUser },
      });
    } catch (error) {
      next(error);
    }
  },

  async getRolePermissions(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { roleName } = req.params;
      const permissions = roleService.getRolePermissions(roleName);

      res.json({
        success: true,
        data: { 
          roleName,
          permissions,
        },
      });
    } catch (error) {
      next(error);
    }
  },
};

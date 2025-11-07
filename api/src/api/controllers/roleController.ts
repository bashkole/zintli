import { Response, NextFunction } from 'express';
import { prisma } from '@/config/database';
import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { auditService } from '@/services/auditService';
import { securityService } from '@/services/securityService';
import { AuthenticatedRequest } from '@/api/middleware/auth';
import { ROLE_PERMISSIONS } from '@/services/rbacService';

export const roleController = {
  async getRoles(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const organizationId = req.query['organizationId'] as string;

      // Get user's organization
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { organizationId: true },
      });

      if (!user) {
        throw new CustomError('User not found', 404);
      }

      const targetOrganizationId = organizationId || user.organizationId;

      const roles = await prisma.role.findMany({
        where: {
          OR: [
            { organizationId: targetOrganizationId },
            { isSystemRole: true },
          ],
        },
        select: {
          id: true,
          name: true,
          description: true,
          permissions: true,
          isSystemRole: true,
          organizationId: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              users: true,
            },
          },
        },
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

      res.json({
        success: true,
        data: { roles: rolesWithPermissions },
      });
    } catch (error) {
      next(error);
    }
  },

  async getRole(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { roleId } = req.params;

      const role = await prisma.role.findUnique({
        where: { id: roleId },
        select: {
          id: true,
          name: true,
          description: true,
          permissions: true,
          isSystemRole: true,
          organizationId: true,
          createdAt: true,
          updatedAt: true,
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
          users: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              isActive: true,
            },
          },
        },
      });

      if (!role) {
        throw new CustomError('Role not found', 404);
      }

      const roleWithPermissions = {
        ...role,
        effectivePermissions: role.isSystemRole 
          ? ROLE_PERMISSIONS[role.name] || []
          : (role.permissions as any) || [],
      };

      res.json({
        success: true,
        data: { role: roleWithPermissions },
      });
    } catch (error) {
      next(error);
    }
  },

  async createRole(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { name, description, permissions } = req.body;
      const userId = req.user!.userId;

      // Get user's organization
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { organizationId: true },
      });

      if (!user) {
        throw new CustomError('User not found', 404);
      }

      // Check if role name already exists in organization
      const existingRole = await prisma.role.findUnique({
        where: {
          name_organizationId: {
            name,
            organizationId: user.organizationId,
          },
        },
      });

      if (existingRole) {
        throw new CustomError('Role name already exists in this organization', 409);
      }

      const role = await prisma.role.create({
        data: {
          name,
          description,
          permissions: permissions || [],
          organizationId: user.organizationId,
        },
        select: {
          id: true,
          name: true,
          description: true,
          permissions: true,
          isSystemRole: true,
          organizationId: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      // Log role creation
      await auditService.log({
        userId,
        action: 'ROLE_CREATED',
        resource: 'ROLE',
        resourceId: role.id,
        details: { 
          roleName: name,
          organizationId: user.organizationId,
          permissions,
        },
        ipAddress: securityService.extractIPAddress(req),
        userAgent: securityService.sanitizeDeviceInfo(req.headers['user-agent'] || ''),
      });

      logger.info('Role created successfully', { roleId: role.id, name: role.name });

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
      const userId = req.user!.userId;

      const existingRole = await prisma.role.findUnique({
        where: { id: roleId },
        include: {
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      if (!existingRole) {
        throw new CustomError('Role not found', 404);
      }

      if (existingRole.isSystemRole) {
        throw new CustomError('Cannot modify system roles', 403);
      }

      // Check if new name conflicts with existing role
      if (name && name !== existingRole.name) {
        const conflictingRole = await prisma.role.findUnique({
          where: {
            name_organizationId: {
              name,
              organizationId: existingRole.organizationId,
            },
          },
        });

        if (conflictingRole) {
          throw new CustomError('Role name already exists in this organization', 409);
        }
      }

      const updatedRole = await prisma.role.update({
        where: { id: roleId },
        data: {
          name: name || existingRole.name,
          description: description !== undefined ? description : existingRole.description,
          permissions: permissions !== undefined ? permissions : existingRole.permissions,
        },
        select: {
          id: true,
          name: true,
          description: true,
          permissions: true,
          isSystemRole: true,
          organizationId: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      // Log role update
      await auditService.log({
        userId,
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
      const userId = req.user!.userId;

      const role = await prisma.role.findUnique({
        where: { id: roleId },
        include: {
          users: {
            select: {
              id: true,
              email: true,
            },
          },
        },
      });

      if (!role) {
        throw new CustomError('Role not found', 404);
      }

      if (role.isSystemRole) {
        throw new CustomError('Cannot delete system roles', 403);
      }

      if (role.users.length > 0) {
        throw new CustomError('Cannot delete role that is assigned to users', 409);
      }

      await prisma.role.delete({
        where: { id: roleId },
      });

      // Log role deletion
      await auditService.log({
        userId,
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
      const assignerId = req.user!.userId;

      // Verify target user exists
      const targetUser = await prisma.user.findUnique({
        where: { id: targetUserId },
        include: {
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
          role: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      if (!targetUser) {
        throw new CustomError('Target user not found', 404);
      }

      // Verify role exists and is in same organization
      const role = await prisma.role.findUnique({
        where: { id: roleId },
      });

      if (!role) {
        throw new CustomError('Role not found', 404);
      }

      if (role.organizationId && role.organizationId !== targetUser.organizationId) {
        throw new CustomError('Role and user must be in the same organization', 400);
      }

      // Update user's role
      const updatedUser = await prisma.user.update({
        where: { id: targetUserId },
        data: { roleId },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: {
            select: {
              id: true,
              name: true,
              description: true,
            },
          },
        },
      });

      // Log role assignment
      await auditService.log({
        userId: assignerId,
        action: auditService.ACTIONS.USER_ROLE_CHANGED,
        resource: auditService.RESOURCES.USER,
        resourceId: targetUserId,
        details: { 
          targetUserId,
          targetUserEmail: targetUser.email,
          oldRole: targetUser.role.name,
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

      const permissions = ROLE_PERMISSIONS[roleName] || [];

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

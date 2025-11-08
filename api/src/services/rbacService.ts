import { Request, Response, NextFunction } from 'express';
import { prisma } from '@/config/database';
import { config } from '@/config/config';
import { CustomError } from '@/api/middleware/errorHandler';
import { AuthenticatedRequest } from '@/api/middleware/auth';

export interface Permission {
  resource: string;
  actions: string[];
}

export interface RolePermissions {
  [roleName: string]: Permission[];
}

// Define role-based permissions
export const ROLE_PERMISSIONS: RolePermissions = {
  'operations_manager': [
    { resource: 'users', actions: ['read', 'create', 'update', 'delete'] },
    { resource: 'organizations', actions: ['read', 'create', 'update', 'delete'] },
    { resource: 'locations', actions: ['read', 'create', 'update', 'delete'] },
    { resource: 'recipes', actions: ['read', 'create', 'update', 'delete'] },
    { resource: 'roles', actions: ['read', 'create', 'update', 'delete'] },
    { resource: 'audit_logs', actions: ['read'] },
    { resource: 'sessions', actions: ['read', 'delete'] },
  ],
  'procurement_team': [
    { resource: 'users', actions: ['read'] },
    { resource: 'organizations', actions: ['read'] },
    { resource: 'locations', actions: ['read'] },
    { resource: 'recipes', actions: ['read', 'create', 'update'] },
    { resource: 'sessions', actions: ['read'] },
  ],
  'location_manager': [
    { resource: 'users', actions: ['read'] },
    { resource: 'organizations', actions: ['read'] },
    { resource: 'locations', actions: ['read', 'update'] },
    { resource: 'recipes', actions: ['read', 'create', 'update'] },
    { resource: 'sessions', actions: ['read'] },
  ],
};

export class RBACService {
  private hasGlobalPrivileges(permissions: Permission[]): boolean {
    return permissions.some(
      (permission) =>
        permission.resource === '*' &&
        (permission.actions.includes('*') || permission.actions.length === 0)
    );
  }

  async getUserPermissions(userId: string): Promise<Permission[]> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          role: {
            select: {
              name: true,
              permissions: true,
            },
          },
        },
      });

      if (!user) {
        throw new CustomError('User not found', 404);
      }

      const isAppOwner = user.email?.toLowerCase() === config.appOwner.email;
      if (isAppOwner || user.role?.name === 'super_admin') {
        return [{ resource: '*', actions: ['*'] }];
      }

      // Get permissions from role
      const roleName = user.role?.name || '';
      const rolePermissions = ROLE_PERMISSIONS[roleName] || [];
      
      // If role has custom permissions in database, merge them
      if (user.role.permissions && typeof user.role.permissions === 'object') {
        const customPermissions = user.role.permissions as Permission[];
        return [...rolePermissions, ...customPermissions];
      }

      return rolePermissions;
    } catch (error) {
      throw error;
    }
  }

  hasPermission(userPermissions: Permission[], resource: string, action: string): boolean {
    return userPermissions.some((permission) => {
      if (permission.resource === '*') {
        return permission.actions.includes('*') || permission.actions.includes(action);
      }

      if (permission.resource === resource) {
        return permission.actions.includes('*') || permission.actions.includes(action);
      }

      return false;
    });
  }

  async checkUserLocationAccess(userId: string, locationId: string): Promise<boolean> {
    try {
      const permissions = await this.getUserPermissions(userId);
      if (this.hasGlobalPrivileges(permissions)) {
        return true;
      }

      const assignment = await prisma.userLocationAssignment.findFirst({
        where: {
          userId,
          locationId,
          isActive: true,
        },
      });

      return !!assignment;
    } catch (error) {
      return false;
    }
  }

  async getUserAccessibleLocations(userId: string): Promise<string[]> {
    try {
      const assignments = await prisma.userLocationAssignment.findMany({
        where: {
          userId,
          isActive: true,
        },
        select: {
          locationId: true,
        },
      });

      return assignments.map(assignment => assignment.locationId);
    } catch (error) {
      return [];
    }
  }

  async canAccessResource(userId: string, resource: string, action: string, resourceId?: string): Promise<boolean> {
    try {
      const permissions = await this.getUserPermissions(userId);
      if (this.hasGlobalPrivileges(permissions)) {
        return true;
      }
      
      // Check basic permission
      if (!this.hasPermission(permissions, resource, action)) {
        return false;
      }

      // For location-specific resources, check location access
      if (resource === 'recipes' && resourceId) {
        const recipe = await prisma.recipe.findUnique({
          where: { id: resourceId },
          select: { locationId: true },
        });

        if (recipe?.locationId) {
          return this.checkUserLocationAccess(userId, recipe.locationId);
        }
      }

      return true;
    } catch (error) {
      return false;
    }
  }
}

export const rbacService = new RBACService();

// Middleware for role-based access control
export const requirePermission = (resource: string, action: string) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const resourceId = req.params.id || req.params.resourceId;

      const hasAccess = await rbacService.canAccessResource(userId, resource, action, resourceId);
      
      if (!hasAccess) {
        throw new CustomError('Insufficient permissions', 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

// Middleware for location-based access control
export const requireLocationAccess = (locationIdParam: string = 'locationId') => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.userId;
      const locationId = req.params[locationIdParam] || req.body.locationId;

      if (!locationId) {
        throw new CustomError('Location ID required', 400);
      }

      const hasAccess = await rbacService.checkUserLocationAccess(userId, locationId);
      
      if (!hasAccess) {
        throw new CustomError('Access denied to this location', 403);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

// Middleware to filter data based on user's accessible locations
export const filterByAccessibleLocations = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const accessibleLocations = await rbacService.getUserAccessibleLocations(userId);
    
    // Add accessible locations to request for use in controllers
    (req as any).accessibleLocations = accessibleLocations;
    
    next();
  } catch (error) {
    next(error);
  }
};

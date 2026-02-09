import { PrismaClient, Role, Prisma } from '@prisma/client';
import { BaseRepository } from './base/BaseRepository';
import { FindManyOptions } from './base/IRepository';

/**
 * Role entity with relations
 */
export type RoleWithRelations = Role & {
  organization?: {
    id: string;
    name: string;
  } | null;
  _count?: {
    users: number;
  };
};

/**
 * Input types for repository operations
 */
export type CreateRoleInput = {
  name: string;
  description?: string | null;
  permissions: Prisma.JsonValue;
  organizationId?: string | null;
  isSystemRole?: boolean;
};

export type UpdateRoleInput = {
  name?: string;
  description?: string | null;
  permissions?: Prisma.JsonValue;
  isSystemRole?: boolean;
};

export type RoleWhereInput = Prisma.RoleWhereInput;

/**
 * Role Repository - handles all database operations for Role entity
 */
export class RoleRepository extends BaseRepository<
  RoleWithRelations,
  CreateRoleInput,
  UpdateRoleInput,
  RoleWhereInput
> {
  /**
   * Find role by ID with relations
   */
  async findById(id: string): Promise<RoleWithRelations | null> {
    const role = await this.prisma.role.findUnique({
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
            users: true,
          },
        },
      },
    });

    return role as RoleWithRelations | null;
  }

  /**
   * Find role by name and organization (unique constraint)
   */
  async findByNameAndOrganization(
    name: string,
    organizationId: string | null
  ): Promise<RoleWithRelations | null> {
    const role = await this.prisma.role.findUnique({
      where: {
        name_organizationId: {
          name,
          organizationId: organizationId ?? null,
        },
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            users: true,
          },
        },
      },
    });

    return role as RoleWithRelations | null;
  }

  /**
   * Find many roles with optional filtering and pagination
   */
  async findMany(
    where?: RoleWhereInput,
    options?: FindManyOptions
  ): Promise<RoleWithRelations[]> {
    const roles = await this.prisma.role.findMany({
      where,
      skip: options?.skip,
      take: options?.take,
      orderBy: options?.orderBy || { createdAt: 'desc' },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            users: true,
          },
        },
      },
    });

    return roles as RoleWithRelations[];
  }

  /**
   * Create a new role
   */
  async create(data: CreateRoleInput): Promise<RoleWithRelations> {
    const role = await this.prisma.role.create({
      data: {
        name: data.name,
        description: data.description,
        permissions: data.permissions,
        organizationId: data.organizationId ?? null,
        isSystemRole: data.isSystemRole ?? false,
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            users: true,
          },
        },
      },
    });

    return role as RoleWithRelations;
  }

  /**
   * Update an existing role
   */
  async update(id: string, data: UpdateRoleInput): Promise<RoleWithRelations> {
    const role = await this.prisma.role.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.permissions !== undefined && { permissions: data.permissions }),
        ...(data.isSystemRole !== undefined && { isSystemRole: data.isSystemRole }),
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            users: true,
          },
        },
      },
    });

    return role as RoleWithRelations;
  }

  /**
   * Delete a role (hard delete)
   */
  async delete(id: string): Promise<void> {
    await this.prisma.role.delete({
      where: { id },
    });
  }

  /**
   * Count roles matching the where clause
   */
  async count(where?: RoleWhereInput): Promise<number> {
    return this.prisma.role.count({ where });
  }

  /**
   * Find roles by organization
   */
  async findByOrganization(
    organizationId: string,
    options?: FindManyOptions
  ): Promise<RoleWithRelations[]> {
    return this.findMany({ organizationId }, options);
  }

  /**
   * Find system roles (organizationId is null)
   */
  async findSystemRoles(
    options?: FindManyOptions
  ): Promise<RoleWithRelations[]> {
    return this.findMany({ organizationId: null }, options);
  }

  /**
   * Find roles by name (case-insensitive search)
   */
  async findByName(
    name: string,
    organizationId?: string | null,
    options?: FindManyOptions
  ): Promise<RoleWithRelations[]> {
    const where: RoleWhereInput = {
      name: {
        equals: name,
        mode: 'insensitive',
      },
      ...(organizationId !== undefined && { organizationId: organizationId ?? null }),
    };

    return this.findMany(where, options);
  }

  /**
   * Upsert role by name and organization
   */
  async upsertByNameAndOrganization(
    name: string,
    organizationId: string | null,
    createData: CreateRoleInput,
    updateData?: UpdateRoleInput
  ): Promise<RoleWithRelations> {
    const role = await this.prisma.role.upsert({
      where: {
        name_organizationId: {
          name,
          organizationId: organizationId ?? null,
        },
      },
      update: {
        ...(updateData?.name !== undefined && { name: updateData.name }),
        ...(updateData?.description !== undefined && { description: updateData.description }),
        ...(updateData?.permissions !== undefined && { permissions: updateData.permissions }),
        ...(updateData?.isSystemRole !== undefined && { isSystemRole: updateData.isSystemRole }),
      },
      create: {
        name: createData.name,
        description: createData.description,
        permissions: createData.permissions,
        organizationId: createData.organizationId ?? null,
        isSystemRole: createData.isSystemRole ?? false,
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        _count: {
          select: {
            users: true,
          },
        },
      },
    });

    return role as RoleWithRelations;
  }

  /**
   * Check if role name exists in organization
   */
  async nameExistsInOrganization(
    name: string,
    organizationId: string | null,
    excludeId?: string
  ): Promise<boolean> {
    const where: RoleWhereInput = {
      name,
      organizationId: organizationId ?? null,
      ...(excludeId && { id: { not: excludeId } }),
    };

    const count = await this.count(where);
    return count > 0;
  }
}

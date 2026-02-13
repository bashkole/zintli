import { PrismaClient, Organization, Prisma } from '@prisma/client';
import { BaseRepository } from './base/BaseRepository';
import { FindManyOptions } from './base/IRepository';

/**
 * Organization entity with relations
 */
export type OrganizationWithRelations = Organization & {
  creator?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
  locations?: Array<{
    id: string;
    name: string;
    address: Prisma.JsonValue;
    isActive: boolean;
    createdAt: Date;
  }>;
  _count?: {
    users: number;
    locations: number;
    recipes: number;
  };
};

/**
 * Input types for repository operations
 */
export type CreateOrganizationInput = {
  name: string;
  domain?: string | null;
  settings?: Prisma.JsonValue;
  createdBy?: string | null;
  isActive?: boolean;
};

export type UpdateOrganizationInput = {
  name?: string;
  domain?: string | null;
  isActive?: boolean;
  createdBy?: string | null;
  settings?: Prisma.JsonValue;
};

export type OrganizationWhereInput = Prisma.OrganizationWhereInput;

/**
 * Organization Repository - handles all database operations for Organization entity
 */
export class OrganizationRepository extends BaseRepository<
  OrganizationWithRelations,
  CreateOrganizationInput,
  UpdateOrganizationInput,
  OrganizationWhereInput
> {
  /**
   * Find organization by ID with relations
   */
  async findById(id: string): Promise<OrganizationWithRelations | null> {
    const organization = await this.prisma.organization.findUnique({
      where: { id },
      include: {
        creator: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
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
    });

    return organization as OrganizationWithRelations | null;
  }

  /**
   * Find organization by name (case-insensitive)
   */
  async findByName(name: string): Promise<OrganizationWithRelations | null> {
    const organization = await this.prisma.organization.findFirst({
      where: {
        name: {
          equals: name,
          mode: 'insensitive',
        },
      },
      include: {
        creator: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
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
    });

    return organization as OrganizationWithRelations | null;
  }

  /**
   * Find many organizations with optional filtering and pagination
   */
  async findMany(
    where?: OrganizationWhereInput,
    options?: FindManyOptions
  ): Promise<OrganizationWithRelations[]> {
    const organizations = await this.prisma.organization.findMany({
      where,
      skip: options?.skip,
      take: options?.take,
      orderBy: options?.orderBy || { createdAt: 'desc' },
      include: {
        creator: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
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
    });

    return organizations as OrganizationWithRelations[];
  }

  /**
   * Create a new organization
   */
  async create(data: CreateOrganizationInput): Promise<OrganizationWithRelations> {
    const organization = await this.prisma.organization.create({
      data: {
        name: data.name,
        domain: data.domain,
        settings: data.settings || {},
        ...(data.createdBy != null && { createdBy: data.createdBy }),
        isActive: data.isActive ?? true,
      },
      include: {
        creator: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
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

    return organization as OrganizationWithRelations;
  }

  /**
   * Update an existing organization
   */
  async update(
    id: string,
    data: UpdateOrganizationInput
  ): Promise<OrganizationWithRelations> {
    const organization = await this.prisma.organization.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.domain !== undefined && { domain: data.domain }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.createdBy !== undefined && { createdBy: data.createdBy }),
        ...(data.settings !== undefined && { settings: data.settings }),
      },
      include: {
        creator: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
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
    });

    return organization as OrganizationWithRelations;
  }

  /**
   * Delete an organization (hard delete)
   */
  async delete(id: string): Promise<void> {
    await this.prisma.organization.delete({
      where: { id },
    });
  }

  /**
   * Count organizations matching the where clause
   */
  async count(where?: OrganizationWhereInput): Promise<number> {
    return this.prisma.organization.count({ where });
  }

  /**
   * Find organizations by creator
   */
  async findByCreator(
    createdBy: string,
    options?: FindManyOptions
  ): Promise<OrganizationWithRelations[]> {
    return this.findMany({ createdBy }, options);
  }

  /**
   * Find active organizations only
   */
  async findActive(
    options?: FindManyOptions
  ): Promise<OrganizationWithRelations[]> {
    return this.findMany({ isActive: true }, options);
  }

  /**
   * Find organizations by domain
   */
  async findByDomain(
    domain: string,
    options?: FindManyOptions
  ): Promise<OrganizationWithRelations[]> {
    return this.findMany({ domain }, options);
  }

  /**
   * Check if organization name exists (case-insensitive)
   */
  async nameExists(name: string, excludeId?: string): Promise<boolean> {
    const where: OrganizationWhereInput = {
      name: {
        equals: name,
        mode: 'insensitive',
      },
      ...(excludeId && { id: { not: excludeId } }),
    };

    const count = await this.count(where);
    return count > 0;
  }

  /**
   * Soft delete (deactivate) an organization
   */
  async deactivate(id: string): Promise<OrganizationWithRelations> {
    return this.update(id, { isActive: false });
  }

  /**
   * Activate an organization
   */
  async activate(id: string): Promise<OrganizationWithRelations> {
    return this.update(id, { isActive: true });
  }
}

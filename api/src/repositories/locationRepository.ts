import { PrismaClient, Location, Prisma } from '@prisma/client';
import { BaseRepository } from './base/BaseRepository';
import { FindManyOptions } from './base/IRepository';

/**
 * Location entity with relations
 */
export type LocationWithRelations = Location & {
  organization?: {
    id: string;
    name: string;
  };
  creator?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
  _count?: {
    userAssignments: number;
    recipes: number;
  };
};

/**
 * Input types for repository operations
 */
export type CreateLocationInput = {
  name: string;
  address: Prisma.JsonValue;
  organizationId: string;
  createdBy: string;
  settings?: Prisma.JsonValue;
  isActive?: boolean;
};

export type UpdateLocationInput = {
  name?: string;
  address?: Prisma.JsonValue;
  isActive?: boolean;
  settings?: Prisma.JsonValue;
};

export type LocationWhereInput = Prisma.LocationWhereInput;

/**
 * Location Repository - handles all database operations for Location entity
 */
export class LocationRepository extends BaseRepository<
  LocationWithRelations,
  CreateLocationInput,
  UpdateLocationInput,
  LocationWhereInput
> {
  /**
   * Find location by ID with relations
   */
  async findById(id: string): Promise<LocationWithRelations | null> {
    const location = await this.prisma.location.findUnique({
      where: { id },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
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
            userAssignments: true,
            recipes: true,
          },
        },
      },
    });

    return location as LocationWithRelations | null;
  }

  /**
   * Find many locations with optional filtering and pagination
   */
  async findMany(
    where?: LocationWhereInput,
    options?: FindManyOptions
  ): Promise<LocationWithRelations[]> {
    const locations = await this.prisma.location.findMany({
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
            userAssignments: true,
            recipes: true,
          },
        },
      },
    });

    return locations as LocationWithRelations[];
  }

  /**
   * Create a new location
   */
  async create(data: CreateLocationInput): Promise<LocationWithRelations> {
    const location = await this.prisma.location.create({
      data: {
        name: data.name,
        address: data.address,
        organizationId: data.organizationId,
        createdBy: data.createdBy,
        settings: data.settings || {},
        isActive: data.isActive ?? true,
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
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
            userAssignments: true,
            recipes: true,
          },
        },
      },
    });

    return location as LocationWithRelations;
  }

  /**
   * Update an existing location
   */
  async update(
    id: string,
    data: UpdateLocationInput
  ): Promise<LocationWithRelations> {
    const location = await this.prisma.location.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.address !== undefined && { address: data.address }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.settings !== undefined && { settings: data.settings }),
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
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
            userAssignments: true,
            recipes: true,
          },
        },
      },
    });

    return location as LocationWithRelations;
  }

  /**
   * Delete a location (hard delete)
   */
  async delete(id: string): Promise<void> {
    await this.prisma.location.delete({
      where: { id },
    });
  }

  /**
   * Count locations matching the where clause
   */
  async count(where?: LocationWhereInput): Promise<number> {
    return this.prisma.location.count({ where });
  }

  /**
   * Find locations by organization
   */
  async findByOrganization(
    organizationId: string,
    options?: FindManyOptions
  ): Promise<LocationWithRelations[]> {
    return this.findMany({ organizationId }, options);
  }

  /**
   * Find active locations only
   */
  async findActive(
    organizationId?: string,
    options?: FindManyOptions
  ): Promise<LocationWithRelations[]> {
    const where: LocationWhereInput = {
      isActive: true,
      ...(organizationId && { organizationId }),
    };

    return this.findMany(where, options);
  }

  /**
   * Find locations by creator
   */
  async findByCreator(
    createdBy: string,
    options?: FindManyOptions
  ): Promise<LocationWithRelations[]> {
    return this.findMany({ createdBy }, options);
  }

  /**
   * Find location by name and organization (unique constraint)
   */
  async findByNameAndOrganization(
    name: string,
    organizationId: string
  ): Promise<LocationWithRelations | null> {
    const location = await this.prisma.location.findUnique({
      where: {
        name_organizationId: {
          name,
          organizationId,
        },
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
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
            userAssignments: true,
            recipes: true,
          },
        },
      },
    });

    return location as LocationWithRelations | null;
  }

  /**
   * Check if location name exists in organization
   */
  async nameExistsInOrganization(
    name: string,
    organizationId: string,
    excludeId?: string
  ): Promise<boolean> {
    const where: LocationWhereInput = {
      name,
      organizationId,
      ...(excludeId && { id: { not: excludeId } }),
    };

    const count = await this.count(where);
    return count > 0;
  }

  /**
   * Soft delete (deactivate) a location
   */
  async deactivate(id: string): Promise<LocationWithRelations> {
    return this.update(id, { isActive: false });
  }

  /**
   * Activate a location
   */
  async activate(id: string): Promise<LocationWithRelations> {
    return this.update(id, { isActive: true });
  }
}

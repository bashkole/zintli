import { PrismaClient, Supplier, Prisma } from '@prisma/client';
import { BaseRepository } from './base/BaseRepository';
import { FindManyOptions } from './base/IRepository';

/**
 * Supplier entity with relations
 */
export type SupplierWithRelations = Supplier & {
  organization?: {
    id: string;
    name: string;
  };
  accounts?: Array<{
    id: string;
    locationId: string;
    accountNumber: string | null;
    creditTerms: string | null;
    isActive: boolean;
    location: {
      id: string;
      name: string;
    };
  }>;
  _count?: {
    products: number;
    orders: number;
    deliveries: number;
    invoices: number;
  };
};

/**
 * Input types for repository operations
 */
export type CreateSupplierInput = {
  name: string;
  contactPerson?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: Prisma.JsonValue;
  organizationId: string;
  isActive?: boolean;
  notes?: string | null;
  description?: string | null;
  logoUri?: string | null;
};

export type UpdateSupplierInput = {
  name?: string;
  contactPerson?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: Prisma.JsonValue;
  isActive?: boolean;
  notes?: string | null;
  description?: string | null;
  logoUri?: string | null;
};

export type SupplierWhereInput = Prisma.SupplierWhereInput;

/**
 * Supplier Repository - handles all database operations for Supplier entity
 */
export class SupplierRepository extends BaseRepository<
  SupplierWithRelations,
  CreateSupplierInput,
  UpdateSupplierInput,
  SupplierWhereInput
> {
  /**
   * Find supplier by ID with relations
   */
  async findById(id: string): Promise<SupplierWithRelations | null> {
    const supplier = await this.prisma.supplier.findUnique({
      where: { id },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        accounts: {
          include: {
            location: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            products: true,
            orders: true,
            deliveries: true,
            invoices: true,
          },
        },
      },
    });

    return supplier as SupplierWithRelations | null;
  }

  /**
   * Find many suppliers with optional filtering and pagination
   */
  async findMany(
    where?: SupplierWhereInput,
    options?: FindManyOptions
  ): Promise<SupplierWithRelations[]> {
    const suppliers = await this.prisma.supplier.findMany({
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
        accounts: {
          include: {
            location: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            products: true,
            orders: true,
            deliveries: true,
            invoices: true,
          },
        },
      },
    });

    return suppliers as SupplierWithRelations[];
  }

  /**
   * Create a new supplier
   */
  async create(data: CreateSupplierInput): Promise<SupplierWithRelations> {
    const supplier = await this.prisma.supplier.create({
      data: {
        name: data.name,
        contactPerson: data.contactPerson,
        email: data.email,
        phone: data.phone,
        address: data.address || {},
        organizationId: data.organizationId,
        isActive: data.isActive ?? true,
        notes: data.notes,
        description: data.description,
        logoUri: data.logoUri,
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        accounts: {
          include: {
            location: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            products: true,
            orders: true,
            deliveries: true,
            invoices: true,
          },
        },
      },
    });

    return supplier as SupplierWithRelations;
  }

  /**
   * Update an existing supplier
   */
  async update(
    id: string,
    data: UpdateSupplierInput
  ): Promise<SupplierWithRelations> {
    const supplier = await this.prisma.supplier.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.contactPerson !== undefined && { contactPerson: data.contactPerson }),
        ...(data.email !== undefined && { email: data.email }),
        ...(data.phone !== undefined && { phone: data.phone }),
        ...(data.address !== undefined && { address: data.address }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.notes !== undefined && { notes: data.notes }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.logoUri !== undefined && { logoUri: data.logoUri }),
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        accounts: {
          include: {
            location: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            products: true,
            orders: true,
            deliveries: true,
            invoices: true,
          },
        },
      },
    });

    return supplier as SupplierWithRelations;
  }

  /**
   * Delete a supplier (hard delete)
   */
  async delete(id: string): Promise<void> {
    await this.prisma.supplier.delete({
      where: { id },
    });
  }

  /**
   * Count suppliers matching the where clause
   */
  async count(where?: SupplierWhereInput): Promise<number> {
    return this.prisma.supplier.count({ where });
  }

  /**
   * Find suppliers by organization
   */
  async findByOrganization(
    organizationId: string,
    options?: FindManyOptions
  ): Promise<SupplierWithRelations[]> {
    return this.findMany({ organizationId }, options);
  }

  /**
   * Find active suppliers only
   */
  async findActive(
    organizationId?: string,
    options?: FindManyOptions
  ): Promise<SupplierWithRelations[]> {
    const where: SupplierWhereInput = {
      isActive: true,
      ...(organizationId && { organizationId }),
    };

    return this.findMany(where, options);
  }

  /**
   * Search suppliers by name, contact person, or email
   */
  async search(
    searchTerm: string,
    organizationId?: string,
    options?: FindManyOptions
  ): Promise<SupplierWithRelations[]> {
    const where: SupplierWhereInput = {
      ...(organizationId && { organizationId }),
      OR: [
        {
          name: {
            contains: searchTerm,
            mode: 'insensitive',
          },
        },
        {
          contactPerson: {
            contains: searchTerm,
            mode: 'insensitive',
          },
        },
        {
          email: {
            contains: searchTerm,
            mode: 'insensitive',
          },
        },
      ],
    };

    return this.findMany(where, options);
  }

  /**
   * Find supplier by name and organization
   */
  async findByNameAndOrganization(
    name: string,
    organizationId: string
  ): Promise<SupplierWithRelations | null> {
    const suppliers = await this.findMany({
      name: {
        equals: name,
        mode: 'insensitive',
      },
      organizationId,
    }, {
      take: 1,
    });

    return suppliers.length > 0 ? suppliers[0] : null;
  }

  /**
   * Deactivate a supplier
   */
  async deactivate(id: string): Promise<SupplierWithRelations> {
    return this.update(id, { isActive: false });
  }

  /**
   * Activate a supplier
   */
  async activate(id: string): Promise<SupplierWithRelations> {
    return this.update(id, { isActive: true });
  }
}

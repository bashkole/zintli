import { PrismaClient, Product, Prisma } from '@prisma/client';
import { BaseRepository } from './base/BaseRepository';
import { FindManyOptions } from './base/IRepository';

/**
 * Product entity with relations
 */
export type ProductWithRelations = Product & {
  organization?: {
    id: string;
    name: string;
  };
  supplierProducts?: Array<{
    id: string;
    supplierId: string;
    productId: string;
    supplierSku: string | null;
    price: any;
    unit: string;
    quantity: number;
    unitPrice: any;
    isAvailable: boolean;
    supplier?: {
      id: string;
      name: string;
    };
  }>;
  _count?: {
    supplierProducts: number;
    orderLines: number;
    deliveryLines: number;
  };
};

/**
 * Input types for repository operations
 */
export type CreateProductInput = {
  name: string;
  description?: string | null;
  category: string;
  sku?: string | null;
  unit: string;
  organizationId: string;
  isActive?: boolean;
};

export type UpdateProductInput = {
  name?: string;
  description?: string | null;
  category?: string;
  sku?: string | null;
  unit?: string;
  isActive?: boolean;
};

export type ProductWhereInput = Prisma.ProductWhereInput;

/**
 * Product Repository - handles all database operations for Product entity
 */
export class ProductRepository extends BaseRepository<
  ProductWithRelations,
  CreateProductInput,
  UpdateProductInput,
  ProductWhereInput
> {
  /**
   * Find product by ID with relations
   */
  async findById(id: string): Promise<ProductWithRelations | null> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        supplierProducts: {
          include: {
            supplier: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            supplierProducts: true,
            orderLines: true,
            deliveryLines: true,
          },
        },
      },
    });

    return product as ProductWithRelations | null;
  }

  /**
   * Find many products with optional filtering and pagination
   */
  async findMany(
    where?: ProductWhereInput,
    options?: FindManyOptions
  ): Promise<ProductWithRelations[]> {
    const products = await this.prisma.product.findMany({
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
        supplierProducts: {
          include: {
            supplier: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            supplierProducts: true,
            orderLines: true,
            deliveryLines: true,
          },
        },
      },
    });

    return products as ProductWithRelations[];
  }

  /**
   * Create a new product
   */
  async create(data: CreateProductInput): Promise<ProductWithRelations> {
    const product = await this.prisma.product.create({
      data: {
        name: data.name,
        description: data.description || null,
        category: data.category,
        sku: data.sku || null,
        unit: data.unit,
        organizationId: data.organizationId,
        isActive: data.isActive ?? true,
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        supplierProducts: {
          include: {
            supplier: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            supplierProducts: true,
            orderLines: true,
            deliveryLines: true,
          },
        },
      },
    });

    return product as ProductWithRelations;
  }

  /**
   * Update an existing product
   */
  async update(
    id: string,
    data: UpdateProductInput
  ): Promise<ProductWithRelations> {
    const product = await this.prisma.product.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.category !== undefined && { category: data.category }),
        ...(data.sku !== undefined && { sku: data.sku }),
        ...(data.unit !== undefined && { unit: data.unit }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        supplierProducts: {
          include: {
            supplier: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        _count: {
          select: {
            supplierProducts: true,
            orderLines: true,
            deliveryLines: true,
          },
        },
      },
    });

    return product as ProductWithRelations;
  }

  /**
   * Delete a product (hard delete)
   */
  async delete(id: string): Promise<void> {
    await this.prisma.product.delete({
      where: { id },
    });
  }

  /**
   * Count products matching the where clause
   */
  async count(where?: ProductWhereInput): Promise<number> {
    return this.prisma.product.count({ where });
  }

  /**
   * Find products by organization
   */
  async findByOrganization(
    organizationId: string,
    options?: FindManyOptions
  ): Promise<ProductWithRelations[]> {
    return this.findMany({ organizationId }, options);
  }

  /**
   * Find active products only
   */
  async findActive(
    organizationId?: string,
    options?: FindManyOptions
  ): Promise<ProductWithRelations[]> {
    const where: ProductWhereInput = {
      isActive: true,
      ...(organizationId && { organizationId }),
    };

    return this.findMany(where, options);
  }

  /**
   * Search products by name, description, or SKU
   */
  async search(
    searchTerm: string,
    organizationId?: string,
    options?: FindManyOptions
  ): Promise<ProductWithRelations[]> {
    const where: ProductWhereInput = {
      ...(organizationId && { organizationId }),
      OR: [
        {
          name: {
            contains: searchTerm,
            mode: 'insensitive',
          },
        },
        {
          description: {
            contains: searchTerm,
            mode: 'insensitive',
          },
        },
        {
          sku: {
            contains: searchTerm,
            mode: 'insensitive',
          },
        },
      ],
    };

    return this.findMany(where, options);
  }

  /**
   * Find product by SKU
   */
  async findBySku(sku: string, organizationId?: string): Promise<ProductWithRelations | null> {
    const where: ProductWhereInput = {
      sku,
      ...(organizationId && { organizationId }),
    };

    const products = await this.findMany(where, { take: 1 });
    return products.length > 0 ? products[0] : null;
  }

  /**
   * Find products by category
   */
  async findByCategory(
    category: string,
    organizationId?: string,
    options?: FindManyOptions
  ): Promise<ProductWithRelations[]> {
    const where: ProductWhereInput = {
      category,
      ...(organizationId && { organizationId }),
    };

    return this.findMany(where, options);
  }

  /**
   * Deactivate a product
   */
  async deactivate(id: string): Promise<ProductWithRelations> {
    return this.update(id, { isActive: false });
  }

  /**
   * Activate a product
   */
  async activate(id: string): Promise<ProductWithRelations> {
    return this.update(id, { isActive: true });
  }
}

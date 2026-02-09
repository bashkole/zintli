import { PrismaClient } from '@prisma/client';
import { IRepository, FindManyOptions } from './IRepository';

/**
 * Base repository implementation providing common data access patterns
 * 
 * Subclasses should implement entity-specific methods and override
 * base methods as needed for custom behavior.
 */
export abstract class BaseRepository<T, TCreate, TUpdate, TWhere> 
  implements IRepository<T, TCreate, TUpdate, TWhere> {
  
  protected prisma: PrismaClient;
  
  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }
  
  /**
   * Find a single entity by ID
   * Must be implemented by subclasses to provide entity-specific includes/selects
   */
  abstract findById(id: string): Promise<T | null>;

  /**
   * Find multiple entities with optional filtering and pagination
   * Must be implemented by subclasses to provide entity-specific includes/selects
   */
  abstract findMany(where?: TWhere, options?: FindManyOptions): Promise<T[]>;

  /**
   * Create a new entity
   * Must be implemented by subclasses to provide entity-specific data transformation
   */
  abstract create(data: TCreate): Promise<T>;

  /**
   * Update an existing entity
   * Must be implemented by subclasses to provide entity-specific data transformation
   */
  abstract update(id: string, data: TUpdate): Promise<T>;

  /**
   * Delete an entity by ID
   * Default implementation performs hard delete
   * Override for soft delete or cascade operations
   */
  abstract delete(id: string): Promise<void>;

  /**
   * Count entities matching the where clause
   * Must be implemented by subclasses to use correct Prisma model
   */
  abstract count(where?: TWhere): Promise<number>;

  /**
   * Check if an entity exists matching the where clause
   * Default implementation uses count > 0
   * Override for more efficient implementations
   */
  async exists(where: TWhere): Promise<boolean> {
    const count = await this.count(where);
    return count > 0;
  }
}

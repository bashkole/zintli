/**
 * Base repository interface defining common data access operations
 * 
 * @template T - Domain entity type
 * @template TCreate - Input type for create operations
 * @template TUpdate - Input type for update operations
 * @template TWhere - Input type for where/filter operations
 */
export interface FindManyOptions {
  skip?: number;
  take?: number;
  orderBy?: Record<string, 'asc' | 'desc'> | Array<Record<string, 'asc' | 'desc'>>;
  include?: Record<string, boolean | object>;
  select?: Record<string, boolean>;
}

export interface IRepository<T, TCreate, TUpdate, TWhere> {
  /**
   * Find a single entity by ID
   */
  findById(id: string): Promise<T | null>;

  /**
   * Find multiple entities with optional filtering and pagination
   */
  findMany(where?: TWhere, options?: FindManyOptions): Promise<T[]>;

  /**
   * Create a new entity
   */
  create(data: TCreate): Promise<T>;

  /**
   * Update an existing entity
   */
  update(id: string, data: TUpdate): Promise<T>;

  /**
   * Delete an entity by ID
   */
  delete(id: string): Promise<void>;

  /**
   * Count entities matching the where clause
   */
  count(where?: TWhere): Promise<number>;

  /**
   * Check if an entity exists matching the where clause
   */
  exists(where: TWhere): Promise<boolean>;
}

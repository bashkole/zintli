/**
 * Repository exports
 * 
 * Central export point for all repositories to enable easy imports
 */

import { prisma } from '@/config/database';
import { UserRepository } from './userRepository';
import { OrganizationRepository } from './organizationRepository';
import { LocationRepository } from './locationRepository';
import { RoleRepository } from './roleRepository';
import { SessionRepository } from './sessionRepository';
import { RecipeRepository } from './recipeRepository';
import { SupplierRepository } from './supplierRepository';
import { ProductRepository } from './productRepository';

// Create singleton instances
export const userRepository = new UserRepository(prisma);
export const organizationRepository = new OrganizationRepository(prisma);
export const locationRepository = new LocationRepository(prisma);
export const roleRepository = new RoleRepository(prisma);
export const sessionRepository = new SessionRepository(prisma);
export const recipeRepository = new RecipeRepository(prisma);
export const supplierRepository = new SupplierRepository(prisma);
export const productRepository = new ProductRepository(prisma);

// Export types
export type {
  UserWithRelations,
  CreateUserInput,
  UpdateUserInput,
  UserWhereInput,
} from './userRepository';

export type {
  OrganizationWithRelations,
  CreateOrganizationInput,
  UpdateOrganizationInput,
  OrganizationWhereInput,
} from './organizationRepository';

export type {
  LocationWithRelations,
  CreateLocationInput,
  UpdateLocationInput,
  LocationWhereInput,
} from './locationRepository';

export type {
  RoleWithRelations,
  CreateRoleInput,
  UpdateRoleInput,
  RoleWhereInput,
} from './roleRepository';

export type {
  SessionWithRelations,
  CreateSessionInput,
  UpdateSessionInput,
  SessionWhereInput,
} from './sessionRepository';

export type {
  RecipeWithRelations,
  CreateRecipeInput,
  UpdateRecipeInput,
  RecipeWhereInput,
} from './recipeRepository';

export type {
  SupplierWithRelations,
  CreateSupplierInput,
  UpdateSupplierInput,
  SupplierWhereInput,
} from './supplierRepository';

export type {
  ProductWithRelations,
  CreateProductInput,
  UpdateProductInput,
  ProductWhereInput,
} from './productRepository';

// Export repository classes for testing/dependency injection
export { UserRepository } from './userRepository';
export { OrganizationRepository } from './organizationRepository';
export { LocationRepository } from './locationRepository';
export { RoleRepository } from './roleRepository';
export { SessionRepository } from './sessionRepository';
export { RecipeRepository } from './recipeRepository';
export { SupplierRepository } from './supplierRepository';
export { ProductRepository } from './productRepository';
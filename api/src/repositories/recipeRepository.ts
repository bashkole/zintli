import { PrismaClient, Recipe, Prisma } from '@prisma/client';
import { BaseRepository } from './base/BaseRepository';
import { FindManyOptions } from './base/IRepository';

/**
 * Recipe entity with relations
 */
export type RecipeWithRelations = Recipe & {
  organization?: {
    id: string;
    name: string;
  };
  location?: {
    id: string;
    name: string;
  } | null;
  creator?: {
    id: string;
    firstName: string;
    lastName: string;
  };
};

/**
 * Input types for repository operations
 */
export type CreateRecipeInput = {
  organizationId: string;
  locationId?: string | null;
  name: string;
  description?: string | null;
  ingredients: Prisma.JsonValue;
  instructions: Prisma.JsonValue;
  servings?: number;
  prepTime?: number | null;
  cookTime?: number | null;
  difficulty?: string | null;
  tags?: Prisma.JsonValue;
  isShared?: boolean;
  version?: number;
  createdBy: string;
};

export type UpdateRecipeInput = {
  name?: string;
  description?: string | null;
  ingredients?: Prisma.JsonValue;
  instructions?: Prisma.JsonValue;
  servings?: number;
  prepTime?: number | null;
  cookTime?: number | null;
  difficulty?: string | null;
  tags?: Prisma.JsonValue;
  isShared?: boolean;
  version?: number;
};

export type RecipeWhereInput = Prisma.RecipeWhereInput;

/**
 * Recipe Repository - handles all database operations for Recipe entity
 */
export class RecipeRepository extends BaseRepository<
  RecipeWithRelations,
  CreateRecipeInput,
  UpdateRecipeInput,
  RecipeWhereInput
> {
  /**
   * Find recipe by ID with relations
   */
  async findById(id: string): Promise<RecipeWithRelations | null> {
    const recipe = await this.prisma.recipe.findUnique({
      where: { id },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return recipe as RecipeWithRelations | null;
  }

  /**
   * Find many recipes with optional filtering and pagination
   */
  async findMany(
    where?: RecipeWhereInput,
    options?: FindManyOptions
  ): Promise<RecipeWithRelations[]> {
    const recipes = await this.prisma.recipe.findMany({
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
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return recipes as RecipeWithRelations[];
  }

  /**
   * Create a new recipe
   */
  async create(data: CreateRecipeInput): Promise<RecipeWithRelations> {
    const recipe = await this.prisma.recipe.create({
      data: {
        organizationId: data.organizationId,
        locationId: data.locationId ?? null,
        name: data.name,
        description: data.description,
        ingredients: data.ingredients,
        instructions: data.instructions,
        servings: data.servings ?? 1,
        prepTime: data.prepTime,
        cookTime: data.cookTime,
        difficulty: data.difficulty as any,
        tags: data.tags || [],
        isShared: data.isShared ?? false,
        version: data.version ?? 1,
        createdBy: data.createdBy,
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return recipe as RecipeWithRelations;
  }

  /**
   * Update an existing recipe
   */
  async update(
    id: string,
    data: UpdateRecipeInput
  ): Promise<RecipeWithRelations> {
    const recipe = await this.prisma.recipe.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.ingredients !== undefined && { ingredients: data.ingredients }),
        ...(data.instructions !== undefined && { instructions: data.instructions }),
        ...(data.servings !== undefined && { servings: data.servings }),
        ...(data.prepTime !== undefined && { prepTime: data.prepTime }),
        ...(data.cookTime !== undefined && { cookTime: data.cookTime }),
        ...(data.difficulty !== undefined && { difficulty: data.difficulty as any }),
        ...(data.tags !== undefined && { tags: data.tags }),
        ...(data.isShared !== undefined && { isShared: data.isShared }),
        ...(data.version !== undefined && { version: data.version }),
      },
      include: {
        organization: {
          select: {
            id: true,
            name: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
          },
        },
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    return recipe as RecipeWithRelations;
  }

  /**
   * Delete a recipe (hard delete)
   */
  async delete(id: string): Promise<void> {
    await this.prisma.recipe.delete({
      where: { id },
    });
  }

  /**
   * Count recipes matching the where clause
   */
  async count(where?: RecipeWhereInput): Promise<number> {
    return this.prisma.recipe.count({ where });
  }

  /**
   * Find recipes by organization
   */
  async findByOrganization(
    organizationId: string,
    options?: FindManyOptions
  ): Promise<RecipeWithRelations[]> {
    return this.findMany({ organizationId }, options);
  }

  /**
   * Find recipes by location
   */
  async findByLocation(
    locationId: string,
    options?: FindManyOptions
  ): Promise<RecipeWithRelations[]> {
    return this.findMany({ locationId }, options);
  }

  /**
   * Find shared recipes (isShared = true)
   */
  async findShared(
    organizationId?: string,
    options?: FindManyOptions
  ): Promise<RecipeWithRelations[]> {
    const where: RecipeWhereInput = {
      isShared: true,
      ...(organizationId && { organizationId }),
    };

    return this.findMany(where, options);
  }

  /**
   * Search recipes by name or description
   */
  async search(
    searchTerm: string,
    organizationId?: string,
    options?: FindManyOptions
  ): Promise<RecipeWithRelations[]> {
    const where: RecipeWhereInput = {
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
      ],
    };

    return this.findMany(where, options);
  }

  /**
   * Find recipes by tags
   */
  async findByTags(
    tags: string[],
    organizationId?: string,
    options?: FindManyOptions
  ): Promise<RecipeWithRelations[]> {
    const where: RecipeWhereInput = {
      ...(organizationId && { organizationId }),
      tags: {
        hasSome: tags,
      },
    };

    return this.findMany(where, options);
  }

  /**
   * Find recipes by difficulty
   */
  async findByDifficulty(
    difficulty: string,
    organizationId?: string,
    options?: FindManyOptions
  ): Promise<RecipeWithRelations[]> {
    const where: RecipeWhereInput = {
      ...(organizationId && { organizationId }),
      difficulty: difficulty as any,
    };

    return this.findMany(where, options);
  }

  /**
   * Find recipes by creator
   */
  async findByCreator(
    createdBy: string,
    options?: FindManyOptions
  ): Promise<RecipeWithRelations[]> {
    return this.findMany({ createdBy }, options);
  }
}

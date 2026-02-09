import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';
import { 
  recipeRepository,
  userRepository,
  locationRepository,
  RecipeWithRelations,
  CreateRecipeInput,
  UpdateRecipeInput,
  RecipeWhereInput,
} from '@/repositories';

/**
 * Recipe Service - contains all business logic for recipe operations
 */
export class RecipeService {
  /**
   * List recipes with filtering and pagination
   */
  async listRecipes(
    filters: {
      organizationId: string;
      locationId?: string;
      search?: string;
      tags?: string | string[];
      difficulty?: string;
      page?: number;
      limit?: number;
    }
  ) {
    const {
      organizationId,
      locationId,
      search,
      tags,
      difficulty,
      page = 1,
      limit = 20,
    } = filters;

    // Build where clause
    const where: RecipeWhereInput = {
      organizationId,
    };

    // Filter by location if specified
    if (locationId) {
      where.OR = [
        { locationId },
        { isShared: true },
      ];
    }

    // Search in name and description
    if (search) {
      const searchConditions = [
        {
          name: {
            contains: search,
            mode: 'insensitive' as const,
          },
        },
        {
          description: {
            contains: search,
            mode: 'insensitive' as const,
          },
        },
      ];

      if (where.OR) {
        where.AND = [
          { OR: where.OR },
          { OR: searchConditions },
        ];
        delete where.OR;
      } else {
        where.OR = searchConditions;
      }
    }

    // Filter by tags
    if (tags) {
      const tagArray = Array.isArray(tags) ? tags : [tags];
      where.tags = {
        hasSome: tagArray,
      };
    }

    // Filter by difficulty
    if (difficulty) {
      where.difficulty = difficulty as any;
    }

    // Calculate pagination
    const skip = (page - 1) * limit;
    const take = limit;

    // Get recipes and count via repository
    const [recipes, total] = await Promise.all([
      recipeRepository.findMany(where, {
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      recipeRepository.count(where),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      recipes,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * Get recipe by ID
   */
  async getRecipeById(
    id: string,
    organizationId: string
  ): Promise<RecipeWithRelations> {
    const recipe = await recipeRepository.findById(id);
    
    if (!recipe) {
      throw new CustomError('Recipe not found', 404);
    }

    // Check access permissions
    if (recipe.organizationId !== organizationId) {
      throw new CustomError('Access denied to recipe', 403);
    }

    return recipe;
  }

  /**
   * Create a new recipe
   */
  async createRecipe(
    data: {
      name: string;
      description?: string;
      ingredients: any;
      instructions: any;
      servings?: number;
      prepTime?: number;
      cookTime?: number;
      difficulty?: string;
      tags?: any;
      isShared?: boolean;
      locationId?: string;
    },
    authUser: { userId: string; organizationId?: string | null }
  ): Promise<RecipeWithRelations> {
    // Get user to get organization
    const user = await userRepository.findById(authUser.userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    const organizationId = user.organizationId;
    if (!organizationId) {
      throw new CustomError('User is not assigned to an organization', 400);
    }

    // Business logic: Verify location belongs to organization if specified
    if (data.locationId) {
      const location = await locationRepository.findById(data.locationId);
      if (!location) {
        throw new CustomError('Location not found', 404);
      }
      if (location.organizationId !== organizationId) {
        throw new CustomError('Location does not belong to organization', 400);
      }
    }

    // Business logic: Validate required fields
    if (!data.name || data.name.trim().length === 0) {
      throw new CustomError('Recipe name is required', 400);
    }

    if (!data.ingredients || (Array.isArray(data.ingredients) && data.ingredients.length === 0)) {
      throw new CustomError('Recipe must have at least one ingredient', 400);
    }

    // Data access: Create recipe via repository
    const recipe = await recipeRepository.create({
      name: data.name.trim(),
      description: data.description?.trim() || null,
      ingredients: data.ingredients,
      instructions: data.instructions,
      servings: data.servings || 1,
      prepTime: data.prepTime || null,
      cookTime: data.cookTime || null,
      difficulty: data.difficulty as any || null,
      tags: data.tags || [],
      isShared: data.isShared || false,
      organizationId,
      locationId: data.locationId || null,
      createdBy: authUser.userId,
      version: 1,
    });

    logger.info('Recipe created', {
      recipeId: recipe.id,
      name: recipe.name,
      organizationId,
      createdBy: authUser.userId,
    });

    return recipe;
  }

  /**
   * Update an existing recipe
   */
  async updateRecipe(
    id: string,
    data: {
      name?: string;
      description?: string;
      ingredients?: any;
      instructions?: any;
      servings?: number;
      prepTime?: number;
      cookTime?: number;
      difficulty?: string;
      tags?: any;
      isShared?: boolean;
      locationId?: string;
    },
    authUser: { userId: string; organizationId?: string | null; role?: string }
  ): Promise<RecipeWithRelations> {
    // Get user
    const user = await userRepository.findById(authUser.userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    const organizationId = user.organizationId;
    if (!organizationId) {
      throw new CustomError('User is not assigned to an organization', 400);
    }

    // Get existing recipe
    const existingRecipe = await this.getRecipeById(id, organizationId);

    // Check permissions
    const canUpdate = 
      existingRecipe.createdBy === authUser.userId ||
      ['super_admin', 'organization_admin', 'operations_manager'].includes(authUser.role || '');

    if (!canUpdate) {
      throw new CustomError('Insufficient permissions to update recipe', 403);
    }

    // Business logic: Verify location if being changed
    if (data.locationId !== undefined && data.locationId !== existingRecipe.locationId) {
      if (data.locationId) {
        const location = await locationRepository.findById(data.locationId);
        if (!location || location.organizationId !== organizationId) {
          throw new CustomError('Location not found or does not belong to organization', 404);
        }
      }
    }

    // Build update data
    const updateData: UpdateRecipeInput = {};
    if (data.name !== undefined) {
      updateData.name = data.name.trim();
    }
    if (data.description !== undefined) {
      updateData.description = data.description?.trim() || null;
    }
    if (data.ingredients !== undefined) {
      updateData.ingredients = data.ingredients;
    }
    if (data.instructions !== undefined) {
      updateData.instructions = data.instructions;
    }
    if (data.servings !== undefined) {
      updateData.servings = data.servings;
    }
    if (data.prepTime !== undefined) {
      updateData.prepTime = data.prepTime || null;
    }
    if (data.cookTime !== undefined) {
      updateData.cookTime = data.cookTime || null;
    }
    if (data.difficulty !== undefined) {
      updateData.difficulty = data.difficulty as any || null;
    }
    if (data.tags !== undefined) {
      updateData.tags = data.tags;
    }
    if (data.isShared !== undefined) {
      updateData.isShared = data.isShared;
    }

    // Increment version
    updateData.version = existingRecipe.version + 1;

    // Data access: Update recipe via repository
    const updatedRecipe = await recipeRepository.update(id, updateData);

    logger.info('Recipe updated', {
      recipeId: id,
      version: updatedRecipe.version,
      updatedBy: authUser.userId,
    });

    return updatedRecipe;
  }

  /**
   * Delete a recipe
   */
  async deleteRecipe(
    id: string,
    authUser: { userId: string; organizationId?: string | null; role?: string }
  ): Promise<void> {
    // Get user
    const user = await userRepository.findById(authUser.userId);
    if (!user) {
      throw new CustomError('User not found', 404);
    }

    const organizationId = user.organizationId;
    if (!organizationId) {
      throw new CustomError('User is not assigned to an organization', 400);
    }

    // Get existing recipe
    const existingRecipe = await this.getRecipeById(id, organizationId);

    // Check permissions
    const canDelete = 
      existingRecipe.createdBy === authUser.userId ||
      ['super_admin', 'organization_admin'].includes(authUser.role || '');

    if (!canDelete) {
      throw new CustomError('Insufficient permissions to delete recipe', 403);
    }

    // Data access: Delete recipe via repository
    await recipeRepository.delete(id);

    logger.info('Recipe deleted', {
      recipeId: id,
      deletedBy: authUser.userId,
    });
  }

  /**
   * Get recipe versions
   */
  async getRecipeVersions(
    id: string,
    organizationId: string
  ) {
    const recipe = await this.getRecipeById(id, organizationId);

    // For now, we'll return the current version info
    // In a more advanced implementation, you might store version history
    const versions = [
      {
        version: recipe.version,
        createdAt: recipe.createdAt,
        updatedAt: recipe.updatedAt,
        isCurrent: true,
      },
    ];

    return { versions };
  }
}

import { Request, Response, NextFunction } from 'express';
import { prisma } from '@/config/database';
import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';

export const recipeController = {
  async getRecipes(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?.userId;
      const { 
        locationId, 
        search, 
        tags, 
        difficulty, 
        page = 1, 
        limit = 20 
      } = req.query;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Get user's organization
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { organizationId: true },
      });

      if (!user) {
        throw new CustomError('User not found', 404);
      }

      // Build where clause
      const where: any = {
        organizationId: user.organizationId,
      };

      // Filter by location if specified
      if (locationId) {
        where.OR = [
          { locationId: locationId as string },
          { isShared: true },
        ];
      }

      // Search in name and description
      if (search) {
        where.OR = [
          ...(where.OR || []),
          {
            name: {
              contains: search as string,
              mode: 'insensitive',
            },
          },
          {
            description: {
              contains: search as string,
              mode: 'insensitive',
            },
          },
        ];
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
        where.difficulty = difficulty;
      }

      // Calculate pagination
      const skip = (Number(page) - 1) * Number(limit);
      const take = Number(limit);

      // Get recipes with pagination
      const [recipes, total] = await Promise.all([
        prisma.recipe.findMany({
          where,
          skip,
          take,
          orderBy: {
            createdAt: 'desc',
          },
          select: {
            id: true,
            name: true,
            description: true,
            servings: true,
            prepTime: true,
            cookTime: true,
            difficulty: true,
            tags: true,
            isShared: true,
            version: true,
            createdAt: true,
            updatedAt: true,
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
        }),
        prisma.recipe.count({ where }),
      ]);

      const totalPages = Math.ceil(total / Number(limit));

      res.json({
        success: true,
        data: {
          recipes,
          pagination: {
            page: Number(page),
            limit: Number(limit),
            total,
            totalPages,
            hasNext: Number(page) < totalPages,
            hasPrev: Number(page) > 1,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  },

  async createRecipe(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = (req as any).user?.userId;
      const {
        name,
        description,
        ingredients,
        instructions,
        servings = 1,
        prepTime,
        cookTime,
        difficulty,
        tags = [],
        isShared = false,
        locationId,
      } = req.body;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Get user's organization
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { organizationId: true },
      });

      if (!user) {
        throw new CustomError('User not found', 404);
      }

      // Verify location belongs to user's organization if specified
      if (locationId) {
        const location = await prisma.location.findFirst({
          where: {
            id: locationId,
            organizationId: user.organizationId,
          },
        });

        if (!location) {
          throw new CustomError('Location not found or access denied', 404);
        }
      }

      // Create recipe
      const recipe = await prisma.recipe.create({
        data: {
          name,
          description,
          ingredients,
          instructions,
          servings,
          prepTime,
          cookTime,
          difficulty,
          tags,
          isShared,
          organizationId: user.organizationId,
          locationId: locationId || null,
          createdBy: userId,
        },
        include: {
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

      logger.info('Recipe created successfully', { 
        recipeId: recipe.id, 
        name: recipe.name,
        createdBy: userId 
      });

      res.status(201).json({
        success: true,
        message: 'Recipe created successfully',
        data: { recipe },
      });
    } catch (error) {
      next(error);
    }
  },

  async getRecipeById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = (req as any).user?.userId;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Get user's organization
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { organizationId: true },
      });

      if (!user) {
        throw new CustomError('User not found', 404);
      }

      const recipe = await prisma.recipe.findFirst({
        where: {
          id,
          organizationId: user.organizationId,
        },
        include: {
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

      if (!recipe) {
        throw new CustomError('Recipe not found', 404);
      }

      res.json({
        success: true,
        data: { recipe },
      });
    } catch (error) {
      next(error);
    }
  },

  async updateRecipe(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = (req as any).user?.userId;
      const updateData = req.body;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Get user's organization
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { organizationId: true },
      });

      if (!user) {
        throw new CustomError('User not found', 404);
      }

      // Find existing recipe
      const existingRecipe = await prisma.recipe.findFirst({
        where: {
          id,
          organizationId: user.organizationId,
        },
      });

      if (!existingRecipe) {
        throw new CustomError('Recipe not found', 404);
      }

      // Check if user has permission to update recipe
      const canUpdate = existingRecipe.createdBy === userId || 
        ['super_admin', 'organization_admin', 'operations_manager'].includes((req as any).user?.role);

      if (!canUpdate) {
        throw new CustomError('Insufficient permissions to update recipe', 403);
      }

      // Update recipe (this will increment version automatically)
      const updatedRecipe = await prisma.recipe.update({
        where: { id },
        data: {
          ...updateData,
          version: existingRecipe.version + 1,
        },
        include: {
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

      logger.info('Recipe updated successfully', { 
        recipeId: updatedRecipe.id, 
        version: updatedRecipe.version,
        updatedBy: userId 
      });

      res.json({
        success: true,
        message: 'Recipe updated successfully',
        data: { recipe: updatedRecipe },
      });
    } catch (error) {
      next(error);
    }
  },

  async deleteRecipe(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = (req as any).user?.userId;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Get user's organization
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { organizationId: true },
      });

      if (!user) {
        throw new CustomError('User not found', 404);
      }

      // Find existing recipe
      const existingRecipe = await prisma.recipe.findFirst({
        where: {
          id,
          organizationId: user.organizationId,
        },
      });

      if (!existingRecipe) {
        throw new CustomError('Recipe not found', 404);
      }

      // Check if user has permission to delete recipe
      const canDelete = existingRecipe.createdBy === userId || 
        ['super_admin', 'organization_admin'].includes((req as any).user?.role);

      if (!canDelete) {
        throw new CustomError('Insufficient permissions to delete recipe', 403);
      }

      // Delete recipe
      await prisma.recipe.delete({
        where: { id },
      });

      logger.info('Recipe deleted successfully', { 
        recipeId: id,
        deletedBy: userId 
      });

      res.json({
        success: true,
        message: 'Recipe deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  async getRecipeVersions(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = (req as any).user?.userId;

      if (!userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Get user's organization
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { organizationId: true },
      });

      if (!user) {
        throw new CustomError('User not found', 404);
      }

      // Find recipe
      const recipe = await prisma.recipe.findFirst({
        where: {
          id,
          organizationId: user.organizationId,
        },
        select: {
          id: true,
          name: true,
          version: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      if (!recipe) {
        throw new CustomError('Recipe not found', 404);
      }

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

      res.json({
        success: true,
        data: { versions },
      });
    } catch (error) {
      next(error);
    }
  },
};

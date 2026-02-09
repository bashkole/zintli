import { Request, Response, NextFunction } from 'express';
import { RecipeService } from '@/services/recipeService';
import { userRepository } from '@/repositories';
import { CustomError } from '@/api/middleware/errorHandler';
import { logger } from '@/utils/logger';

const recipeService = new RecipeService();

export const recipeController = {
  async getRecipes(req: Request, res: Response, next: NextFunction) {
    try {
      const authUser = (req as any).user;
      const { 
        locationId, 
        search, 
        tags, 
        difficulty, 
        page = 1, 
        limit = 20 
      } = req.query;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Get user's organization
      const user = await userRepository.findById(authUser.userId);
      if (!user) {
        throw new CustomError('User not found', 404);
      }

      if (!user.organizationId) {
        throw new CustomError('User is not assigned to an organization', 400);
      }

      const result = await recipeService.listRecipes({
        organizationId: user.organizationId,
        locationId: locationId as string | undefined,
        search: search as string | undefined,
        tags: tags as string | string[] | undefined,
        difficulty: difficulty as string | undefined,
        page: Number(page),
        limit: Number(limit),
      });

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  async createRecipe(req: Request, res: Response, next: NextFunction) {
    try {
      const authUser = (req as any).user;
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

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      const recipe = await recipeService.createRecipe(
        {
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
          locationId,
        },
        authUser
      );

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
      const authUser = (req as any).user;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Get user's organization
      const user = await userRepository.findById(authUser.userId);
      if (!user || !user.organizationId) {
        throw new CustomError('User not found or not assigned to organization', 404);
      }

      const recipe = await recipeService.getRecipeById(id, user.organizationId);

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
      const authUser = (req as any).user;
      const updateData = req.body;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      const recipe = await recipeService.updateRecipe(id, updateData, authUser);

      res.json({
        success: true,
        message: 'Recipe updated successfully',
        data: { recipe },
      });
    } catch (error) {
      next(error);
    }
  },

  async deleteRecipe(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const authUser = (req as any).user;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      await recipeService.deleteRecipe(id, authUser);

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
      const authUser = (req as any).user;

      if (!authUser?.userId) {
        throw new CustomError('User not authenticated', 401);
      }

      // Get user's organization
      const user = await userRepository.findById(authUser.userId);
      if (!user || !user.organizationId) {
        throw new CustomError('User not found or not assigned to organization', 404);
      }

      const result = await recipeService.getRecipeVersions(id, user.organizationId);

      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
};

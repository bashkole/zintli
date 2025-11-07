import { Router } from 'express';
import { recipeController } from '@/api/controllers/recipeController';
import { validateRequest } from '@/api/middleware/validateRequest';
import { authenticateToken } from '@/api/middleware/auth';
import { 
  createRecipeSchema,
  updateRecipeSchema 
} from '@/api/middleware/validationSchemas';

const router = Router();

/**
 * @swagger
 * /api/v1/recipes:
 *   get:
 *     summary: Get recipes
 *     tags: [Recipes]
 *     parameters:
 *       - in: query
 *         name: locationId
 *         schema:
 *           type: string
 *         description: Filter by location
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in name and description
 *       - in: query
 *         name: tags
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *         description: Filter by tags
 *       - in: query
 *         name: difficulty
 *         schema:
 *           type: string
 *           enum: [EASY, MEDIUM, HARD]
 *         description: Filter by difficulty
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Items per page
 *     responses:
 *       200:
 *         description: Recipes retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/', authenticateToken, recipeController.getRecipes);

/**
 * @swagger
 * /api/v1/recipes:
 *   post:
 *     summary: Create recipe
 *     tags: [Recipes]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - ingredients
 *               - instructions
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               ingredients:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     name:
 *                       type: string
 *                     quantity:
 *                       type: number
 *                     unit:
 *                       type: string
 *                     notes:
 *                       type: string
 *               instructions:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     step:
 *                       type: number
 *                     instruction:
 *                       type: string
 *                     duration:
 *                       type: number
 *               servings:
 *                 type: number
 *               prepTime:
 *                 type: number
 *               cookTime:
 *                 type: number
 *               difficulty:
 *                 type: string
 *                 enum: [EASY, MEDIUM, HARD]
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *               isShared:
 *                 type: boolean
 *               locationId:
 *                 type: string
 *     responses:
 *       201:
 *         description: Recipe created successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 */
router.post('/', authenticateToken, validateRequest(createRecipeSchema), recipeController.createRecipe);

/**
 * @swagger
 * /api/v1/recipes/{id}:
 *   get:
 *     summary: Get recipe by ID
 *     tags: [Recipes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Recipe retrieved successfully
 *       404:
 *         description: Recipe not found
 *       401:
 *         description: Unauthorized
 */
router.get('/:id', authenticateToken, recipeController.getRecipeById);

/**
 * @swagger
 * /api/v1/recipes/{id}:
 *   put:
 *     summary: Update recipe
 *     tags: [Recipes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               ingredients:
 *                 type: array
 *               instructions:
 *                 type: array
 *               servings:
 *                 type: number
 *               prepTime:
 *                 type: number
 *               cookTime:
 *                 type: number
 *               difficulty:
 *                 type: string
 *                 enum: [EASY, MEDIUM, HARD]
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *               isShared:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Recipe updated successfully
 *       404:
 *         description: Recipe not found
 *       401:
 *         description: Unauthorized
 */
router.put('/:id', authenticateToken, validateRequest(updateRecipeSchema), recipeController.updateRecipe);

/**
 * @swagger
 * /api/v1/recipes/{id}:
 *   delete:
 *     summary: Delete recipe
 *     tags: [Recipes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Recipe deleted successfully
 *       404:
 *         description: Recipe not found
 *       401:
 *         description: Unauthorized
 */
router.delete('/:id', authenticateToken, recipeController.deleteRecipe);

/**
 * @swagger
 * /api/v1/recipes/{id}/versions:
 *   get:
 *     summary: Get recipe versions
 *     tags: [Recipes]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Recipe versions retrieved successfully
 *       404:
 *         description: Recipe not found
 *       401:
 *         description: Unauthorized
 */
router.get('/:id/versions', authenticateToken, recipeController.getRecipeVersions);

export { router as recipeRoutes };

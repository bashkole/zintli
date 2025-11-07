import { Router } from 'express';
import { profitabilityController } from '@/api/controllers/profitabilityController';
import { validateRequest } from '@/api/middleware/validateRequest';
import { authenticateToken } from '@/api/middleware/auth';
import { 
  analyzeRecipeProfitabilitySchema,
  compareRecipeProfitabilitySchema,
  analyzeLocationProfitabilitySchema
} from '@/api/middleware/validationSchemas';

const router = Router();

/**
 * @swagger
 * /api/v1/profitability/recipes/{recipeId}/analysis:
 *   get:
 *     summary: Analyze recipe profitability
 *     tags: [Profitability]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: recipeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Recipe ID
 *       - in: query
 *         name: locationId
 *         schema:
 *           type: string
 *         description: Location ID (optional)
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date for analysis
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: End date for analysis
 *     responses:
 *       200:
 *         description: Recipe profitability analysis retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     recipeId:
 *                       type: string
 *                     recipeName:
 *                       type: string
 *                     locationId:
 *                       type: string
 *                     locationName:
 *                       type: string
 *                     period:
 *                       type: object
 *                       properties:
 *                         startDate:
 *                           type: string
 *                           format: date-time
 *                         endDate:
 *                           type: string
 *                           format: date-time
 *                     metrics:
 *                       type: object
 *                       properties:
 *                         totalSales:
 *                           type: number
 *                         totalCost:
 *                           type: number
 *                         grossProfit:
 *                           type: number
 *                         grossMargin:
 *                           type: number
 *                         netProfit:
 *                           type: number
 *                         netMargin:
 *                           type: number
 *                         salesVolume:
 *                           type: integer
 *                         averageSellingPrice:
 *                           type: number
 *                         averageCost:
 *                           type: number
 *                         profitPerUnit:
 *                           type: number
 *                     trends:
 *                       type: object
 *                       properties:
 *                         salesTrend:
 *                           type: string
 *                           enum: [INCREASING, DECREASING, STABLE]
 *                         costTrend:
 *                           type: string
 *                           enum: [INCREASING, DECREASING, STABLE]
 *                         marginTrend:
 *                           type: string
 *                           enum: [INCREASING, DECREASING, STABLE]
 *                     recommendations:
 *                       type: array
 *                       items:
 *                         type: string
 *       404:
 *         description: Recipe not found
 */
router.get(
  '/recipes/:recipeId/analysis',
  authenticateToken,
  validateRequest(analyzeRecipeProfitabilitySchema),
  profitabilityController.analyzeRecipeProfitability
);

/**
 * @swagger
 * /api/v1/profitability/recipes/comparison:
 *   get:
 *     summary: Compare recipe profitability
 *     tags: [Profitability]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: locationId
 *         schema:
 *           type: string
 *         description: Location ID (optional)
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date for comparison
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: End date for comparison
 *     responses:
 *       200:
 *         description: Recipe profitability comparison retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     recipes:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           recipeId:
 *                             type: string
 *                           recipeName:
 *                             type: string
 *                           grossMargin:
 *                             type: number
 *                           netMargin:
 *                             type: number
 *                           salesVolume:
 *                             type: integer
 *                           totalProfit:
 *                             type: number
 *                           rank:
 *                             type: integer
 *                     bestPerformer:
 *                       type: object
 *                       properties:
 *                         recipeId:
 *                           type: string
 *                         recipeName:
 *                           type: string
 *                         grossMargin:
 *                           type: number
 *                     worstPerformer:
 *                       type: object
 *                       properties:
 *                         recipeId:
 *                           type: string
 *                         recipeName:
 *                           type: string
 *                         grossMargin:
 *                           type: number
 *       400:
 *         description: Bad request
 */
router.get(
  '/recipes/comparison',
  authenticateToken,
  validateRequest(compareRecipeProfitabilitySchema),
  profitabilityController.compareRecipeProfitability
);

/**
 * @swagger
 * /api/v1/profitability/locations/analysis:
 *   get:
 *     summary: Analyze location profitability
 *     tags: [Profitability]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date for analysis
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: End date for analysis
 *     responses:
 *       200:
 *         description: Location profitability analysis retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       locationId:
 *                         type: string
 *                       locationName:
 *                         type: string
 *                       totalSales:
 *                         type: number
 *                       totalCost:
 *                         type: number
 *                       grossProfit:
 *                         type: number
 *                       grossMargin:
 *                         type: number
 *                       recipeCount:
 *                         type: integer
 *                       topPerformingRecipes:
 *                         type: array
 *                         items:
 *                           type: object
 *                           properties:
 *                             recipeId:
 *                               type: string
 *                             recipeName:
 *                               type: string
 *                             grossMargin:
 *                               type: number
 *                             salesVolume:
 *                               type: integer
 *       400:
 *         description: Bad request
 */
router.get(
  '/locations/analysis',
  authenticateToken,
  validateRequest(analyzeLocationProfitabilitySchema),
  profitabilityController.analyzeLocationProfitability
);

export { router as profitabilityRoutes };

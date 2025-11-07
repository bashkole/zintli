import { Router } from 'express';
import { costingController } from '@/api/controllers/costingController';
import { validateRequest } from '@/api/middleware/validateRequest';
import { authenticateToken } from '@/api/middleware/auth';
import { 
  calculateRecipeCostSchema,
  recalculateAllCostsSchema,
  getCostTrendSchema
} from '@/api/middleware/validationSchemas';

const router = Router();

/**
 * @swagger
 * /api/v1/costing/recipes/{recipeId}/calculate:
 *   post:
 *     summary: Calculate recipe cost
 *     tags: [Costing]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: recipeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Recipe ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               locationId:
 *                 type: string
 *                 description: Location ID (optional)
 *               useLocationSpecificPrices:
 *                 type: boolean
 *                 default: false
 *               preferredSupplierId:
 *                 type: string
 *                 description: Preferred supplier ID (optional)
 *               fallbackToAnySupplier:
 *                 type: boolean
 *                 default: true
 *     responses:
 *       200:
 *         description: Recipe cost calculated successfully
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
 *                     locationId:
 *                       type: string
 *                     totalCost:
 *                       type: number
 *                     costPerServing:
 *                       type: number
 *                     ingredientCosts:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           productId:
 *                             type: string
 *                           productName:
 *                             type: string
 *                           quantity:
 *                             type: number
 *                           unit:
 *                             type: string
 *                           unitPrice:
 *                             type: number
 *                           totalCost:
 *                             type: number
 *                           supplierId:
 *                             type: string
 *                           supplierName:
 *                             type: string
 *                     calculatedAt:
 *                       type: string
 *                       format: date-time
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Recipe not found
 */
router.post(
  '/recipes/:recipeId/calculate',
  authenticateToken,
  validateRequest(calculateRecipeCostSchema),
  costingController.calculateRecipeCost
);

/**
 * @swagger
 * /api/v1/costing/recipes/{recipeId}/latest:
 *   get:
 *     summary: Get latest recipe cost
 *     tags: [Costing]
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
 *     responses:
 *       200:
 *         description: Latest recipe cost retrieved successfully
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
 *                     locationId:
 *                       type: string
 *                     totalCost:
 *                       type: number
 *                     costPerServing:
 *                       type: number
 *                     ingredientCosts:
 *                       type: array
 *                       items:
 *                         type: object
 *                     calculatedAt:
 *                       type: string
 *                       format: date-time
 *       404:
 *         description: Recipe cost not found
 */
router.get(
  '/recipes/:recipeId/latest',
  authenticateToken,
  costingController.getLatestRecipeCost
);

/**
 * @swagger
 * /api/v1/costing/recipes/{recipeId}/trend:
 *   get:
 *     summary: Get recipe cost trend
 *     tags: [Costing]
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
 *         name: days
 *         schema:
 *           type: integer
 *           default: 30
 *         description: Number of days to look back
 *     responses:
 *       200:
 *         description: Recipe cost trend retrieved successfully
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
 *                       recipeId:
 *                         type: string
 *                       locationId:
 *                         type: string
 *                       totalCost:
 *                         type: number
 *                       costPerServing:
 *                         type: number
 *                       calculatedAt:
 *                         type: string
 *                         format: date-time
 *       400:
 *         description: Bad request
 */
router.get(
  '/recipes/:recipeId/trend',
  authenticateToken,
  validateRequest(getCostTrendSchema),
  costingController.getRecipeCostTrend
);

/**
 * @swagger
 * /api/v1/costing/recipes/{recipeId}/variance:
 *   get:
 *     summary: Calculate recipe cost variance
 *     tags: [Costing]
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
 *         name: currentPeriodDays
 *         schema:
 *           type: integer
 *           default: 7
 *         description: Current period in days
 *       - in: query
 *         name: previousPeriodDays
 *         schema:
 *           type: integer
 *           default: 7
 *         description: Previous period in days
 *     responses:
 *       200:
 *         description: Recipe cost variance calculated successfully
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
 *                     currentAverage:
 *                       type: number
 *                     previousAverage:
 *                       type: number
 *                     variance:
 *                       type: number
 *                     variancePercentage:
 *                       type: number
 *       400:
 *         description: Bad request
 */
router.get(
  '/recipes/:recipeId/variance',
  authenticateToken,
  costingController.calculateCostVariance
);

/**
 * @swagger
 * /api/v1/costing/recalculate-all:
 *   post:
 *     summary: Recalculate all recipe costs
 *     tags: [Costing]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               locationId:
 *                 type: string
 *                 description: Location ID (optional)
 *               useLocationSpecificPrices:
 *                 type: boolean
 *                 default: false
 *               preferredSupplierId:
 *                 type: string
 *                 description: Preferred supplier ID (optional)
 *               fallbackToAnySupplier:
 *                 type: boolean
 *                 default: true
 *     responses:
 *       200:
 *         description: All recipe costs recalculated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       400:
 *         description: Bad request
 */
router.post(
  '/recalculate-all',
  authenticateToken,
  validateRequest(recalculateAllCostsSchema),
  costingController.recalculateAllRecipeCosts
);

export { router as costingRoutes };

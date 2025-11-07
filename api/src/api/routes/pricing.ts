import { Router } from 'express';
import { pricingController } from '@/api/controllers/pricingController';
import { validateRequest } from '@/api/middleware/validateRequest';
import { authenticateToken } from '@/api/middleware/auth';
import { 
  updateSupplierPriceSchema,
  getPriceComparisonSchema,
  getPriceTrendSchema,
  getSupplierPriceChangesSchema
} from '@/api/middleware/validationSchemas';

const router = Router();

/**
 * @swagger
 * /api/v1/pricing/suppliers/{supplierId}/products/{productId}:
 *   put:
 *     summary: Update supplier price
 *     tags: [Pricing]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: supplierId
 *         required: true
 *         schema:
 *           type: string
 *         description: Supplier ID
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - price
 *               - unit
 *               - effectiveDate
 *             properties:
 *               price:
 *                 type: number
 *                 description: New price
 *               unit:
 *                 type: string
 *                 description: Unit of measurement
 *               effectiveDate:
 *                 type: string
 *                 format: date-time
 *                 description: When the price becomes effective
 *               reason:
 *                 type: string
 *                 description: Reason for price change
 *     responses:
 *       200:
 *         description: Supplier price updated successfully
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
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Supplier or product not found
 */
router.put(
  '/suppliers/:supplierId/products/:productId',
  authenticateToken,
  validateRequest(updateSupplierPriceSchema),
  pricingController.updateSupplierPrice
);

/**
 * @swagger
 * /api/v1/pricing/products/{productId}/comparison:
 *   get:
 *     summary: Get product price comparison across suppliers
 *     tags: [Pricing]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ID
 *       - in: query
 *         name: locationId
 *         schema:
 *           type: string
 *         description: Location ID (optional)
 *     responses:
 *       200:
 *         description: Price comparison retrieved successfully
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
 *                     productId:
 *                       type: string
 *                     productName:
 *                       type: string
 *                     suppliers:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           supplierId:
 *                             type: string
 *                           supplierName:
 *                             type: string
 *                           price:
 *                             type: number
 *                           unit:
 *                             type: string
 *                           effectiveDate:
 *                             type: string
 *                             format: date-time
 *                           isActive:
 *                             type: boolean
 *                     bestPrice:
 *                       type: object
 *                       properties:
 *                         supplierId:
 *                           type: string
 *                         supplierName:
 *                           type: string
 *                         price:
 *                           type: number
 *                         savings:
 *                           type: number
 *       404:
 *         description: Product not found
 */
router.get(
  '/products/:productId/comparison',
  authenticateToken,
  validateRequest(getPriceComparisonSchema),
  pricingController.getProductPriceComparison
);

/**
 * @swagger
 * /api/v1/pricing/products/{productId}/suppliers/{supplierId}/trend:
 *   get:
 *     summary: Get product price trend from supplier
 *     tags: [Pricing]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ID
 *       - in: path
 *         name: supplierId
 *         required: true
 *         schema:
 *           type: string
 *         description: Supplier ID
 *       - in: query
 *         name: days
 *         schema:
 *           type: integer
 *           default: 90
 *         description: Number of days to look back
 *     responses:
 *       200:
 *         description: Price trend retrieved successfully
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
 *                     productId:
 *                       type: string
 *                     productName:
 *                       type: string
 *                     supplierId:
 *                       type: string
 *                     supplierName:
 *                       type: string
 *                     prices:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           date:
 *                             type: string
 *                             format: date-time
 *                           price:
 *                             type: number
 *                           changeType:
 *                             type: string
 *                             enum: [INCREASE, DECREASE, TEMPORARY, PERMANENT]
 *                     averagePrice:
 *                       type: number
 *                     priceVolatility:
 *                       type: number
 *                     trend:
 *                       type: string
 *                       enum: [INCREASING, DECREASING, STABLE]
 *       404:
 *         description: Product or supplier not found
 */
router.get(
  '/products/:productId/suppliers/:supplierId/trend',
  authenticateToken,
  validateRequest(getPriceTrendSchema),
  pricingController.getProductPriceTrend
);

/**
 * @swagger
 * /api/v1/pricing/suppliers/{supplierId}/changes:
 *   get:
 *     summary: Get supplier price changes
 *     tags: [Pricing]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: supplierId
 *         required: true
 *         schema:
 *           type: string
 *         description: Supplier ID
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         description: End date
 *     responses:
 *       200:
 *         description: Price changes retrieved successfully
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
 *                       id:
 *                         type: string
 *                       productId:
 *                         type: string
 *                       productName:
 *                         type: string
 *                       oldPrice:
 *                         type: number
 *                       newPrice:
 *                         type: number
 *                       changeType:
 *                         type: string
 *                         enum: [INCREASE, DECREASE, TEMPORARY, PERMANENT]
 *                       effectiveDate:
 *                         type: string
 *                         format: date-time
 *                       reason:
 *                         type: string
 *       400:
 *         description: Bad request
 */
router.get(
  '/suppliers/:supplierId/changes',
  authenticateToken,
  validateRequest(getSupplierPriceChangesSchema),
  pricingController.getSupplierPriceChanges
);

/**
 * @swagger
 * /api/v1/pricing/suppliers/{supplierId}/performance:
 *   get:
 *     summary: Get supplier price performance analytics
 *     tags: [Pricing]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: supplierId
 *         required: true
 *         schema:
 *           type: string
 *         description: Supplier ID
 *       - in: query
 *         name: days
 *         schema:
 *           type: integer
 *           default: 30
 *         description: Number of days to analyze
 *     responses:
 *       200:
 *         description: Supplier performance analytics retrieved successfully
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
 *                     supplierId:
 *                       type: string
 *                     supplierName:
 *                       type: string
 *                     totalPriceChanges:
 *                       type: integer
 *                     averagePriceIncrease:
 *                       type: number
 *                     averagePriceDecrease:
 *                       type: number
 *                     mostVolatileProducts:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           productId:
 *                             type: string
 *                           productName:
 *                             type: string
 *                           volatility:
 *                             type: number
 *                     priceStabilityScore:
 *                       type: number
 *       404:
 *         description: Supplier not found
 */
router.get(
  '/suppliers/:supplierId/performance',
  authenticateToken,
  pricingController.getSupplierPricePerformance
);

export { router as pricingRoutes };

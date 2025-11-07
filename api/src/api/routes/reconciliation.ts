import { Router } from 'express';
import { reconciliationController } from '@/api/controllers/reconciliationController';
import { validateRequest } from '@/api/middleware/validateRequest';
import { authenticateToken } from '@/api/middleware/auth';
import { 
  reconcileStockSchema,
  generateReconciliationReportSchema,
  getReconciliationHistorySchema,
  exportReconciliationSchema
} from '@/api/middleware/validationSchemas';

const router = Router();

/**
 * @swagger
 * /api/v1/reconciliation/locations/{locationId}/reconcile:
 *   post:
 *     summary: Perform stock reconciliation for a location
 *     tags: [Reconciliation]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: locationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Location ID
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reconciliationDate:
 *                 type: string
 *                 format: date-time
 *                 description: Date for reconciliation (defaults to current date)
 *     responses:
 *       200:
 *         description: Stock reconciliation completed successfully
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
 *                     locationId:
 *                       type: string
 *                     locationName:
 *                       type: string
 *                     reconciliationDate:
 *                       type: string
 *                       format: date-time
 *                     totalProducts:
 *                       type: integer
 *                     reconciledProducts:
 *                       type: integer
 *                     discrepancies:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           productId:
 *                             type: string
 *                           productName:
 *                             type: string
 *                           expectedQuantity:
 *                             type: number
 *                           actualQuantity:
 *                             type: number
 *                           variance:
 *                             type: number
 *                           variancePercentage:
 *                             type: number
 *                           varianceValue:
 *                             type: number
 *                           severity:
 *                             type: string
 *                             enum: [LOW, MEDIUM, HIGH, CRITICAL]
 *                           possibleCauses:
 *                             type: array
 *                             items:
 *                               type: string
 *                           recommendations:
 *                             type: array
 *                             items:
 *                               type: string
 *                     summary:
 *                       type: object
 *                       properties:
 *                         totalVariance:
 *                           type: number
 *                         totalVarianceValue:
 *                           type: number
 *                         averageVariancePercentage:
 *                           type: number
 *                         criticalDiscrepancies:
 *                           type: integer
 *       404:
 *         description: Location not found
 */
router.post(
  '/locations/:locationId/reconcile',
  authenticateToken,
  validateRequest(reconcileStockSchema),
  reconciliationController.reconcileStock
);

/**
 * @swagger
 * /api/v1/reconciliation/reports:
 *   post:
 *     summary: Generate reconciliation report for multiple locations
 *     tags: [Reconciliation]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - startDate
 *               - endDate
 *             properties:
 *               startDate:
 *                 type: string
 *                 format: date
 *                 description: Start date for report
 *               endDate:
 *                 type: string
 *                 format: date
 *                 description: End date for report
 *     responses:
 *       200:
 *         description: Reconciliation report generated successfully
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
 *                       period:
 *                         type: object
 *                         properties:
 *                           startDate:
 *                             type: string
 *                             format: date-time
 *                           endDate:
 *                             type: string
 *                             format: date-time
 *                       results:
 *                         type: array
 *                         items:
 *                           type: object
 *                       trends:
 *                         type: object
 *                         properties:
 *                           totalDiscrepancies:
 *                             type: integer
 *                           averageVariance:
 *                             type: number
 *                           improvementTrend:
 *                             type: string
 *                             enum: [IMPROVING, DECLINING, STABLE]
 *       400:
 *         description: Bad request
 */
router.post(
  '/reports',
  authenticateToken,
  validateRequest(generateReconciliationReportSchema),
  reconciliationController.generateReconciliationReport
);

/**
 * @swagger
 * /api/v1/reconciliation/locations/{locationId}/history:
 *   get:
 *     summary: Get reconciliation history for a location
 *     tags: [Reconciliation]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: locationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Location ID
 *       - in: query
 *         name: days
 *         schema:
 *           type: integer
 *           default: 30
 *         description: Number of days to look back
 *     responses:
 *       200:
 *         description: Reconciliation history retrieved successfully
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
 *                       reconciliationDate:
 *                         type: string
 *                         format: date-time
 *                       totalProducts:
 *                         type: integer
 *                       reconciledProducts:
 *                         type: integer
 *                       discrepancies:
 *                         type: array
 *                         items:
 *                           type: object
 *                       summary:
 *                         type: object
 *       404:
 *         description: Location not found
 */
router.get(
  '/locations/:locationId/history',
  authenticateToken,
  validateRequest(getReconciliationHistorySchema),
  reconciliationController.getReconciliationHistory
);

/**
 * @swagger
 * /api/v1/reconciliation/export/{reconciliationId}:
 *   get:
 *     summary: Export reconciliation data to CSV
 *     tags: [Reconciliation]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reconciliationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Reconciliation ID
 *     responses:
 *       200:
 *         description: Reconciliation data exported successfully
 *         content:
 *           text/csv:
 *             schema:
 *               type: string
 *               example: |
 *                 Product ID,Product Name,Expected Quantity,Actual Quantity,Variance,Variance Percentage,Variance Value,Severity,Possible Causes,Recommendations
 *                 product-123,Flour,100,95,-5,-5.00,-12.50,MEDIUM,"Under-ordering or delivery shortfall; Waste/spoilage not recorded","Consider increasing future orders; Check for waste or spoilage issues"
 *       404:
 *         description: Reconciliation not found
 */
router.get(
  '/export/:reconciliationId',
  authenticateToken,
  validateRequest(exportReconciliationSchema),
  reconciliationController.exportReconciliationToCSV
);

export { router as reconciliationRoutes };

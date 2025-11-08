import { Router } from 'express';
import { reportsController } from '@/api/controllers/reportsController';
import { validateRequest } from '@/api/middleware/validateRequest';
import { authenticateToken } from '@/api/middleware/auth';
import { 
  generateDailyCostReportSchema,
  generateWeeklyCostReportSchema,
  generateMonthlyCostReportSchema,
  generateProfitabilityReportSchema,
  getReportSchema,
  downloadReportSchema
} from '@/api/middleware/validationSchemas';

const router = Router();

/**
 * @swagger
 * /api/v1/reports/daily-cost:
 *   post:
 *     summary: Generate daily cost report
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - date
 *             properties:
 *               date:
 *                 type: string
 *                 format: date
 *                 description: Date for the report
 *               locationId:
 *                 type: string
 *                 description: Location ID (optional)
 *               format:
 *                 type: string
 *                 enum: [PDF, EXCEL, CSV]
 *                 default: PDF
 *                 description: Report format
 *               includeCharts:
 *                 type: boolean
 *                 default: false
 *                 description: Include charts in the report
 *               includeDetails:
 *                 type: boolean
 *                 default: true
 *                 description: Include detailed breakdown
 *     responses:
 *       200:
 *         description: Daily cost report generated successfully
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
 *                     reportId:
 *                       type: string
 *                     name:
 *                       type: string
 *                     type:
 *                       type: string
 *                     period:
 *                       type: string
 *                     locationId:
 *                       type: string
 *                     locationName:
 *                       type: string
 *                     generatedAt:
 *                       type: string
 *                       format: date-time
 *                     filePath:
 *                       type: string
 *                     fileFormat:
 *                       type: string
 *       400:
 *         description: Bad request
 */
router.post(
  '/daily-cost',
  authenticateToken,
  validateRequest(generateDailyCostReportSchema),
  reportsController.generateDailyCostReport
);

/**
 * @swagger
 * /api/v1/reports/weekly-cost:
 *   post:
 *     summary: Generate weekly cost report
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - weekStartDate
 *             properties:
 *               weekStartDate:
 *                 type: string
 *                 format: date
 *                 description: Start date of the week
 *               locationId:
 *                 type: string
 *                 description: Location ID (optional)
 *               format:
 *                 type: string
 *                 enum: [PDF, EXCEL, CSV]
 *                 default: PDF
 *                 description: Report format
 *               includeCharts:
 *                 type: boolean
 *                 default: false
 *                 description: Include charts in the report
 *               includeDetails:
 *                 type: boolean
 *                 default: true
 *                 description: Include detailed breakdown
 *     responses:
 *       200:
 *         description: Weekly cost report generated successfully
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
 *                     reportId:
 *                       type: string
 *                     name:
 *                       type: string
 *                     type:
 *                       type: string
 *                     period:
 *                       type: string
 *                     locationId:
 *                       type: string
 *                     locationName:
 *                       type: string
 *                     generatedAt:
 *                       type: string
 *                       format: date-time
 *                     filePath:
 *                       type: string
 *                     fileFormat:
 *                       type: string
 *       400:
 *         description: Bad request
 */
router.post(
  '/weekly-cost',
  authenticateToken,
  validateRequest(generateWeeklyCostReportSchema),
  reportsController.generateWeeklyCostReport
);

/**
 * @swagger
 * /api/v1/reports/monthly-cost:
 *   post:
 *     summary: Generate monthly cost report
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - year
 *               - month
 *             properties:
 *               year:
 *                 type: integer
 *                 description: Year for the report
 *               month:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 12
 *                 description: Month for the report
 *               locationId:
 *                 type: string
 *                 description: Location ID (optional)
 *               format:
 *                 type: string
 *                 enum: [PDF, EXCEL, CSV]
 *                 default: PDF
 *                 description: Report format
 *               includeCharts:
 *                 type: boolean
 *                 default: false
 *                 description: Include charts in the report
 *               includeDetails:
 *                 type: boolean
 *                 default: true
 *                 description: Include detailed breakdown
 *     responses:
 *       200:
 *         description: Monthly cost report generated successfully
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
 *                     reportId:
 *                       type: string
 *                     name:
 *                       type: string
 *                     type:
 *                       type: string
 *                     period:
 *                       type: string
 *                     locationId:
 *                       type: string
 *                     locationName:
 *                       type: string
 *                     generatedAt:
 *                       type: string
 *                       format: date-time
 *                     filePath:
 *                       type: string
 *                     fileFormat:
 *                       type: string
 *       400:
 *         description: Bad request
 */
router.post(
  '/monthly-cost',
  authenticateToken,
  validateRequest(generateMonthlyCostReportSchema),
  reportsController.generateMonthlyCostReport
);

/**
 * @swagger
 * /api/v1/reports/profitability:
 *   post:
 *     summary: Generate profitability report
 *     tags: [Reports]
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
 *                 description: Start date for the report
 *               endDate:
 *                 type: string
 *                 format: date
 *                 description: End date for the report
 *               locationId:
 *                 type: string
 *                 description: Location ID (optional)
 *               format:
 *                 type: string
 *                 enum: [PDF, EXCEL, CSV]
 *                 default: PDF
 *                 description: Report format
 *               includeCharts:
 *                 type: boolean
 *                 default: false
 *                 description: Include charts in the report
 *               includeDetails:
 *                 type: boolean
 *                 default: true
 *                 description: Include detailed breakdown
 *     responses:
 *       200:
 *         description: Profitability report generated successfully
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
 *                     reportId:
 *                       type: string
 *                     name:
 *                       type: string
 *                     type:
 *                       type: string
 *                     period:
 *                       type: string
 *                     locationId:
 *                       type: string
 *                     locationName:
 *                       type: string
 *                     generatedAt:
 *                       type: string
 *                       format: date-time
 *                     filePath:
 *                       type: string
 *                     fileFormat:
 *                       type: string
 *       400:
 *         description: Bad request
 */
router.post(
  '/profitability',
  authenticateToken,
  validateRequest(generateProfitabilityReportSchema),
  reportsController.generateProfitabilityReport
);

router.get(
  '/cost-summary',
  authenticateToken,
  reportsController.getCostSummary
);

router.get(
  '/expense-analytics',
  authenticateToken,
  reportsController.getExpenseAnalytics
);

router.get(
  '/supplier-performance',
  authenticateToken,
  reportsController.getSupplierPerformance
);

/**
 * @swagger
 * /api/v1/reports/{reportId}:
 *   get:
 *     summary: Get report details
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reportId
 *         required: true
 *         schema:
 *           type: string
 *         description: Report ID
 *     responses:
 *       200:
 *         description: Report details retrieved successfully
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
 *                     reportId:
 *                       type: string
 *                     name:
 *                       type: string
 *                     type:
 *                       type: string
 *                     period:
 *                       type: string
 *                     locationId:
 *                       type: string
 *                     locationName:
 *                       type: string
 *                     generatedAt:
 *                       type: string
 *                       format: date-time
 *                     data:
 *                       type: object
 *                     filePath:
 *                       type: string
 *                     fileFormat:
 *                       type: string
 *       404:
 *         description: Report not found
 */
router.get(
  '/:reportId',
  authenticateToken,
  validateRequest(getReportSchema),
  reportsController.getReport
);

/**
 * @swagger
 * /api/v1/reports/{reportId}/download:
 *   get:
 *     summary: Download report file
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reportId
 *         required: true
 *         schema:
 *           type: string
 *         description: Report ID
 *     responses:
 *       200:
 *         description: Report file downloaded successfully
 *         content:
 *           application/octet-stream:
 *             schema:
 *               type: string
 *               format: binary
 *       404:
 *         description: Report or file not found
 */
router.get(
  '/:reportId/download',
  authenticateToken,
  validateRequest(downloadReportSchema),
  reportsController.downloadReport
);

export { router as reportsRoutes };

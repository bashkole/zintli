import { Router } from 'express';
import { uploadController } from '@/api/controllers/uploadController';
import { validateRequest } from '@/api/middleware/validateRequest';
import { authenticateToken } from '@/api/middleware/auth';
import { upload } from '@/api/middleware/upload';
import { 
  getUploadStatusSchema,
  getUploadTemplateSchema
} from '@/api/middleware/validationSchemas';

const router = Router();

/**
 * @swagger
 * /api/v1/uploads/sales:
 *   post:
 *     summary: Upload sales data CSV
 *     tags: [Uploads]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: CSV file with sales data
 *     responses:
 *       200:
 *         description: Sales data uploaded and processed successfully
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
 *                     uploadId:
 *                       type: string
 *                     status:
 *                       type: string
 *                       enum: [PENDING, PROCESSING, COMPLETED, FAILED]
 *                     totalRecords:
 *                       type: integer
 *                     processedRecords:
 *                       type: integer
 *                     errorRecords:
 *                       type: integer
 *                     errors:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           row:
 *                             type: integer
 *                           field:
 *                             type: string
 *                           message:
 *                             type: string
 *                           value:
 *                             type: any
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 */
router.post(
  '/sales',
  authenticateToken,
  upload.single('file'),
  uploadController.uploadSalesData
);

/**
 * @swagger
 * /api/v1/uploads/stock:
 *   post:
 *     summary: Upload stock data CSV
 *     tags: [Uploads]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - file
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: CSV file with stock data
 *     responses:
 *       200:
 *         description: Stock data uploaded and processed successfully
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
 *                     uploadId:
 *                       type: string
 *                     status:
 *                       type: string
 *                       enum: [PENDING, PROCESSING, COMPLETED, FAILED]
 *                     totalRecords:
 *                       type: integer
 *                     processedRecords:
 *                       type: integer
 *                     errorRecords:
 *                       type: integer
 *                     errors:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           row:
 *                             type: integer
 *                           field:
 *                             type: string
 *                           message:
 *                             type: string
 *                           value:
 *                             type: any
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 */
router.post(
  '/stock',
  authenticateToken,
  upload.single('file'),
  uploadController.uploadStockData
);

/**
 * @swagger
 * /api/v1/uploads/{uploadId}/status:
 *   get:
 *     summary: Get upload status
 *     tags: [Uploads]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: uploadId
 *         required: true
 *         schema:
 *           type: string
 *         description: Upload ID
 *       - in: query
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [sales, stock]
 *         description: Upload type
 *     responses:
 *       200:
 *         description: Upload status retrieved successfully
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
 *                     uploadId:
 *                       type: string
 *                     status:
 *                       type: string
 *                       enum: [PENDING, PROCESSING, COMPLETED, FAILED]
 *                     totalRecords:
 *                       type: integer
 *                     processedRecords:
 *                       type: integer
 *                     errorRecords:
 *                       type: integer
 *                     errors:
 *                       type: array
 *                       items:
 *                         type: object
 *       404:
 *         description: Upload not found
 */
router.get(
  '/:uploadId/status',
  authenticateToken,
  validateRequest(getUploadStatusSchema),
  uploadController.getUploadStatus
);

/**
 * @swagger
 * /api/v1/uploads/templates/sales:
 *   get:
 *     summary: Get sales upload template
 *     tags: [Uploads]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Sales upload template retrieved successfully
 *         content:
 *           text/csv:
 *             schema:
 *               type: string
 *               example: |
 *                 recipeId,locationId,date,quantity,unitPrice,totalAmount
 *                 recipe-123,location-456,2024-01-15,10,5.50,55.00
 *                 recipe-789,location-456,2024-01-15,5,3.25,16.25
 *       401:
 *         description: Unauthorized
 */
router.get(
  '/templates/sales',
  authenticateToken,
  uploadController.getSalesUploadTemplate
);

/**
 * @swagger
 * /api/v1/uploads/templates/stock:
 *   get:
 *     summary: Get stock upload template
 *     tags: [Uploads]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Stock upload template retrieved successfully
 *         content:
 *           text/csv:
 *             schema:
 *               type: string
 *               example: |
 *                 productId,locationId,date,quantity,unit,unitCost,totalValue
 *                 product-123,location-456,2024-01-15,100,kg,2.50,250.00
 *                 product-789,location-456,2024-01-15,50,pieces,1.25,62.50
 *       401:
 *         description: Unauthorized
 */
router.get(
  '/templates/stock',
  authenticateToken,
  uploadController.getStockUploadTemplate
);

export { router as uploadRoutes };

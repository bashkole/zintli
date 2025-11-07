import { Router } from 'express';
import { organizationController } from '@/api/controllers/organizationController';
import { validateRequest } from '@/api/middleware/validateRequest';
import { authenticateToken } from '@/api/middleware/auth';
import { 
  createOrganizationSchema, 
  updateOrganizationSchema,
  createLocationSchema,
  updateLocationSchema 
} from '@/api/middleware/validationSchemas';

const router = Router();

/**
 * @swagger
 * /api/v1/organizations:
 *   get:
 *     summary: Get organizations
 *     tags: [Organizations]
 *     responses:
 *       200:
 *         description: Organizations retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/', authenticateToken, organizationController.getOrganizations);

/**
 * @swagger
 * /api/v1/organizations:
 *   post:
 *     summary: Create organization
 *     tags: [Organizations]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               settings:
 *                 type: object
 *     responses:
 *       201:
 *         description: Organization created successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 */
router.post('/', authenticateToken, validateRequest(createOrganizationSchema), organizationController.createOrganization);

/**
 * @swagger
 * /api/v1/organizations/{id}:
 *   get:
 *     summary: Get organization by ID
 *     tags: [Organizations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Organization retrieved successfully
 *       404:
 *         description: Organization not found
 *       401:
 *         description: Unauthorized
 */
router.get('/:id', authenticateToken, organizationController.getOrganizationById);

/**
 * @swagger
 * /api/v1/organizations/{id}:
 *   put:
 *     summary: Update organization
 *     tags: [Organizations]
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
 *               settings:
 *                 type: object
 *     responses:
 *       200:
 *         description: Organization updated successfully
 *       404:
 *         description: Organization not found
 *       401:
 *         description: Unauthorized
 */
router.put('/:id', authenticateToken, validateRequest(updateOrganizationSchema), organizationController.updateOrganization);

/**
 * @swagger
 * /api/v1/organizations/{id}/locations:
 *   get:
 *     summary: Get organization locations
 *     tags: [Organizations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Locations retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/:id/locations', authenticateToken, organizationController.getOrganizationLocations);

/**
 * @swagger
 * /api/v1/organizations/{id}/locations:
 *   post:
 *     summary: Create location in organization
 *     tags: [Organizations]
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
 *             required:
 *               - name
 *               - address
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               address:
 *                 type: object
 *               settings:
 *                 type: object
 *     responses:
 *       201:
 *         description: Location created successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 */
router.post('/:id/locations', authenticateToken, validateRequest(createLocationSchema), organizationController.createLocation);

/**
 * @swagger
 * /api/v1/organizations/{id}:
 *   delete:
 *     summary: Delete organization
 *     tags: [Organizations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Organization deleted successfully
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Organization not found
 *       401:
 *         description: Unauthorized
 */
router.delete('/:id', authenticateToken, organizationController.deleteOrganization);

export { router as organizationRoutes };
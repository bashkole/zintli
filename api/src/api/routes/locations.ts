import { Router } from 'express';
import { locationController, legacySiteController } from '@/api/controllers/locationController';
import { validateRequest } from '@/api/middleware/validateRequest';
import { authenticateToken } from '@/api/middleware/auth';
import { 
  updateLocationSchema,
  assignUserToLocationSchema 
} from '@/api/middleware/validationSchemas';

const router = Router();

/**
 * @swagger
 * /api/v1/locations:
 *   get:
 *     summary: Get user's accessible locations
 *     tags: [Locations]
 *     responses:
 *       200:
 *         description: Locations retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/', authenticateToken, locationController.getUserLocations);

/**
 * @swagger
 * /api/v1/locations:
 *   post:
 *     summary: Create new location
 *     tags: [Locations]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               address:
 *                 type: string
 *               city:
 *                 type: string
 *               country:
 *                 type: string
 *               postalCode:
 *                 type: string
 *     responses:
 *       201:
 *         description: Location created successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 */
router.post('/', authenticateToken, locationController.createLocation);

/**
 * @swagger
 * /api/v1/locations/{id}:
 *   get:
 *     summary: Get location by ID
 *     tags: [Locations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Location retrieved successfully
 *       404:
 *         description: Location not found
 *       401:
 *         description: Unauthorized
 */
router.get('/:id', authenticateToken, locationController.getLocationById);

/**
 * @swagger
 * /api/v1/locations/{id}:
 *   put:
 *     summary: Update location
 *     tags: [Locations]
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
 *               address:
 *                 type: object
 *               settings:
 *                 type: object
 *     responses:
 *       200:
 *         description: Location updated successfully
 *       404:
 *         description: Location not found
 *       401:
 *         description: Unauthorized
 */
router.put('/:id', authenticateToken, validateRequest(updateLocationSchema), locationController.updateLocation);

/**
 * @swagger
 * /api/v1/locations/{id}/users:
 *   get:
 *     summary: Get location users
 *     tags: [Locations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Location users retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/:id/users', authenticateToken, locationController.getLocationUsers);

/**
 * @swagger
 * /api/v1/locations/{id}/users:
 *   post:
 *     summary: Assign user to location
 *     tags: [Locations]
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
 *               - userId
 *             properties:
 *               userId:
 *                 type: string
 *     responses:
 *       201:
 *         description: User assigned to location successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 */
router.post('/:id/users', authenticateToken, validateRequest(assignUserToLocationSchema), locationController.assignUserToLocation);

/**
 * @swagger
 * /api/v1/locations/{id}/users/{userId}:
 *   delete:
 *     summary: Remove user from location
 *     tags: [Locations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User removed from location successfully
 *       404:
 *         description: User assignment not found
 *       401:
 *         description: Unauthorized
 */
router.delete('/:id/users/:userId', authenticateToken, locationController.removeUserFromLocation);

/**
 * @swagger
 * /api/v1/locations/{id}/switch:
 *   post:
 *     summary: Switch to location context
 *     tags: [Locations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Location context switched successfully
 *       403:
 *         description: User not assigned to location
 *       401:
 *         description: Unauthorized
 */
router.post('/:id/switch', authenticateToken, locationController.switchToLocation);

const legacySiteRouter = Router();

legacySiteRouter.use(authenticateToken);
legacySiteRouter.get('/', legacySiteController.listSites);
legacySiteRouter.post('/', legacySiteController.createSite);
legacySiteRouter.get('/:id', legacySiteController.getSiteById);
legacySiteRouter.put('/:id', legacySiteController.updateSite);
legacySiteRouter.patch('/:id', legacySiteController.partialUpdateSite);
legacySiteRouter.delete('/:id', legacySiteController.deleteSite);

export { router as locationRoutes, legacySiteRouter as legacySiteRoutes };
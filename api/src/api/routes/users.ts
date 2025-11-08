import { Router } from 'express';
import { userController } from '@/api/controllers/userController';
import { validateRequest } from '@/api/middleware/validateRequest';
import { authenticateToken } from '@/api/middleware/auth';
import { 
  updateProfileSchema,
  assignToLocationSchema,
  unassignFromLocationSchema
} from '@/api/middleware/validationSchemas';

const router = Router();

/**
 * @swagger
 * /api/v1/users:
 *   get:
 *     summary: List organization users
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *       - in: query
 *         name: includeInactive
 *         schema:
 *           type: boolean
 *       - in: query
 *         name: organizationId
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Users retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/', authenticateToken, userController.listUsers);

/**
 * @swagger
 * /api/v1/users:
 *   post:
 *     summary: Create user in organization
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: User created successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 */
router.post('/', authenticateToken, userController.createUser);

// Legacy compatibility endpoint for mobile client expecting /api/user/create_user/
router.post('/create_user', authenticateToken, userController.createUser);
router.post('/create_user/', authenticateToken, userController.createUser);

/**
 * @swagger
 * /api/v1/users/profile:
 *   get:
 *     summary: Get user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/profile', authenticateToken, userController.getProfile);

/**
 * @swagger
 * /api/v1/users/profile:
 *   put:
 *     summary: Update user profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               phone:
 *                 type: string
 *               profileData:
 *                 type: object
 *               preferences:
 *                 type: object
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 */
router.put('/profile', authenticateToken, validateRequest(updateProfileSchema), userController.updateProfile);

/**
 * @swagger
 * /api/v1/users/sessions:
 *   get:
 *     summary: Get user active sessions
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Sessions retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/sessions', authenticateToken, userController.getSessions);

/**
 * @swagger
 * /api/v1/users/sessions/{sessionId}:
 *   delete:
 *     summary: Terminate specific session
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Session terminated successfully
 *       404:
 *         description: Session not found
 *       401:
 *         description: Unauthorized
 */
router.delete('/sessions/:sessionId', authenticateToken, userController.terminateSession);

/**
 * @swagger
 * /api/v1/users/sessions:
 *   delete:
 *     summary: Terminate all user sessions
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All sessions terminated successfully
 *       401:
 *         description: Unauthorized
 */
router.delete('/sessions', authenticateToken, userController.terminateAllSessions);

/**
 * @swagger
 * /api/v1/users/audit-logs:
 *   get:
 *     summary: Get user audit logs
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *     responses:
 *       200:
 *         description: Audit logs retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/audit-logs', authenticateToken, userController.getAuditLogs);

/**
 * @swagger
 * /api/v1/users/location-assignments:
 *   get:
 *     summary: Get user location assignments
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Location assignments retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/location-assignments', authenticateToken, userController.getLocationAssignments);

/**
 * @swagger
 * /api/v1/users/location-assignments:
 *   post:
 *     summary: Assign user to location
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - locationId
 *             properties:
 *               userId:
 *                 type: string
 *               locationId:
 *                 type: string
 *     responses:
 *       200:
 *         description: User assigned to location successfully
 *       400:
 *         description: Invalid input data
 *       404:
 *         description: User or location not found
 *       401:
 *         description: Unauthorized
 */
router.post('/location-assignments', authenticateToken, validateRequest(assignToLocationSchema), userController.assignToLocation);

/**
 * @swagger
 * /api/v1/users/location-assignments:
 *   delete:
 *     summary: Unassign user from location
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - locationId
 *             properties:
 *               userId:
 *                 type: string
 *               locationId:
 *                 type: string
 *     responses:
 *       200:
 *         description: User unassigned from location successfully
 *       400:
 *         description: Invalid input data
 *       404:
 *         description: Assignment not found
 *       401:
 *         description: Unauthorized
 */
router.delete('/location-assignments', authenticateToken, validateRequest(unassignFromLocationSchema), userController.unassignFromLocation);

export { router as userRoutes };

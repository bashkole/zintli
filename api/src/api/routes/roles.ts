import { Router } from 'express';
import { roleController } from '@/api/controllers/roleController';
import { validateRequest } from '@/api/middleware/validateRequest';
import { authenticateToken } from '@/api/middleware/auth';
import { requirePermission } from '@/services/rbacService';
import { 
  createRoleSchema,
  updateRoleSchema,
  assignRoleToUserSchema
} from '@/api/middleware/validationSchemas';

const router = Router();

/**
 * @swagger
 * /api/v1/roles:
 *   get:
 *     summary: Get all roles
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: organizationId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Roles retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/', authenticateToken, requirePermission('roles', 'read'), roleController.getRoles);

/**
 * @swagger
 * /api/v1/roles/{roleId}:
 *   get:
 *     summary: Get role by ID
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: roleId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Role retrieved successfully
 *       404:
 *         description: Role not found
 *       401:
 *         description: Unauthorized
 */
router.get('/:roleId', authenticateToken, requirePermission('roles', 'read'), roleController.getRole);

/**
 * @swagger
 * /api/v1/roles:
 *   post:
 *     summary: Create new role
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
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
 *               permissions:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       201:
 *         description: Role created successfully
 *       400:
 *         description: Invalid input data
 *       409:
 *         description: Role name already exists
 *       401:
 *         description: Unauthorized
 */
router.post('/', authenticateToken, requirePermission('roles', 'create'), validateRequest(createRoleSchema), roleController.createRole);

/**
 * @swagger
 * /api/v1/roles/{roleId}:
 *   put:
 *     summary: Update role
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: roleId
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
 *               permissions:
 *                 type: array
 *                 items:
 *                   type: object
 *     responses:
 *       200:
 *         description: Role updated successfully
 *       400:
 *         description: Invalid input data
 *       404:
 *         description: Role not found
 *       403:
 *         description: Cannot modify system roles
 *       401:
 *         description: Unauthorized
 */
router.put('/:roleId', authenticateToken, requirePermission('roles', 'update'), validateRequest(updateRoleSchema), roleController.updateRole);

/**
 * @swagger
 * /api/v1/roles/{roleId}:
 *   delete:
 *     summary: Delete role
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: roleId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Role deleted successfully
 *       404:
 *         description: Role not found
 *       403:
 *         description: Cannot delete system roles
 *       409:
 *         description: Cannot delete role assigned to users
 *       401:
 *         description: Unauthorized
 */
router.delete('/:roleId', authenticateToken, requirePermission('roles', 'delete'), roleController.deleteRole);

/**
 * @swagger
 * /api/v1/roles/assign:
 *   post:
 *     summary: Assign role to user
 *     tags: [Roles]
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
 *               - roleId
 *             properties:
 *               userId:
 *                 type: string
 *               roleId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Role assigned successfully
 *       400:
 *         description: Invalid input data
 *       404:
 *         description: User or role not found
 *       401:
 *         description: Unauthorized
 */
router.post('/assign', authenticateToken, requirePermission('users', 'update'), validateRequest(assignRoleToUserSchema), roleController.assignRoleToUser);

/**
 * @swagger
 * /api/v1/roles/permissions/{roleName}:
 *   get:
 *     summary: Get role permissions
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: roleName
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Role permissions retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/permissions/:roleName', authenticateToken, roleController.getRolePermissions);

export { router as roleRoutes };

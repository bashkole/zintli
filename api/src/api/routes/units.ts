import { Router } from 'express';
import { authenticateToken } from '@/api/middleware/auth';

const router = Router();

// Apply authentication middleware to all routes
router.use(authenticateToken);

/**
 * @swagger
 * /api/unit:
 *   get:
 *     summary: Get units
 *     tags: [Units]
 *     responses:
 *       200:
 *         description: Units retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/', (req, res) => {
  res.json({
    success: true,
    data: [
      { id: 1, name: 'kg', description: 'Kilogram' },
      { id: 2, name: 'g', description: 'Gram' },
      { id: 3, name: 'l', description: 'Liter' },
      { id: 4, name: 'ml', description: 'Milliliter' },
      { id: 5, name: 'pcs', description: 'Pieces' },
      { id: 6, name: 'cup', description: 'Cup' },
      { id: 7, name: 'tbsp', description: 'Tablespoon' },
      { id: 8, name: 'tsp', description: 'Teaspoon' }
    ],
    message: 'Units retrieved successfully'
  });
});

/**
 * @swagger
 * /api/unit:
 *   post:
 *     summary: Create unit
 *     tags: [Units]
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
 *     responses:
 *       201:
 *         description: Unit created successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 */
router.post('/', (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Unit creation - not yet implemented'
  });
});

/**
 * @swagger
 * /api/unit/{id}:
 *   get:
 *     summary: Get unit by ID
 *     tags: [Units]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Unit retrieved successfully
 *       404:
 *         description: Unit not found
 *       401:
 *         description: Unauthorized
 */
router.get('/:id', (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Unit detail - not yet implemented'
  });
});

/**
 * @swagger
 * /api/unit/{id}:
 *   put:
 *     summary: Update unit
 *     tags: [Units]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Unit updated successfully
 *       404:
 *         description: Unit not found
 *       401:
 *         description: Unauthorized
 */
router.put('/:id', (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Unit update - not yet implemented'
  });
});

/**
 * @swagger
 * /api/unit/{id}:
 *   delete:
 *     summary: Delete unit
 *     tags: [Units]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Unit deleted successfully
 *       404:
 *         description: Unit not found
 *       401:
 *         description: Unauthorized
 */
router.delete('/:id', (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Unit deletion - not yet implemented'
  });
});

export { router as unitRoutes };

import { Router } from 'express';
import { authenticateToken } from '@/api/middleware/auth';

const router = Router();
const recipeRouter = Router();
const entryRouter = Router();

// Apply authentication middleware to all routes
router.use(authenticateToken);
recipeRouter.use(authenticateToken);
entryRouter.use(authenticateToken);

/**
 * @swagger
 * /api/shopping-list:
 *   get:
 *     summary: Get shopping lists
 *     tags: [Shopping]
 *     responses:
 *       200:
 *         description: Shopping lists retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/', (req, res) => {
  res.json({
    success: true,
    data: [],
    message: 'Shopping lists - not yet implemented'
  });
});

/**
 * @swagger
 * /api/shopping-list:
 *   post:
 *     summary: Create shopping list
 *     tags: [Shopping]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               servings:
 *                 type: number
 *     responses:
 *       201:
 *         description: Shopping list created successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 */
router.post('/', (req, res) => {
  res.status(201).json({
    success: true,
    message: 'Shopping list created (stubbed)',
    data: {
      id: 'temporary-id',
      ...req.body,
    }
  });
});

/**
 * @swagger
 * /api/shopping-list/{id}:
 *   put:
 *     summary: Update shopping list
 *     tags: [Shopping]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Shopping list updated successfully
 *       404:
 *         description: Shopping list not found
 *       401:
 *         description: Unauthorized
 */
router.put('/:id', (req, res) => {
  res.json({
    success: true,
    message: 'Shopping list updated (stubbed)',
    data: {
      id: req.params.id,
      ...req.body,
    }
  });
});

/**
 * @swagger
 * /api/shopping-list/{id}:
 *   delete:
 *     summary: Delete shopping list
 *     tags: [Shopping]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Shopping list deleted successfully
 *       404:
 *         description: Shopping list not found
 *       401:
 *         description: Unauthorized
 */
router.delete('/:id', (req, res) => {
  res.json({
    success: true,
    message: 'Shopping list deleted (stubbed)',
    data: {
      id: req.params.id,
    }
  });
});

/**
 * @swagger
 * /api/shopping-list-recipe:
 *   get:
 *     summary: Get shopping list recipes
 *     tags: [Shopping]
 *     responses:
 *       200:
 *         description: Shopping list recipes retrieved successfully
 *       401:
 *         description: Unauthorized
 */
// Route for /api/shopping-list/recipe
router.get('/recipe', (req, res) => {
  res.json({
    success: true,
    data: [],
    message: 'Shopping list recipes - not yet implemented'
  });
});

// Routes for /api/shopping-list-recipe/ (mounted directly at /api/shopping-list-recipe)
recipeRouter.get('/', (req, res) => {
  res.json({
    success: true,
    data: [],
    message: 'Shopping list recipes - not yet implemented'
  });
});

/**
 * @swagger
 * /api/shopping-list-recipe:
 *   post:
 *     summary: Create shopping list recipe
 *     tags: [Shopping]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               recipeId:
 *                 type: string
 *               quantity:
 *                 type: number
 *     responses:
 *       201:
 *         description: Shopping list recipe created successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 */
router.post('/recipe', (req, res) => {
  res.status(201).json({
    success: true,
    message: 'Shopping list recipe created (stubbed)',
    data: {
      id: 'temporary-recipe-id',
      ...req.body,
    }
  });
});

recipeRouter.post('/', (req, res) => {
  res.status(201).json({
    success: true,
    message: 'Shopping list recipe created (stubbed)',
    data: {
      id: 'temporary-recipe-id',
      ...req.body,
    }
  });
});

/**
 * @swagger
 * /api/shopping-list-recipe/{id}:
 *   put:
 *     summary: Update shopping list recipe
 *     tags: [Shopping]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Shopping list recipe updated successfully
 *       404:
 *         description: Shopping list recipe not found
 *       401:
 *         description: Unauthorized
 */
router.put('/recipe/:id', (req, res) => {
  res.json({
    success: true,
    message: 'Shopping list recipe updated (stubbed)',
    data: {
      id: req.params.id,
      ...req.body,
    }
  });
});

recipeRouter.put('/:id', (req, res) => {
  res.json({
    success: true,
    message: 'Shopping list recipe updated (stubbed)',
    data: {
      id: req.params.id,
      ...req.body,
    }
  });
});

/**
 * @swagger
 * /api/shopping-list-recipe/{id}:
 *   delete:
 *     summary: Delete shopping list recipe
 *     tags: [Shopping]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Shopping list recipe deleted successfully
 *       404:
 *         description: Shopping list recipe not found
 *       401:
 *         description: Unauthorized
 */
router.delete('/recipe/:id', (req, res) => {
  res.json({
    success: true,
    message: 'Shopping list recipe deleted (stubbed)',
    data: {
      id: req.params.id,
    }
  });
});

recipeRouter.delete('/:id', (req, res) => {
  res.json({
    success: true,
    message: 'Shopping list recipe deleted (stubbed)',
    data: {
      id: req.params.id,
    }
  });
});

/**
 * @swagger
 * /api/shopping-list-entry:
 *   get:
 *     summary: Get shopping list entries
 *     tags: [Shopping]
 *     responses:
 *       200:
 *         description: Shopping list entries retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get('/entry', (req, res) => {
  res.json({
    success: true,
    data: [],
    message: 'Shopping list entries - not yet implemented'
  });
});

// Routes for /api/shopping-list-entry/ (mounted directly)
entryRouter.get('/', (req, res) => {
  res.json({
    success: true,
    data: [],
    message: 'Shopping list entries - not yet implemented'
  });
});

/**
 * @swagger
 * /api/shopping-list-entry:
 *   post:
 *     summary: Create shopping list entry
 *     tags: [Shopping]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               foodId:
 *                 type: string
 *               quantity:
 *                 type: number
 *               unitId:
 *                 type: string
 *     responses:
 *       201:
 *         description: Shopping list entry created successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 */
router.post('/entry', (req, res) => {
  res.status(201).json({
    success: true,
    message: 'Shopping list entry created (stubbed)',
    data: {
      id: 'temporary-entry-id',
      ...req.body,
    }
  });
});

entryRouter.post('/', (req, res) => {
  res.status(201).json({
    success: true,
    message: 'Shopping list entry created (stubbed)',
    data: {
      id: 'temporary-entry-id',
      ...req.body,
    }
  });
});

/**
 * @swagger
 * /api/shopping-list-entry/{id}:
 *   put:
 *     summary: Update shopping list entry
 *     tags: [Shopping]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Shopping list entry updated successfully
 *       404:
 *         description: Shopping list entry not found
 *       401:
 *         description: Unauthorized
 */
router.put('/entry/:id', (req, res) => {
  res.json({
    success: true,
    message: 'Shopping list entry updated (stubbed)',
    data: {
      id: req.params.id,
      ...req.body,
    }
  });
});

entryRouter.put('/:id', (req, res) => {
  res.json({
    success: true,
    message: 'Shopping list entry updated (stubbed)',
    data: {
      id: req.params.id,
      ...req.body,
    }
  });
});

/**
 * @swagger
 * /api/shopping-list-entry/{id}:
 *   delete:
 *     summary: Delete shopping list entry
 *     tags: [Shopping]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Shopping list entry deleted successfully
 *       404:
 *         description: Shopping list entry not found
 *       401:
 *         description: Unauthorized
 */
router.delete('/entry/:id', (req, res) => {
  res.json({
    success: true,
    message: 'Shopping list entry deleted (stubbed)',
    data: {
      id: req.params.id,
    }
  });
});

entryRouter.delete('/:id', (req, res) => {
  res.json({
    success: true,
    message: 'Shopping list entry deleted (stubbed)',
    data: {
      id: req.params.id,
    }
  });
});

export { router as shoppingRoutes, recipeRouter as shoppingListRecipeRoutes, entryRouter as shoppingListEntryRoutes };

import { Router } from 'express';
import { randomUUID } from 'crypto';
import { authenticateToken } from '@/api/middleware/auth';

const router = Router();

type UnitRecord = {
  id: string;
  name: string;
  pluralName?: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  isSystem?: boolean;
};

const SYSTEM_UNITS: UnitRecord[] = [
  { id: '1', name: 'kg', pluralName: 'kilograms', description: 'Kilogram', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), isSystem: true },
  { id: '2', name: 'g', pluralName: 'grams', description: 'Gram', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), isSystem: true },
  { id: '3', name: 'l', pluralName: 'liters', description: 'Liter', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), isSystem: true },
  { id: '4', name: 'ml', pluralName: 'milliliters', description: 'Milliliter', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), isSystem: true },
  { id: '5', name: 'pcs', pluralName: 'pieces', description: 'Pieces', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), isSystem: true },
  { id: '6', name: 'cup', pluralName: 'cups', description: 'Cup', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), isSystem: true },
  { id: '7', name: 'tbsp', pluralName: 'tablespoons', description: 'Tablespoon', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), isSystem: true },
  { id: '8', name: 'tsp', pluralName: 'teaspoons', description: 'Teaspoon', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), isSystem: true },
];

const unitStore: UnitRecord[] = [...SYSTEM_UNITS];

const serializeUnit = (unit: UnitRecord) => ({
  id: unit.id,
  name: unit.name,
  description: unit.description,
  plural_name: unit.pluralName ?? null,
  pluralName: unit.pluralName ?? null,
  created_at: unit.createdAt,
  updated_at: unit.updatedAt,
  is_system: Boolean(unit.isSystem),
});

const normalizeUnitPayload = (payload: Record<string, unknown>) => {
  const name = typeof payload?.name === 'string' ? payload.name.trim() : '';
  const plural =
    typeof payload?.plural_name === 'string'
      ? payload.plural_name.trim()
      : typeof payload?.pluralName === 'string'
        ? payload.pluralName.trim()
        : undefined;
  const description = typeof payload?.description === 'string' ? payload.description.trim() : undefined;

  return {
    name,
    pluralName: plural && plural.length > 0 ? plural : undefined,
    description: description && description.length > 0 ? description : undefined,
  };
};

const findUnitById = (id: string) => unitStore.find((unit) => unit.id === id);
const findUnitByName = (name: string) =>
  unitStore.find((unit) => unit.name.toLowerCase() === name.toLowerCase());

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
    data: unitStore.map(serializeUnit),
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
 *               plural_name:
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
  const { name, pluralName, description } = normalizeUnitPayload(req.body ?? {});

  if (!name) {
    res.status(400).json({
      success: false,
      message: 'Unit name is required',
    });
    return;
  }

  const existing = findUnitByName(name);

  if (existing) {
    res.json({
      success: true,
      data: serializeUnit(existing),
      message: 'Unit already exists',
    });
    return;
  }

  const now = new Date().toISOString();
  const newUnit: UnitRecord = {
    id: randomUUID(),
    name,
    pluralName,
    description,
    createdAt: now,
    updatedAt: now,
  };

  unitStore.push(newUnit);

  res.status(201).json({
    success: true,
    data: serializeUnit(newUnit),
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
  const unit = findUnitById(req.params.id);

  if (!unit) {
    res.status(404).json({
      success: false,
      message: 'Unit not found',
    });
    return;
  }

  res.json({
    success: true,
    data: serializeUnit(unit),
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
  const unit = findUnitById(req.params.id);

  if (!unit) {
    res.status(404).json({
      success: false,
      message: 'Unit not found',
    });
    return;
  }

  if (unit.isSystem) {
    res.status(400).json({
      success: false,
      message: 'System units cannot be modified',
    });
    return;
  }

  const { name, pluralName, description } = normalizeUnitPayload(req.body ?? {});

  if (name && name !== unit.name && findUnitByName(name)) {
    res.status(409).json({
      success: false,
      message: 'Another unit with this name already exists',
    });
    return;
  }

  const now = new Date().toISOString();
  unit.name = name || unit.name;
  unit.pluralName = pluralName ?? unit.pluralName;
  unit.description = description ?? unit.description;
  unit.updatedAt = now;

  res.json({
    success: true,
    data: serializeUnit(unit),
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
  const index = unitStore.findIndex((unit) => unit.id === req.params.id);

  if (index === -1) {
    res.status(404).json({
      success: false,
      message: 'Unit not found',
    });
    return;
  }

  if (unitStore[index].isSystem) {
    res.status(400).json({
      success: false,
      message: 'System units cannot be deleted',
    });
    return;
  }

  unitStore.splice(index, 1);

  res.json({
    success: true,
    message: 'Unit deleted successfully',
  });
});

export { router as unitRoutes };

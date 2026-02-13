import { Router, Request, Response, NextFunction } from 'express';
import { authenticateToken, AuthenticatedRequest } from '@/api/middleware/auth';
import { prisma } from '@/config/database';
import { CustomError } from '@/api/middleware/errorHandler';
import { createProductSchema, updateProductSchema } from '@/api/middleware/validationSchemas';
import { config } from '@/config/config';
import { logger } from '@/utils/logger';

const router = Router();

const LEGACY_UNITS = [
  { id: '1', name: 'kg' },
  { id: '2', name: 'g' },
  { id: '3', name: 'l' },
  { id: '4', name: 'ml' },
  { id: '5', name: 'pcs' },
  { id: '6', name: 'cup' },
  { id: '7', name: 'tbsp' },
  { id: '8', name: 'tsp' },
];

const CATALOG_ORGANIZATION_ID = config.catalog.organizationId;
const CATALOG_ORGANIZATION_NAME = config.catalog.organizationName;

const resolveUnitName = (input: unknown): string | undefined => {
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (trimmed.length === 0) {
      return undefined;
    }
    return trimmed;
  }

  if (typeof input === 'number') {
    const unit = LEGACY_UNITS.find((item) => item.id === String(input));
    return unit?.name;
  }

  if (input && typeof input === 'object') {
    const candidate = (input as Record<string, unknown>);
    return (
      resolveUnitName(candidate.name) ??
      resolveUnitName(candidate.unit_name) ??
      resolveUnitName(candidate.unitName) ??
      resolveUnitName(candidate.id)
    );
  }

  return undefined;
};

const normalizeCreateProductPayload = (payload: any) => {
  const name = typeof payload?.name === 'string' ? payload.name.trim() : '';
  const descriptionSource =
    typeof payload?.description === 'string'
      ? payload.description
      : typeof payload?.notes === 'string'
        ? payload.notes
        : undefined;
  const description = descriptionSource?.trim?.() ?? undefined;

  const category =
    typeof payload?.category === 'string' && payload.category.trim().length > 0
      ? payload.category.trim()
      : 'Uncategorized';

  const skuCandidates = [
    payload?.sku,
    payload?.barcode,
    payload?.upc,
  ];
  const sku =
    skuCandidates
      .map((candidate) => (typeof candidate === 'string' ? candidate.trim() : ''))
      .find((candidate) => candidate.length > 0) || undefined;

  const unit =
    resolveUnitName(payload?.unit) ??
    resolveUnitName(payload?.preferred_unit) ??
    resolveUnitName(payload?.preferredUnit) ??
    resolveUnitName(payload?.pack_unit) ??
    'unit';

  return {
    name,
    description,
    category,
    sku,
    unit,
  };
};

router.use(authenticateToken);

const buildLegacyBaseUrls = (): string[] => {
  const candidates = [
    config.legacyApi.baseUrl,
    ...(config.legacyApi.fallbackBaseUrls ?? []),
  ];

  return candidates
    .map((candidate) => candidate?.trim())
    .filter((candidate): candidate is string => Boolean(candidate))
    .map((candidate) => candidate.replace(/\/+$/, ''))
    .filter((candidate, index, array) => array.indexOf(candidate) === index)
    .map((candidate) => `${candidate}/`)
    .filter((candidate) => {
      try {
        new URL(candidate);
        return true;
      } catch {
        logger.warn('Ignoring invalid legacy API base URL', { candidate });
        return false;
      }
    });
};

const LEGACY_FOOD_BASE_URLS = buildLegacyBaseUrls();

const getLegacyProxyTargetsForRequest = (req: Request): string[] => {
  const incomingHost = (req.get('host') ?? '').toLowerCase();

  return LEGACY_FOOD_BASE_URLS.filter((baseUrl) => {
    if (!incomingHost) {
      return true;
    }

    try {
      return new URL(baseUrl).host.toLowerCase() !== incomingHost;
    } catch {
      logger.warn('Failed to parse legacy API base URL', { baseUrl });
      return false;
    }
  });
};

const hasLegacyProxyTargets = (req: Request): boolean => getLegacyProxyTargetsForRequest(req).length > 0;

const LEGACY_REQUEST_TIMEOUT_MS = Math.max(
  Number.isFinite(config.legacyApi.timeoutMs) && !Number.isNaN(config.legacyApi.timeoutMs)
    ? config.legacyApi.timeoutMs
    : 10000,
  1000
);

const createTimeoutSignal = (): AbortSignal | undefined => {
  const abortSignal = AbortSignal as typeof AbortSignal & { timeout?: (ms: number) => AbortSignal };
  if (typeof abortSignal?.timeout === 'function') {
    try {
      return abortSignal.timeout(LEGACY_REQUEST_TIMEOUT_MS);
    } catch (error) {
      logger.warn('Unable to create legacy proxy timeout signal', {
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return undefined;
};

const isLegacyFoodId = (id: string): boolean => /^\d+$/.test(id);

const extractLegacyData = (payload: unknown): unknown => {
  if (!payload || typeof payload !== 'object') {
    return payload;
  }

  if (Array.isArray(payload)) {
    return payload;
  }

  const typed = payload as Record<string, unknown>;
  if (typed.data !== undefined) {
    return typed.data;
  }

  if (typed.results !== undefined) {
    return typed.results;
  }

  return payload;
};

const attemptLegacyRequest = async (
  baseUrl: string,
  req: Request,
  method: string,
  pathFragment: string,
  serializedBody: string | undefined,
  queryEntries: Array<[string, unknown]>
): Promise<unknown> => {
  const url = new URL(pathFragment, baseUrl);

  queryEntries.forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((item) => url.searchParams.append(key, String(item)));
    } else if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  });

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const authHeader = req.headers['authorization'];
  if (typeof authHeader === 'string' && authHeader.trim().length > 0) {
    headers['Authorization'] = authHeader;
  }

  const requestInit: RequestInit = {
    method,
    headers,
  };

  if (serializedBody !== undefined) {
    requestInit.body = serializedBody;
  }

  const signal = createTimeoutSignal();
  if (signal) {
    requestInit.signal = signal;
  }

  let response: Awaited<ReturnType<typeof fetch>>;
  try {
    response = await fetch(url.toString(), requestInit);
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new CustomError('Legacy ingredient service request timed out', 504);
    }
    throw new CustomError(
      `Legacy ingredient service request failed: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`,
      502
    );
  }

  const contentType = response.headers.get('content-type') ?? '';
  let parsed: unknown;

  if (contentType.includes('application/json')) {
    parsed = await response.json().catch(() => undefined);
  } else {
    const text = await response.text().catch(() => '');
    try {
      parsed = text ? JSON.parse(text) : text;
    } catch {
      parsed = text;
    }
  }

  const successFlag =
    typeof parsed === 'object' && parsed !== null && 'success' in (parsed as Record<string, unknown>)
      ? Boolean((parsed as Record<string, unknown>).success)
      : response.ok;

  if (!response.ok || !successFlag) {
    const message =
      (typeof parsed === 'object' && parsed !== null
        ? ((parsed as Record<string, unknown>).error as { message?: string } | undefined)?.message ??
          String((parsed as Record<string, unknown>).message ?? '')
        : '') || response.statusText;
    throw new CustomError(message || 'Legacy ingredient service error', response.status);
  }

  return parsed;
};

const forwardLegacyFoodRequest = async (
  req: Request,
  method: string,
  path: string,
  body?: unknown
): Promise<unknown> => {
  const targets = getLegacyProxyTargetsForRequest(req);

  if (targets.length === 0) {
    throw new CustomError('Legacy ingredient proxy is not configured for this request', 502);
  }

  const pathFragment = path.replace(/^\/+/, '');
  const queryEntries = Object.entries(req.query ?? {}) as Array<[string, unknown]>;
  const serializedBody = body !== undefined ? JSON.stringify(body) : undefined;
  const errors: CustomError[] = [];

  for (const baseUrl of targets) {
    try {
      return await attemptLegacyRequest(baseUrl, req, method, pathFragment, serializedBody, queryEntries);
    } catch (error) {
      if (error instanceof CustomError) {
        if (error.statusCode >= 400 && error.statusCode < 500) {
          throw error;
        }

        errors.push(error);
        logger.warn('Legacy ingredient proxy attempt failed', {
          target: baseUrl,
          method,
          path,
          statusCode: error.statusCode,
          message: error.message,
        });
      } else {
        logger.warn('Legacy ingredient proxy attempt failed with unexpected error', {
          target: baseUrl,
          method,
          path,
        });
      }
    }
  }

  const lastError = errors.at(-1);
  throw lastError ?? new CustomError('Legacy ingredient service is unavailable', 502);
};

const shouldProxyPayloadToLegacy = (payload: unknown): boolean => {
  if (!payload || typeof payload !== 'object') {
    return false;
  }

  const legacyKeys = [
    'preferred_unit',
    'pack_size',
    'pack_unit',
    'unit_equivalency',
    'nutritional_info',
    'tax_type',
    'package_variants',
    'supplier',
    'preferred_supplier',
  ];

  return legacyKeys.some((key) => (payload as Record<string, unknown>)[key] !== undefined);
};

const resolveOrganizationId = (req: AuthenticatedRequest): string | null => {
  const user = req.user;
  if (!user) {
    return null;
  }

  const explicitOrg =
    (typeof req.query.organizationId === 'string' && req.query.organizationId.trim()) ||
    (typeof req.body?.organizationId === 'string' && req.body.organizationId.trim()) ||
    null;

  if (user.role === 'super_admin') {
    return explicitOrg || user.organizationId || null;
  }

  if (explicitOrg && explicitOrg !== user.organizationId) {
    throw new CustomError('Cannot access another organization\'s ingredients', 403);
  }

  return user.organizationId || null;
};

const requireOrganizationId = (req: AuthenticatedRequest): string => {
  const organizationId = resolveOrganizationId(req);
  if (!organizationId) {
    throw new CustomError('User is not assigned to an organization', 400);
  }
  return organizationId;
};

const ensureCatalogOrganizationExists = async (creatorUserId?: string) => {
  const existing = await prisma.organization.findUnique({
    where: { id: CATALOG_ORGANIZATION_ID },
  });

  if (existing) {
    return existing;
  }

  const ownerUser =
    (creatorUserId
      ? { id: creatorUserId }
      : await prisma.user.findFirst({
          where: { email: config.appOwner.email },
          select: { id: true },
        })) ||
    (await prisma.user.findFirst({
      select: { id: true },
      orderBy: { createdAt: 'asc' },
    }));

  if (!ownerUser?.id) {
    throw new CustomError('Catalog organization is not configured', 500);
  }

  try {
    return await prisma.organization.create({
      data: {
        id: CATALOG_ORGANIZATION_ID,
        name: CATALOG_ORGANIZATION_NAME,
        createdBy: ownerUser.id,
        isActive: true,
      },
    });
  } catch (error) {
    const fallback = await prisma.organization.findUnique({
      where: { id: CATALOG_ORGANIZATION_ID },
    });
    if (fallback) {
      return fallback;
    }
    throw error;
  }
};

const getAccessibleOrganizationIds = (req: AuthenticatedRequest): string[] => {
  const ids = new Set<string>([CATALOG_ORGANIZATION_ID]);
  const resolved = resolveOrganizationId(req);
  if (resolved) {
    ids.add(resolved);
  }
  return Array.from(ids);
};

const buildOrganizationWhereClause = (organizationIds: string[]): any => {
  const unique = Array.from(new Set(organizationIds.filter(Boolean)));
  if (unique.length === 0) {
    return { some: { organizationId: CATALOG_ORGANIZATION_ID } };
  }
  if (unique.length === 1) {
    return { some: { organizationId: unique[0] } };
  }
  return { some: { organizationId: { in: unique } } };
};

const getOrganizationIdForCreation = async (req: AuthenticatedRequest): Promise<string> => {
  const resolved = resolveOrganizationId(req);
  if (resolved) {
    return resolved;
  }

  await ensureCatalogOrganizationExists(req.user?.userId);
  return CATALOG_ORGANIZATION_ID;
};

const handleError = (fn: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<unknown>) => {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req as AuthenticatedRequest, res, next).catch(next);
  };
};

/**
 * @swagger
 * /api/food:
 *   get:
 *     summary: Get food/ingredients
 *     tags: [Food]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: category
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
 *         description: Food items retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get(
  '/',
  handleError(async (req, res) => {
    const accessibleOrganizationIds = getAccessibleOrganizationIds(req);
    const {
      search,
      category,
      includeInactive,
      page = '1',
      limit = '25',
    } = req.query as Record<string, string | undefined>;

    const parsedPage = Math.max(parseInt(page ?? '1', 10) || 1, 1);
    const parsedLimit = Math.min(Math.max(parseInt(limit ?? '25', 10) || 25, 1), 100);
    const skip = (parsedPage - 1) * parsedLimit;

    // Build where clause using organizationVariants relation
    const where: any = {
      organizationVariants: buildOrganizationWhereClause(accessibleOrganizationIds),
      ...(includeInactive === 'true' ? {} : { isActive: true }),
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (category) {
      where.category = category;
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: parsedLimit,
      }),
      prisma.product.count({ where }),
    ]);

    res.json({
      success: true,
      data: products,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        total,
        pages: Math.ceil(total / parsedLimit),
      },
    });
  })
);

/**
 * @swagger
 * /api/food:
 *   post:
 *     summary: Create food/ingredient
 *     tags: [Food]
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
 *               category:
 *                 type: string
 *               sku:
 *                 type: string
 *               unit:
 *                 type: string
 *               organizationId:
 *                 type: string
 *     responses:
 *       201:
 *         description: Food item created successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized
 *       409:
 *         description: Duplicate ingredient
 */
router.post(
  '/',
  handleError(async (req, res) => {
    const wantsLegacyProxy = shouldProxyPayloadToLegacy(req.body);
    const legacyTargetsAvailable = hasLegacyProxyTargets(req);

    if (wantsLegacyProxy && legacyTargetsAvailable) {
      try {
        const legacyPayload = await forwardLegacyFoodRequest(req, 'POST', '/api/food/', req.body);
        res.status(201).json({
          success: true,
          data: extractLegacyData(legacyPayload),
        });
        return;
      } catch (error) {
        if (error instanceof CustomError && error.statusCode >= 400 && error.statusCode < 500) {
          throw error;
        }

        logger.warn('Legacy ingredient proxy failed, falling back to Prisma handler', {
          path: req.originalUrl,
          message: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    } else if (wantsLegacyProxy && !legacyTargetsAvailable) {
      logger.warn('Legacy payload detected but no legacy proxy targets available; falling back to Prisma', {
        path: req.originalUrl,
      });
    }

    const normalizedPayload = normalizeCreateProductPayload(req.body);
    const { error, value } = createProductSchema.validate(normalizedPayload, {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) {
      const message = error.details.map((detail) => detail.message).join(', ');
      throw new CustomError(message, 400);
    }

    const organizationId = await getOrganizationIdForCreation(req);

    const existing = await prisma.product.findFirst({
      where: {
        organizationId,
        name: value.name,
      },
    });

    if (existing) {
      throw new CustomError('Ingredient with this name already exists', 409);
    }

    if (value.sku) {
      const duplicateSku = await prisma.product.findFirst({
        where: {
          organizationId,
          sku: value.sku,
        },
      });

      if (duplicateSku) {
        throw new CustomError('SKU already in use', 409);
      }
    }

    const product = await prisma.product.create({
      data: {
        ...value,
        organizationId,
      },
    });

    res.status(201).json({
      success: true,
      data: product,
    });
  })
);

/**
 * @swagger
 * /api/food/search:
 *   get:
 *     summary: Search food items
 *     tags: [Food]
 *     parameters:
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *         description: Search query
 *       - in: query
 *         name: organizationId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Search results retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get(
  '/search',
  handleError(async (req, res) => {
    const accessibleOrganizationIds = getAccessibleOrganizationIds(req);
    const query = (req.query['q'] as string | undefined)?.trim() ?? '';

    if (!query) {
      res.json({
        success: true,
        data: [],
      });
      return;
    }

    const results = await prisma.product.findMany({
      where: {
        organizationVariants: buildOrganizationWhereClause(accessibleOrganizationIds),
        isActive: true,
        name: {
          contains: query,
          mode: 'insensitive',
        },
      },
      orderBy: {
        name: 'asc',
      },
      take: 25,
    });

    res.json({
      success: true,
      data: results,
    });
  })
);

/**
 * @swagger
 * /api/food/{id}:
 *   get:
 *     summary: Get food by ID
 *     tags: [Food]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: organizationId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Food item retrieved successfully
 *       404:
 *         description: Food not found
 *       401:
 *         description: Unauthorized
 */
router.get(
  '/:id',
  handleError(async (req, res) => {
    const id = req.params['id']!;
    const legacyTargetsAvailable = hasLegacyProxyTargets(req);

    if (legacyTargetsAvailable && isLegacyFoodId(id)) {
      try {
        const legacyPayload = await forwardLegacyFoodRequest(req, 'GET', `/api/food/${id}/`);
        res.json({
          success: true,
          data: extractLegacyData(legacyPayload),
        });
        return;
      } catch (error) {
        if (!(error instanceof CustomError && error.statusCode === 404)) {
          throw error;
        }
      }
    }

    const accessibleOrganizationIds = getAccessibleOrganizationIds(req);

    const product = await prisma.product.findFirst({
      where: {
        id,
        organizationVariants: buildOrganizationWhereClause(accessibleOrganizationIds),
      },
    });

    if (!product) {
      throw new CustomError('Ingredient not found', 404);
    }

    res.json({
      success: true,
      data: product,
    });
  })
);

/**
 * @swagger
 * /api/food/{id}:
 *   put:
 *     summary: Update food item
 *     tags: [Food]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: organizationId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Food item updated successfully
 *       404:
 *         description: Food not found
 *       401:
 *         description: Unauthorized
 */
router.put(
  '/:id',
  handleError(async (req, res) => {
    const id = req.params['id']!;
    const legacyTargetsAvailable = hasLegacyProxyTargets(req);

    if (legacyTargetsAvailable && isLegacyFoodId(id)) {
      const legacyPayload = await forwardLegacyFoodRequest(req, 'PUT', `/api/food/${id}/`, req.body);
      res.json({
        success: true,
        data: extractLegacyData(legacyPayload),
      });
      return;
    }

    if (!legacyTargetsAvailable && isLegacyFoodId(id)) {
      logger.warn('Legacy ingredient update requested without available legacy proxy targets; using Prisma fallback', {
        path: req.originalUrl,
      });
    }

    const { error, value } = updateProductSchema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) {
      const message = error.details.map((detail) => detail.message).join(', ');
      throw new CustomError(message, 400);
    }

    const organizationId = requireOrganizationId(req);

    const existing = await prisma.product.findFirst({
      where: { id, organizationVariants: { some: { organizationId } } },
    });

    if (!existing) {
      throw new CustomError('Ingredient not found', 404);
    }

    if (value.name && value.name !== existing.name) {
      const duplicateName = await prisma.product.findFirst({
        where: {
          organizationVariants: { some: { organizationId } },
          name: value.name,
          id: { not: id },
        },
      });

      if (duplicateName) {
        throw new CustomError('Ingredient with this name already exists', 409);
      }
    }

    if (value.sku && value.sku !== existing.sku) {
      const duplicateSku = await prisma.product.findFirst({
        where: {
          organizationVariants: { some: { organizationId } },
          sku: value.sku,
          id: { not: id },
        },
      });

      if (duplicateSku) {
        throw new CustomError('SKU already in use', 409);
      }
    }

    const updated = await prisma.product.update({
      where: { id },
      data: value,
    });

    res.json({
      success: true,
      data: updated,
    });
  })
);

router.patch(
  '/:id',
  handleError(async (req, res) => {
    const id = req.params['id']!;
    const legacyTargetsAvailable = hasLegacyProxyTargets(req);

    if (legacyTargetsAvailable && isLegacyFoodId(id)) {
      const legacyPayload = await forwardLegacyFoodRequest(req, 'PATCH', `/api/food/${id}/`, req.body);
      res.json({
        success: true,
        data: extractLegacyData(legacyPayload),
      });
      return;
    }

    if (!legacyTargetsAvailable && isLegacyFoodId(id)) {
      logger.warn('Legacy ingredient patch requested without available legacy proxy targets; using Prisma fallback', {
        path: req.originalUrl,
      });
    }

    const { error, value } = updateProductSchema.validate(req.body, { abortEarly: false, stripUnknown: true });
    if (error) {
      const message = error.details.map((detail) => detail.message).join(', ');
      throw new CustomError(message, 400);
    }

    const organizationId = requireOrganizationId(req);

    const existing = await prisma.product.findFirst({
      where: { id, organizationVariants: { some: { organizationId } } },
    });

    if (!existing) {
      throw new CustomError('Ingredient not found', 404);
    }

    const updated = await prisma.product.update({
      where: { id },
      data: value,
    });

    res.json({
      success: true,
      data: updated,
    });
  })
);

/**
 * @swagger
 * /api/food/{id}:
 *   delete:
 *     summary: Delete food item
 *     tags: [Food]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: organizationId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Food item deleted successfully
 *       404:
 *         description: Food not found
 *       401:
 *         description: Unauthorized
 */
router.delete(
  '/:id',
  handleError(async (req, res) => {
    const organizationId = requireOrganizationId(req);
    const id = req.params['id']!;

    const existing = await prisma.product.findFirst({
      where: {
        id,
        organizationVariants: { some: { organizationId } },
      },
    });

    if (!existing) {
      throw new CustomError('Ingredient not found', 404);
    }

    await prisma.product.update({
      where: { id },
      data: { isActive: false },
    });

    res.json({
      success: true,
      message: 'Ingredient deactivated successfully',
    });
  })
);

export { router as foodRoutes };

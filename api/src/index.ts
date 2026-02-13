import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';

import { errorHandler } from '@/api/middleware/errorHandler';
import { notFoundHandler } from '@/api/middleware/notFoundHandler';
import { authenticateToken } from '@/api/middleware/auth';
import { prisma } from '@/config/database';
import { authRoutes } from '@/api/routes/auth';
import { userRoutes } from '@/api/routes/users';
import { roleRoutes } from '@/api/routes/roles';
import { organizationRoutes } from '@/api/routes/organizations';
import { locationRoutes, legacySiteRoutes } from '@/api/routes/locations';
import { recipeRoutes } from '@/api/routes/recipes';
import supplierRoutes from '@/api/routes/suppliers';
import { costingRoutes } from '@/api/routes/costing';
import { pricingRoutes } from '@/api/routes/pricing';
import { uploadRoutes } from '@/api/routes/uploads';
import { profitabilityRoutes } from '@/api/routes/profitability';
import { reconciliationRoutes } from '@/api/routes/reconciliation';
import { reportsRoutes } from '@/api/routes/reports';
import { foodRoutes } from '@/api/routes/food';
import { unitRoutes } from '@/api/routes/units';
import { shoppingRoutes, shoppingListRecipeRoutes, shoppingListEntryRoutes } from '@/api/routes/shopping';
import { config } from '@/config/config';
import { logger } from '@/utils/logger';
import { connectDatabase } from '@/config/database';
import { connectRedis } from '@/config/redis';

const app = express();

// Trust proxy - required when behind reverse proxy (nginx/apache)
// This allows Express to correctly identify client IPs and handle X-Forwarded-* headers
// Only trust the first proxy (more secure than trusting all)
app.set('trust proxy', 1);

// Security middleware
app.use(helmet());
app.use(cors({
  origin: config.cors.origins,
  credentials: true
}));

// Rate limiting
// Note: With trust proxy enabled, we need to be careful about IP-based rate limiting
// The limiter will use the X-Forwarded-For header when trust proxy is set
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  // Use standardHeaders and legacyHeaders for better compatibility
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Logging and compression
app.use(morgan('combined', { stream: { write: (message) => logger.info(message.trim()) } }));
app.use(compression());

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Handle trailing slashes - redirect to non-trailing slash version
// Use 308 (Permanent Redirect) so the request method and body are preserved (301 would turn POST into GET)
app.use((req, res, next) => {
  if (req.path.length > 1 && req.path.endsWith('/')) {
    const query = req.url.slice(req.path.length);
    return res.redirect(308, req.path.slice(0, -1) + query);
  }
  next();
});

// Swagger documentation
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Zintli Platform API',
      version: '1.0.0',
      description: 'Mobile-first food service platform API',
    },
    servers: [
      {
        url: `http://localhost:${config.port}`,
        description: 'Development server',
      },
    ],
  },
  apis: ['./src/api/routes/*.ts'],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Health check
app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: config.nodeEnv
  });
});

// API routes
app.use('/api/auth', authRoutes);
// Legacy compatibility mounts for mobile client expecting Django-style paths
app.use('/api/user', userRoutes); // Legacy Django-style singular endpoint
app.use('/api/users', userRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/organizations', organizationRoutes);
app.use('/api/organization', organizationRoutes);
app.use('/api/space', organizationRoutes); // Django-style alias for organizations
app.use('/api/locations', locationRoutes);
app.use('/api/site', legacySiteRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/recipe', recipeRoutes);
app.use('/api/suppliers', supplierRoutes);
// TEMPORARY: Re-enabled supplier routes until Django backend is running
// TODO: Once Django backend is running on port 18080, remove these and use /api/supermarket/
app.use('/api/supplier', supplierRoutes);
app.use('/api/supermarket', supplierRoutes); // Alias for Django compatibility
app.use('/api/supplier-account', (req, res, next) => {
  const suffix = req.url === '/' ? '' : req.url;
  req.url = `/account${suffix}`;
  supplierRoutes(req, res, next);
});
app.use('/api/costing', costingRoutes);
app.use('/api/pricing', pricingRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/profitability', profitabilityRoutes);
app.use('/api/reconciliation', reconciliationRoutes);
app.use('/api/reports', reportsRoutes);
// Legacy compatibility routes - These routes are actively used by the mobile app
// /api/food - Proxy to legacy Django backend for ingredient management (food items)
// /api/unit - In-memory unit management (temporary until unit repository is implemented)
// Status: ACTIVE - Required for mobile app compatibility
// Note: These routes will remain until full migration to Express API is complete
app.use('/api/food', foodRoutes);
app.use('/api/unit', unitRoutes);
app.use('/api/shopping-list', shoppingRoutes);
// Alias for Django compatibility - frontend expects /api/shopping-list-recipe/
app.use('/api/shopping-list-recipe', shoppingListRecipeRoutes);
app.use('/api/shopping-list-entry', shoppingListEntryRoutes);

// API v1 routes - Required by mobile app
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/roles', roleRoutes);
app.use('/api/v1/organizations', organizationRoutes);
app.use('/api/v1/locations', locationRoutes);
app.use('/api/v1/recipes', recipeRoutes);
app.use('/api/v1/suppliers', supplierRoutes);
// Orders are nested under suppliers in current API - map both paths
app.use('/api/v1/orders', (req, res, next) => {
  // Redirect orders requests to suppliers/orders
  req.url = '/orders' + req.url;
  supplierRoutes(req, res, next);
});
app.use('/api/v1/ingredients', foodRoutes);
app.use('/api/v1/shopping-lists', shoppingRoutes);
app.use('/api/v1/costing', costingRoutes);
app.use('/api/v1/pricing', pricingRoutes);
app.use('/api/v1/uploads', uploadRoutes);
app.use('/api/v1/profitability', profitabilityRoutes);
app.use('/api/v1/reconciliation', reconciliationRoutes);
app.use('/api/v1/reports', reportsRoutes);
app.use('/api/v1/units', unitRoutes);

// Dashboard counts endpoint
app.get('/api/v1/dashboard/counts', authenticateToken, async (req, res) => {
  try {
    const authUser = (req as any).user;
    const organizationId = authUser.organizationId;
    
    // Get counts from database
    const [suppliers, locations, recipes, users, orders] = await Promise.all([
      prisma.supplier.count({ where: organizationId ? { organizationId } : {} }),
      prisma.location.count({ where: organizationId ? { organizationId } : {} }),
      prisma.recipe.count({ where: organizationId ? { organizationId } : {} }),
      prisma.user.count({ where: organizationId ? { organizationId } : {} }),
      prisma.order.count({ where: organizationId ? { organizationId } : {} }),
    ]);
    
    res.json({
      success: true,
      data: {
        suppliers,
        locations,
        recipes,
        users,
        orders,
      }
    });
  } catch (error) {
    logger.error('Dashboard counts error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dashboard counts'
    });
  }
});

// Settings endpoints - proxy to organizations/users
app.get('/api/v1/settings/organization', authenticateToken, async (req, res) => {
  try {
    const authUser = (req as any).user;
    if (!authUser.organizationId) {
      return res.status(404).json({
        success: false,
        error: 'No organization found'
      });
    }
    
    const organization = await prisma.organization.findUnique({
      where: { id: authUser.organizationId }
    });
    
    res.json({
      success: true,
      data: organization
    });
  } catch (error) {
    logger.error('Settings organization error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch organization settings'
    });
  }
});

app.put('/api/v1/settings/organization', authenticateToken, async (req, res) => {
  try {
    const authUser = (req as any).user;
    if (!authUser.organizationId) {
      return res.status(404).json({
        success: false,
        error: 'No organization found'
      });
    }
    
    const { name, description, settings } = req.body;
    const organization = await prisma.organization.update({
      where: { id: authUser.organizationId },
      data: { name, description, settings }
    });
    
    res.json({
      success: true,
      data: organization
    });
  } catch (error) {
    logger.error('Settings organization update error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update organization settings'
    });
  }
});

app.get('/api/v1/settings/profile', authenticateToken, async (req, res) => {
  try {
    const authUser = (req as any).user;
    const user = await prisma.user.findUnique({
      where: { id: authUser.userId },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        organization: true,
      }
    });
    
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    logger.error('Settings profile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch profile settings'
    });
  }
});

app.put('/api/v1/settings/profile', authenticateToken, async (req, res) => {
  try {
    const authUser = (req as any).user;
    const { firstName, lastName, phone } = req.body;
    
    const user = await prisma.user.update({
      where: { id: authUser.userId },
      data: { firstName, lastName, phone }
    });
    
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    logger.error('Settings profile update error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update profile settings'
    });
  }
});

// Tax rates endpoint
app.get('/api/v1/tax-rates', authenticateToken, async (req, res) => {
  try {
    // Return default tax rates - can be customized based on organization settings
    res.json({
      success: true,
      data: [
        { id: 'standard', name: 'Standard Rate', rate: 0.20 },
        { id: 'reduced', name: 'Reduced Rate', rate: 0.05 },
        { id: 'zero', name: 'Zero Rate', rate: 0.00 },
      ]
    });
  } catch (error) {
    logger.error('Tax rates error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch tax rates'
    });
  }
});

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Start server
async function startServer() {
  try {
    // Connect to database
    await connectDatabase();
    logger.info('Database connected successfully');

    // Connect to Redis
    await connectRedis();
    logger.info('Redis connected successfully');

    // Start HTTP server
    app.listen(config.port, () => {
      logger.info(`Server running on port ${config.port} in ${config.nodeEnv} mode`);
      logger.info(`API documentation available at http://localhost:${config.port}/api-docs`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

startServer();

export default app;

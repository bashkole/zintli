import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';

import { errorHandler } from '@/api/middleware/errorHandler';
import { notFoundHandler } from '@/api/middleware/notFoundHandler';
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

// Security middleware
app.use(helmet());
app.use(cors({
  origin: config.cors.origins,
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// Logging and compression
app.use(morgan('combined', { stream: { write: (message) => logger.info(message.trim()) } }));
app.use(compression());

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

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
app.use('/api/v1/auth', authRoutes);
// Legacy compatibility mounts for mobile client expecting Django-style paths
app.use('/api/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/users', userRoutes);
app.use('/api/user', userRoutes); // Legacy Django-style singular endpoint
app.use('/api/v1/roles', roleRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/v1/organizations', organizationRoutes);
app.use('/api/organizations', organizationRoutes);
app.use('/api/organization', organizationRoutes);
app.use('/api/v1/locations', locationRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/site', legacySiteRoutes);
app.use('/api/v1/recipes', recipeRoutes);
app.use('/api/recipe', recipeRoutes);
app.use('/api/v1/suppliers', supplierRoutes);
app.use('/ai/v1/suppliers', supplierRoutes);
// TEMPORARY: Re-enabled supplier routes until Django backend is running
// TODO: Once Django backend is running on port 18080, remove these and use /api/supermarket/
app.use('/api/supplier', supplierRoutes);
app.use('/api/supermarket', supplierRoutes); // Alias for Django compatibility
app.use('/api/supplier-account', supplierRoutes);
app.use('/api/v1/costing', costingRoutes);
app.use('/api/v1/pricing', pricingRoutes);
app.use('/api/v1/uploads', uploadRoutes);
app.use('/api/v1/profitability', profitabilityRoutes);
app.use('/api/v1/reconciliation', reconciliationRoutes);
app.use('/api/v1/reports', reportsRoutes);
// TEMPORARY: Re-enabled Django-style routes until Django backend is running on port 18080
// TODO: Once Django backend is running, remove these routes and let Django handle them
// These routes are temporary proxies/stubs until Django backend is properly set up
app.use('/api/food', foodRoutes);
app.use('/api/unit', unitRoutes);
app.use('/api/shopping-list', shoppingRoutes);
// Alias for Django compatibility - frontend expects /api/shopping-list-recipe/
app.use('/api/shopping-list-recipe', shoppingListRecipeRoutes);
app.use('/api/shopping-list-entry', shoppingListEntryRoutes);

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

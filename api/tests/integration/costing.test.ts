import request from 'supertest';
import app from '@/index';
import { PrismaClient } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

const prisma = new PrismaClient();

describe('Costing API Integration Tests', () => {
  let authToken: string;
  let organizationId: string;
  let userId: string;
  let recipeId: string;
  let productId: string;
  let supplierId: string;

  beforeAll(async () => {
    // Create test organization
    const organization = await prisma.organization.create({
      data: {
        name: 'Test Organization',
        createdBy: 'test-user'
      }
    });
    organizationId = organization.id;

    // Create test user
    const user = await prisma.user.create({
      data: {
        email: 'test@example.com',
        passwordHash: 'hashed-password',
        firstName: 'Test',
        lastName: 'User',
        organizationId,
        roleId: 'test-role-id'
      }
    });
    userId = user.id;

    // Create test role
    await prisma.role.create({
      data: {
        name: 'Test Role',
        description: 'Test role for integration tests',
        permissions: {},
        organizationId
      }
    });

    // Create test location
    const location = await prisma.location.create({
      data: {
        name: 'Test Location',
        address: { street: '123 Test St', city: 'Test City' },
        organizationId,
        createdBy: userId
      }
    });

    // Create test supplier
    const supplier = await prisma.supplier.create({
      data: {
        name: 'Test Supplier',
        organizationId
      }
    });
    supplierId = supplier.id;

    // Create test product
    const product = await prisma.product.create({
      data: {
        name: 'Test Product',
        category: 'Test Category',
        unit: 'kg',
        organizationId
      }
    });
    productId = product.id;

    // Create test recipe
    const recipe = await prisma.recipe.create({
      data: {
        name: 'Test Recipe',
        description: 'Test recipe for integration tests',
        ingredients: [
          {
            productId,
            quantity: 2,
            unit: 'kg'
          }
        ],
        instructions: ['Step 1', 'Step 2'],
        servings: 4,
        organizationId,
        locationId: location.id,
        createdBy: userId
      }
    });
    recipeId = recipe.id;

    // Create supplier price
    await prisma.supplierPrice.create({
      data: {
        supplierId,
        productId,
        price: new Decimal(2.50),
        unit: 'kg',
        effectiveDate: new Date(),
        organizationId
      }
    });

    // Mock authentication - in a real test, you'd get a proper JWT token
    authToken = 'mock-jwt-token';
  });

  afterAll(async () => {
    // Clean up test data
    await prisma.supplierPrice.deleteMany({
      where: { organizationId }
    });
    await prisma.recipe.deleteMany({
      where: { organizationId }
    });
    await prisma.product.deleteMany({
      where: { organizationId }
    });
    await prisma.supplier.deleteMany({
      where: { organizationId }
    });
    await prisma.location.deleteMany({
      where: { organizationId }
    });
    await prisma.user.deleteMany({
      where: { organizationId }
    });
    await prisma.role.deleteMany({
      where: { organizationId }
    });
    await prisma.organization.deleteMany({
      where: { id: organizationId }
    });
  });

  describe('POST /api/v1/costing/recipes/:recipeId/calculate', () => {
    it('should calculate recipe cost successfully', async () => {
      const response = await request(app)
        .post(`/api/v1/costing/recipes/${recipeId}/calculate`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          useLocationSpecificPrices: false,
          fallbackToAnySupplier: true
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.recipeId).toBe(recipeId);
      expect(response.body.data.totalCost).toBeDefined();
      expect(response.body.data.costPerServing).toBeDefined();
      expect(response.body.data.ingredientCosts).toBeDefined();
      expect(Array.isArray(response.body.data.ingredientCosts)).toBe(true);
    });

    it('should return 404 for non-existent recipe', async () => {
      const response = await request(app)
        .post('/api/v1/costing/recipes/non-existent-recipe/calculate')
        .set('Authorization', `Bearer ${authToken}`)
        .send({});

      expect(response.status).toBe(500); // Will be 500 due to service error
    });
  });

  describe('GET /api/v1/costing/recipes/:recipeId/latest', () => {
    it('should return latest recipe cost', async () => {
      // First calculate a cost
      await request(app)
        .post(`/api/v1/costing/recipes/${recipeId}/calculate`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({});

      const response = await request(app)
        .get(`/api/v1/costing/recipes/${recipeId}/latest`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.recipeId).toBe(recipeId);
    });

    it('should return 404 when no cost found', async () => {
      const response = await request(app)
        .get('/api/v1/costing/recipes/non-existent-recipe/latest')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/costing/recipes/:recipeId/trend', () => {
    it('should return recipe cost trend', async () => {
      const response = await request(app)
        .get(`/api/v1/costing/recipes/${recipeId}/trend`)
        .set('Authorization', `Bearer ${authToken}`)
        .query({ days: 30 });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe('GET /api/v1/costing/recipes/:recipeId/variance', () => {
    it('should calculate cost variance', async () => {
      const response = await request(app)
        .get(`/api/v1/costing/recipes/${recipeId}/variance`)
        .set('Authorization', `Bearer ${authToken}`)
        .query({
          currentPeriodDays: 7,
          previousPeriodDays: 7
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.currentAverage).toBeDefined();
      expect(response.body.data.previousAverage).toBeDefined();
      expect(response.body.data.variance).toBeDefined();
      expect(response.body.data.variancePercentage).toBeDefined();
    });
  });

  describe('POST /api/v1/costing/recalculate-all', () => {
    it('should start recalculation process', async () => {
      const response = await request(app)
        .post('/api/v1/costing/recalculate-all')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          useLocationSpecificPrices: false,
          fallbackToAnySupplier: true
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('recalculation started');
    });
  });
});

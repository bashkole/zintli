import request from 'supertest';
import app from '@/index';
import { prisma } from '@/config/database';

describe('Multi-Location and Recipe Management API', () => {
  let authToken: string;
  let userId: string;
  let organizationId: string;
  let locationId: string;

  beforeAll(async () => {
    // Login to get auth token
    const loginResponse = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'admin@zintli.app',
        password: 'Admin123!',
      });

    authToken = loginResponse.body.data.tokens.accessToken;
    userId = loginResponse.body.data.user.id;
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Organization Management', () => {
    it('should get organizations for authenticated user', async () => {
      const response = await request(app)
        .get('/api/v1/organizations')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.organization).toBeDefined();
      organizationId = response.body.data.organization.id;
    });

    it('should create a new organization', async () => {
      const orgData = {
        name: 'Test Restaurant Chain',
        description: 'A test restaurant chain for API testing',
        settings: {
          timezone: 'America/New_York',
          currency: 'USD',
        },
      };

      const response = await request(app)
        .post('/api/v1/organizations')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orgData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.organization.name).toBe(orgData.name);
    });

    it('should get organization by ID', async () => {
      const response = await request(app)
        .get(`/api/v1/organizations/${organizationId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.organization.id).toBe(organizationId);
    });
  });

  describe('Location Management', () => {
    it('should create a location in organization', async () => {
      const locationData = {
        name: 'Downtown Branch',
        description: 'Main downtown location',
        address: {
          street: '456 Main Street',
          city: 'Downtown',
          state: 'NY',
          postalCode: '10001',
          country: 'USA',
        },
        settings: {
          timezone: 'America/New_York',
        },
      };

      const response = await request(app)
        .post(`/api/v1/organizations/${organizationId}/locations`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(locationData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.location.name).toBe(locationData.name);
      locationId = response.body.data.location.id;
    });

    it('should get user accessible locations', async () => {
      const response = await request(app)
        .get('/api/v1/locations')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.locations)).toBe(true);
    });

    it('should get location by ID', async () => {
      const response = await request(app)
        .get(`/api/v1/locations/${locationId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.location.id).toBe(locationId);
    });

    it('should assign user to location', async () => {
      // First, get a user to assign
      const users = await prisma.user.findMany({
        where: { organizationId },
        take: 1,
      });

      if (users.length > 0) {
        const response = await request(app)
          .post(`/api/v1/locations/${locationId}/users`)
          .set('Authorization', `Bearer ${authToken}`)
          .send({ userId: users[0].id })
          .expect(201);

        expect(response.body.success).toBe(true);
        expect(response.body.data.assignment.userId).toBe(users[0].id);
      }
    });

    it('should switch to location context', async () => {
      const response = await request(app)
        .post(`/api/v1/locations/${locationId}/switch`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.locationContext.locationId).toBe(locationId);
    });
  });

  describe('Recipe Management', () => {
    let recipeId: string;

    it('should create a recipe', async () => {
      const recipeData = {
        name: 'Test Recipe',
        description: 'A test recipe for API testing',
        ingredients: [
          { name: 'Test Ingredient', quantity: 1, unit: 'cup', notes: 'Test notes' },
        ],
        instructions: [
          { step: 1, instruction: 'Test instruction', duration: 5 },
        ],
        servings: 2,
        prepTime: 10,
        cookTime: 15,
        difficulty: 'EASY',
        tags: ['test', 'api'],
        isShared: false,
        locationId,
      };

      const response = await request(app)
        .post('/api/v1/recipes')
        .set('Authorization', `Bearer ${authToken}`)
        .send(recipeData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.recipe.name).toBe(recipeData.name);
      recipeId = response.body.data.recipe.id;
    });

    it('should get recipes with filtering', async () => {
      const response = await request(app)
        .get('/api/v1/recipes')
        .set('Authorization', `Bearer ${authToken}`)
        .query({ difficulty: 'EASY', limit: 10 })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.recipes).toBeDefined();
      expect(response.body.data.pagination).toBeDefined();
    });

    it('should get recipe by ID', async () => {
      const response = await request(app)
        .get(`/api/v1/recipes/${recipeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.recipe.id).toBe(recipeId);
    });

    it('should update recipe', async () => {
      const updateData = {
        name: 'Updated Test Recipe',
        description: 'Updated description',
        servings: 4,
      };

      const response = await request(app)
        .put(`/api/v1/recipes/${recipeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.recipe.name).toBe(updateData.name);
      expect(response.body.data.recipe.version).toBe(2); // Version should increment
    });

    it('should get recipe versions', async () => {
      const response = await request(app)
        .get(`/api/v1/recipes/${recipeId}/versions`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.versions).toBeDefined();
    });

    it('should delete recipe', async () => {
      const response = await request(app)
        .delete(`/api/v1/recipes/${recipeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should return 401 for unauthenticated requests', async () => {
      const response = await request(app)
        .get('/api/v1/organizations')
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.error.message).toContain('Access token required');
    });

    it('should return 403 for insufficient permissions', async () => {
      // Login as staff user (limited permissions)
      const staffLoginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'staff@zintli.app',
          password: 'Staff123!',
        });

      const staffToken = staffLoginResponse.body.data.tokens.accessToken;

      const response = await request(app)
        .post('/api/v1/organizations')
        .set('Authorization', `Bearer ${staffToken}`)
        .send({ name: 'Unauthorized Org' })
        .expect(403);

      expect(response.body.success).toBe(false);
    });

    it('should return 404 for non-existent resources', async () => {
      const response = await request(app)
        .get('/api/v1/organizations/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });
});

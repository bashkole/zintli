import request from 'supertest';
import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import app from '../../src/index';
import { PrismaClient } from '@prisma/client';

// Mock Prisma Client
jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => ({
    supplier: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn(),
    },
    product: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn(),
    },
    order: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      count: jest.fn(),
    },
  })),
}));

describe('Supplier Management API', () => {
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = new PrismaClient();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/v1/suppliers', () => {
    it('should create a supplier successfully', async () => {
      const supplierData = {
        name: 'Test Supplier',
        contactPerson: 'John Doe',
        email: 'john@test.com',
        phone: '+1234567890',
        address: { street: '123 Main St', city: 'Test City' },
        notes: 'Test notes'
      };

      const expectedSupplier = {
        id: 'supplier-123',
        ...supplierData,
        organizationId: 'org-123',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        accounts: []
      };

      mockPrisma.supplier.create.mockResolvedValue(expectedSupplier);

      const response = await request(app)
        .post('/api/v1/suppliers')
        .set('Authorization', 'Bearer valid-token')
        .send(supplierData)
        .expect(201);

      expect(response.body).toEqual({
        success: true,
        data: expectedSupplier
      });

      expect(mockPrisma.supplier.create).toHaveBeenCalledWith({
        data: {
          ...supplierData,
          organizationId: 'org-123',
          accounts: undefined
        },
        include: {
          accounts: {
            include: {
              location: true
            }
          }
        }
      });
    });

    it('should return 400 for invalid supplier data', async () => {
      const invalidData = {
        name: '', // Invalid: empty name
        email: 'invalid-email' // Invalid: malformed email
      };

      const response = await request(app)
        .post('/api/v1/suppliers')
        .set('Authorization', 'Bearer valid-token')
        .send(invalidData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('validation');
    });

    it('should return 401 for unauthorized request', async () => {
      const supplierData = {
        name: 'Test Supplier',
        contactPerson: 'John Doe'
      };

      await request(app)
        .post('/api/v1/suppliers')
        .send(supplierData)
        .expect(401);
    });
  });

  describe('GET /api/v1/suppliers', () => {
    it('should return suppliers with pagination', async () => {
      const mockSuppliers = [
        {
          id: 'supplier-1',
          name: 'Test Supplier 1',
          organizationId: 'org-123',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          accounts: []
        },
        {
          id: 'supplier-2',
          name: 'Test Supplier 2',
          organizationId: 'org-123',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          accounts: []
        }
      ];

      mockPrisma.supplier.findMany.mockResolvedValue(mockSuppliers);
      mockPrisma.supplier.count.mockResolvedValue(2);

      const response = await request(app)
        .get('/api/v1/suppliers')
        .set('Authorization', 'Bearer valid-token')
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        data: mockSuppliers,
        pagination: {
          page: 1,
          limit: 10,
          total: 2,
          pages: 1
        }
      });
    });

    it('should filter suppliers by search term', async () => {
      const mockSuppliers = [
        {
          id: 'supplier-1',
          name: 'Test Supplier',
          organizationId: 'org-123',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
          accounts: []
        }
      ];

      mockPrisma.supplier.findMany.mockResolvedValue(mockSuppliers);
      mockPrisma.supplier.count.mockResolvedValue(1);

      const response = await request(app)
        .get('/api/v1/suppliers')
        .set('Authorization', 'Bearer valid-token')
        .query({ search: 'Test' })
        .expect(200);

      expect(mockPrisma.supplier.findMany).toHaveBeenCalledWith({
        where: {
          organizationId: 'org-123',
          OR: [
            { name: { contains: 'Test', mode: 'insensitive' } },
            { contactPerson: { contains: 'Test', mode: 'insensitive' } },
            { email: { contains: 'Test', mode: 'insensitive' } }
          ]
        },
        include: {
          accounts: {
            include: {
              location: true
            }
          }
        },
        orderBy: { name: 'asc' },
        skip: 0,
        take: 10
      });

      expect(response.body.data).toEqual(mockSuppliers);
    });
  });

  describe('GET /api/v1/suppliers/:id', () => {
    it('should return a specific supplier', async () => {
      const supplierId = 'supplier-123';
      const mockSupplier = {
        id: supplierId,
        name: 'Test Supplier',
        organizationId: 'org-123',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        accounts: []
      };

      mockPrisma.supplier.findFirst.mockResolvedValue(mockSupplier);

      const response = await request(app)
        .get(`/api/v1/suppliers/${supplierId}`)
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        data: mockSupplier
      });

      expect(mockPrisma.supplier.findFirst).toHaveBeenCalledWith({
        where: { id: supplierId, organizationId: 'org-123' },
        include: {
          accounts: {
            include: {
              location: true
            }
          },
          products: {
            include: {
              product: true
            }
          }
        }
      });
    });

    it('should return 404 for non-existent supplier', async () => {
      const supplierId = 'non-existent';
      mockPrisma.supplier.findFirst.mockResolvedValue(null);

      const response = await request(app)
        .get(`/api/v1/suppliers/${supplierId}`)
        .set('Authorization', 'Bearer valid-token')
        .expect(404);

      expect(response.body).toEqual({
        success: false,
        error: 'Supplier not found'
      });
    });
  });

  describe('PUT /api/v1/suppliers/:id', () => {
    it('should update a supplier successfully', async () => {
      const supplierId = 'supplier-123';
      const updateData = {
        name: 'Updated Supplier',
        contactPerson: 'Jane Doe',
        email: 'jane@test.com'
      };

      const updatedSupplier = {
        id: supplierId,
        ...updateData,
        organizationId: 'org-123',
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        accounts: []
      };

      mockPrisma.supplier.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.supplier.findFirst.mockResolvedValue(updatedSupplier);

      const response = await request(app)
        .put(`/api/v1/suppliers/${supplierId}`)
        .set('Authorization', 'Bearer valid-token')
        .send(updateData)
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        data: updatedSupplier
      });

      expect(mockPrisma.supplier.updateMany).toHaveBeenCalledWith({
        where: { id: supplierId, organizationId: 'org-123' },
        data: updateData
      });
    });

    it('should return 404 for non-existent supplier', async () => {
      const supplierId = 'non-existent';
      const updateData = { name: 'Updated Supplier' };

      mockPrisma.supplier.updateMany.mockResolvedValue({ count: 0 });

      const response = await request(app)
        .put(`/api/v1/suppliers/${supplierId}`)
        .set('Authorization', 'Bearer valid-token')
        .send(updateData)
        .expect(404);

      expect(response.body).toEqual({
        success: false,
        error: 'Supplier not found'
      });
    });
  });

  describe('DELETE /api/v1/suppliers/:id', () => {
    it('should soft delete a supplier', async () => {
      const supplierId = 'supplier-123';
      mockPrisma.supplier.updateMany.mockResolvedValue({ count: 1 });

      const response = await request(app)
        .delete(`/api/v1/suppliers/${supplierId}`)
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        message: 'Supplier deleted successfully'
      });

      expect(mockPrisma.supplier.updateMany).toHaveBeenCalledWith({
        where: { id: supplierId, organizationId: 'org-123' },
        data: { isActive: false }
      });
    });

    it('should return 404 for non-existent supplier', async () => {
      const supplierId = 'non-existent';
      mockPrisma.supplier.updateMany.mockResolvedValue({ count: 0 });

      const response = await request(app)
        .delete(`/api/v1/suppliers/${supplierId}`)
        .set('Authorization', 'Bearer valid-token')
        .expect(404);

      expect(response.body).toEqual({
        success: false,
        error: 'Supplier not found'
      });
    });
  });

  describe('POST /api/v1/suppliers/orders', () => {
    it('should create an order successfully', async () => {
      const orderData = {
        supplierId: 'supplier-123',
        locationId: 'loc-123',
        notes: 'Test order',
        expectedDate: '2024-12-25T00:00:00.000Z',
        orderLines: [
          {
            productId: 'product-1',
            quantity: 10,
            unitPrice: 5.50,
            notes: 'Test product 1'
          }
        ]
      };

      const expectedOrder = {
        id: 'order-123',
        orderNumber: 'ORD-000001',
        ...orderData,
        totalAmount: 55.00,
        organizationId: 'org-123',
        requestedBy: 'user-123',
        status: 'PENDING',
        createdAt: new Date(),
        updatedAt: new Date(),
        supplier: { id: 'supplier-123', name: 'Test Supplier' },
        location: { id: 'loc-123', name: 'Test Location' },
        orderLines: [
          {
            id: 'line-1',
            orderId: 'order-123',
            ...orderData.orderLines[0],
            totalPrice: 55.00
          }
        ]
      };

      mockPrisma.order.create.mockResolvedValue(expectedOrder);

      const response = await request(app)
        .post('/api/v1/suppliers/orders')
        .set('Authorization', 'Bearer valid-token')
        .send(orderData)
        .expect(201);

      expect(response.body).toEqual({
        success: true,
        data: expectedOrder
      });
    });

    it('should return 400 for invalid order data', async () => {
      const invalidOrderData = {
        supplierId: 'invalid-uuid',
        locationId: 'loc-123',
        orderLines: [] // Invalid: empty order lines
      };

      const response = await request(app)
        .post('/api/v1/suppliers/orders')
        .set('Authorization', 'Bearer valid-token')
        .send(invalidOrderData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('validation');
    });
  });
});

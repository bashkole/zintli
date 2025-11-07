import { PrismaClient } from '@prisma/client';
import { UploadService } from '@/services/uploadService';

// Mock Prisma client
jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => ({
    salesUpload: {
      create: jest.fn(),
      update: jest.fn(),
      findUnique: jest.fn(),
    },
    stockUpload: {
      create: jest.fn(),
      update: jest.fn(),
      findUnique: jest.fn(),
    },
    salesRecord: {
      create: jest.fn(),
    },
    stockRecord: {
      create: jest.fn(),
    },
    recipe: {
      findMany: jest.fn(),
    },
    product: {
      findMany: jest.fn(),
    },
    location: {
      findMany: jest.fn(),
    },
  })),
}));

// Mock fast-csv
jest.mock('fast-csv', () => ({
  parseStream: jest.fn(() => ({
    on: jest.fn((event, callback) => {
      if (event === 'data') {
        // Simulate CSV data
        callback({ recipeId: 'recipe-1', locationId: 'location-1', date: '2024-01-01', quantity: '10', unitPrice: '5.50', totalAmount: '55.00' });
        callback({ recipeId: 'recipe-2', locationId: 'location-1', date: '2024-01-01', quantity: '5', unitPrice: '3.25', totalAmount: '16.25' });
      } else if (event === 'end') {
        callback();
      }
      return { on: jest.fn() };
    })
  }))
}));

describe('UploadService', () => {
  let uploadService: UploadService;
  let mockPrisma: jest.Mocked<PrismaClient>;

  beforeEach(() => {
    mockPrisma = new PrismaClient() as jest.Mocked<PrismaClient>;
    uploadService = new UploadService(mockPrisma);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('processSalesUpload', () => {
    it('should process sales upload successfully', async () => {
      const mockUpload = {
        id: 'upload-1',
        fileName: 'sales.csv',
        fileSize: 1024,
        status: 'PENDING',
        uploadedBy: 'user-1',
        organizationId: 'org-1'
      };

      const mockRecipes = [
        { id: 'recipe-1', organizationId: 'org-1' },
        { id: 'recipe-2', organizationId: 'org-1' }
      ];

      const mockLocations = [
        { id: 'location-1', organizationId: 'org-1' }
      ];

      mockPrisma.salesUpload.create.mockResolvedValue(mockUpload as any);
      mockPrisma.salesUpload.update.mockResolvedValue({} as any);
      mockPrisma.recipe.findMany.mockResolvedValue(mockRecipes as any);
      mockPrisma.location.findMany.mockResolvedValue(mockLocations as any);
      mockPrisma.salesRecord.create.mockResolvedValue({} as any);

      const csvContent = 'recipeId,locationId,date,quantity,unitPrice,totalAmount\nrecipe-1,location-1,2024-01-01,10,5.50,55.00\nrecipe-2,location-1,2024-01-01,5,3.25,16.25';
      const fileBuffer = Buffer.from(csvContent);

      const result = await uploadService.processSalesUpload(
        fileBuffer,
        'sales.csv',
        'user-1',
        'org-1'
      );

      expect(result).toBeDefined();
      expect(result.uploadId).toBe('upload-1');
      expect(result.status).toBe('COMPLETED');
      expect(result.totalRecords).toBe(2);
      expect(result.processedRecords).toBe(2);
      expect(result.errorRecords).toBe(0);
    });

    it('should handle validation errors', async () => {
      const mockUpload = {
        id: 'upload-1',
        fileName: 'sales.csv',
        fileSize: 1024,
        status: 'PENDING',
        uploadedBy: 'user-1',
        organizationId: 'org-1'
      };

      mockPrisma.salesUpload.create.mockResolvedValue(mockUpload as any);
      mockPrisma.salesUpload.update.mockResolvedValue({} as any);

      // Mock CSV with invalid data
      const csvContent = 'recipeId,locationId,date,quantity,unitPrice,totalAmount\ninvalid-recipe,location-1,2024-01-01,10,5.50,55.00';
      const fileBuffer = Buffer.from(csvContent);

      const result = await uploadService.processSalesUpload(
        fileBuffer,
        'sales.csv',
        'user-1',
        'org-1'
      );

      expect(result).toBeDefined();
      expect(result.status).toBe('FAILED');
      expect(result.errorRecords).toBeGreaterThan(0);
    });
  });

  describe('processStockUpload', () => {
    it('should process stock upload successfully', async () => {
      const mockUpload = {
        id: 'upload-1',
        fileName: 'stock.csv',
        fileSize: 1024,
        status: 'PENDING',
        uploadedBy: 'user-1',
        organizationId: 'org-1'
      };

      const mockProducts = [
        { id: 'product-1', organizationId: 'org-1' },
        { id: 'product-2', organizationId: 'org-1' }
      ];

      const mockLocations = [
        { id: 'location-1', organizationId: 'org-1' }
      ];

      mockPrisma.stockUpload.create.mockResolvedValue(mockUpload as any);
      mockPrisma.stockUpload.update.mockResolvedValue({} as any);
      mockPrisma.product.findMany.mockResolvedValue(mockProducts as any);
      mockPrisma.location.findMany.mockResolvedValue(mockLocations as any);
      mockPrisma.stockRecord.create.mockResolvedValue({} as any);

      const csvContent = 'productId,locationId,date,quantity,unit,unitCost,totalValue\nproduct-1,location-1,2024-01-01,100,kg,2.50,250.00\nproduct-2,location-1,2024-01-01,50,pieces,1.25,62.50';
      const fileBuffer = Buffer.from(csvContent);

      const result = await uploadService.processStockUpload(
        fileBuffer,
        'stock.csv',
        'user-1',
        'org-1'
      );

      expect(result).toBeDefined();
      expect(result.uploadId).toBe('upload-1');
      expect(result.status).toBe('COMPLETED');
      expect(result.totalRecords).toBe(2);
      expect(result.processedRecords).toBe(2);
      expect(result.errorRecords).toBe(0);
    });
  });

  describe('getUploadStatus', () => {
    it('should return upload status for sales upload', async () => {
      const mockUpload = {
        id: 'upload-1',
        status: 'COMPLETED',
        totalRecords: 10,
        processedRecords: 10,
        errorRecords: 0,
        errors: []
      };

      mockPrisma.salesUpload.findUnique.mockResolvedValue(mockUpload as any);

      const result = await uploadService.getUploadStatus('upload-1', 'sales');

      expect(result).toBeDefined();
      expect(result?.uploadId).toBe('upload-1');
      expect(result?.status).toBe('COMPLETED');
    });

    it('should return upload status for stock upload', async () => {
      const mockUpload = {
        id: 'upload-1',
        status: 'PROCESSING',
        totalRecords: 5,
        processedRecords: 3,
        errorRecords: 0,
        errors: []
      };

      mockPrisma.stockUpload.findUnique.mockResolvedValue(mockUpload as any);

      const result = await uploadService.getUploadStatus('upload-1', 'stock');

      expect(result).toBeDefined();
      expect(result?.uploadId).toBe('upload-1');
      expect(result?.status).toBe('PROCESSING');
    });

    it('should return null when upload not found', async () => {
      mockPrisma.salesUpload.findUnique.mockResolvedValue(null);

      const result = await uploadService.getUploadStatus('upload-1', 'sales');

      expect(result).toBeNull();
    });
  });

  describe('getSalesUploadTemplate', () => {
    it('should return CSV template for sales upload', () => {
      const template = uploadService.getSalesUploadTemplate();

      expect(template).toContain('recipeId,locationId,date,quantity,unitPrice,totalAmount');
      expect(template).toContain('recipe-123,location-456,2024-01-15,10,5.50,55.00');
    });
  });

  describe('getStockUploadTemplate', () => {
    it('should return CSV template for stock upload', () => {
      const template = uploadService.getStockUploadTemplate();

      expect(template).toContain('productId,locationId,date,quantity,unit,unitCost,totalValue');
      expect(template).toContain('product-123,location-456,2024-01-15,100,kg,2.50,250.00');
    });
  });
});

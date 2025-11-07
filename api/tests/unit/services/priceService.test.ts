import { PrismaClient } from '@prisma/client';
import { PriceService } from '@/services/priceService';
import { Decimal } from '@prisma/client/runtime/library';

// Mock Prisma client
jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => ({
    supplierPrice: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
    },
    priceChange: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    product: {
      findFirst: jest.fn(),
    },
    supplier: {
      findFirst: jest.fn(),
    },
  })),
}));

describe('PriceService', () => {
  let priceService: PriceService;
  let mockPrisma: jest.Mocked<PrismaClient>;

  beforeEach(() => {
    mockPrisma = new PrismaClient() as jest.Mocked<PrismaClient>;
    priceService = new PriceService(mockPrisma);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('updateSupplierPrice', () => {
    it('should update supplier price and create price change record', async () => {
      const currentPrice = {
        id: 'price-1',
        price: new Decimal(2.00),
        supplierId: 'supplier-1',
        productId: 'product-1',
        organizationId: 'org-1'
      };

      mockPrisma.supplierPrice.findFirst.mockResolvedValue(currentPrice as any);
      mockPrisma.supplierPrice.update.mockResolvedValue({} as any);
      mockPrisma.priceChange.create.mockResolvedValue({} as any);
      mockPrisma.supplierPrice.create.mockResolvedValue({} as any);

      await priceService.updateSupplierPrice(
        'supplier-1',
        'product-1',
        new Decimal(2.50),
        'kg',
        new Date('2024-01-01'),
        'org-1',
        'Price increase due to market conditions',
        'user-1'
      );

      expect(mockPrisma.supplierPrice.update).toHaveBeenCalledWith({
        where: { id: 'price-1' },
        data: {
          endDate: expect.any(Date),
          isActive: false
        }
      });

      expect(mockPrisma.priceChange.create).toHaveBeenCalledWith({
        data: {
          supplierId: 'supplier-1',
          productId: 'product-1',
          oldPrice: new Decimal(2.00),
          newPrice: new Decimal(2.50),
          changeType: 'INCREASE',
          effectiveDate: new Date('2024-01-01'),
          reason: 'Price increase due to market conditions',
          approvedBy: 'user-1',
          organizationId: 'org-1'
        }
      });

      expect(mockPrisma.supplierPrice.create).toHaveBeenCalledWith({
        data: {
          supplierId: 'supplier-1',
          productId: 'product-1',
          price: new Decimal(2.50),
          unit: 'kg',
          effectiveDate: new Date('2024-01-01'),
          organizationId: 'org-1',
          isActive: true
        }
      });
    });

    it('should handle case when no current price exists', async () => {
      mockPrisma.supplierPrice.findFirst.mockResolvedValue(null);
      mockPrisma.supplierPrice.create.mockResolvedValue({} as any);

      await priceService.updateSupplierPrice(
        'supplier-1',
        'product-1',
        new Decimal(2.50),
        'kg',
        new Date('2024-01-01'),
        'org-1'
      );

      expect(mockPrisma.supplierPrice.create).toHaveBeenCalledWith({
        data: {
          supplierId: 'supplier-1',
          productId: 'product-1',
          price: new Decimal(2.50),
          unit: 'kg',
          effectiveDate: new Date('2024-01-01'),
          organizationId: 'org-1',
          isActive: true
        }
      });
    });
  });

  describe('getProductPriceComparison', () => {
    it('should return price comparison for a product', async () => {
      const mockProduct = {
        id: 'product-1',
        name: 'Flour',
        organizationId: 'org-1'
      };

      const mockPrices = [
        {
          price: new Decimal(2.00),
          unit: 'kg',
          effectiveDate: new Date('2024-01-01'),
          isActive: true,
          supplierId: 'supplier-1',
          supplier: { name: 'Supplier 1' }
        },
        {
          price: new Decimal(2.50),
          unit: 'kg',
          effectiveDate: new Date('2024-01-01'),
          isActive: true,
          supplierId: 'supplier-2',
          supplier: { name: 'Supplier 2' }
        }
      ];

      mockPrisma.product.findFirst.mockResolvedValue(mockProduct as any);
      mockPrisma.supplierPrice.findMany.mockResolvedValue(mockPrices as any);

      const result = await priceService.getProductPriceComparison(
        'product-1',
        'org-1'
      );

      expect(result).toBeDefined();
      expect(result?.productId).toBe('product-1');
      expect(result?.productName).toBe('Flour');
      expect(result?.suppliers).toHaveLength(2);
      expect(result?.bestPrice.price).toEqual(new Decimal(2.00));
      expect(result?.bestPrice.savings).toEqual(new Decimal(0.50));
    });

    it('should return null when product not found', async () => {
      mockPrisma.product.findFirst.mockResolvedValue(null);

      const result = await priceService.getProductPriceComparison(
        'product-1',
        'org-1'
      );

      expect(result).toBeNull();
    });
  });

  describe('getProductPriceTrend', () => {
    it('should return price trend for a product from a supplier', async () => {
      const mockProduct = {
        id: 'product-1',
        name: 'Flour',
        organizationId: 'org-1'
      };

      const mockSupplier = {
        id: 'supplier-1',
        name: 'Supplier 1',
        organizationId: 'org-1'
      };

      const mockPrices = [
        {
          price: new Decimal(2.00),
          effectiveDate: new Date('2024-01-01')
        },
        {
          price: new Decimal(2.50),
          effectiveDate: new Date('2024-01-15')
        }
      ];

      const mockPriceChanges = [
        {
          changeType: 'INCREASE',
          effectiveDate: new Date('2024-01-15')
        }
      ];

      mockPrisma.product.findFirst.mockResolvedValue(mockProduct as any);
      mockPrisma.supplier.findFirst.mockResolvedValue(mockSupplier as any);
      mockPrisma.supplierPrice.findMany.mockResolvedValue(mockPrices as any);
      mockPrisma.priceChange.findMany.mockResolvedValue(mockPriceChanges as any);

      const result = await priceService.getProductPriceTrend(
        'product-1',
        'supplier-1',
        'org-1',
        30
      );

      expect(result).toBeDefined();
      expect(result?.productId).toBe('product-1');
      expect(result?.supplierId).toBe('supplier-1');
      expect(result?.prices).toHaveLength(2);
      expect(result?.trend).toBe('INCREASING');
    });
  });

  describe('getSupplierPricePerformance', () => {
    it('should return supplier price performance analytics', async () => {
      const mockSupplier = {
        id: 'supplier-1',
        name: 'Supplier 1',
        organizationId: 'org-1'
      };

      const mockPriceChanges = [
        {
          changeType: 'INCREASE',
          oldPrice: new Decimal(2.00),
          newPrice: new Decimal(2.50),
          product: { name: 'Flour' }
        },
        {
          changeType: 'DECREASE',
          oldPrice: new Decimal(3.00),
          newPrice: new Decimal(2.80),
          product: { name: 'Sugar' }
        }
      ];

      mockPrisma.supplier.findFirst.mockResolvedValue(mockSupplier as any);
      mockPrisma.priceChange.findMany.mockResolvedValue(mockPriceChanges as any);

      const result = await priceService.getSupplierPricePerformance(
        'supplier-1',
        'org-1',
        30
      );

      expect(result).toBeDefined();
      expect(result.supplierId).toBe('supplier-1');
      expect(result.supplierName).toBe('Supplier 1');
      expect(result.totalPriceChanges).toBe(2);
      expect(result.averagePriceIncrease).toEqual(new Decimal(0.50));
      expect(result.averagePriceDecrease).toEqual(new Decimal(0.20));
    });
  });
});

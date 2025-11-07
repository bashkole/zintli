import { PrismaClient } from '@prisma/client';
import { CostingService } from '@/services/costingService';
import { Decimal } from '@prisma/client/runtime/library';

// Mock Prisma client
jest.mock('@prisma/client', () => ({
  PrismaClient: jest.fn().mockImplementation(() => ({
    recipe: {
      findFirst: jest.fn(),
    },
    supplierPrice: {
      findFirst: jest.fn(),
    },
    recipeCost: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
  })),
}));

describe('CostingService', () => {
  let costingService: CostingService;
  let mockPrisma: jest.Mocked<PrismaClient>;

  beforeEach(() => {
    mockPrisma = new PrismaClient() as jest.Mocked<PrismaClient>;
    costingService = new CostingService(mockPrisma);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('calculateRecipeCost', () => {
    it('should calculate recipe cost successfully', async () => {
      const mockRecipe = {
        id: 'recipe-1',
        name: 'Test Recipe',
        servings: 4,
        ingredients: [
          {
            productId: 'product-1',
            quantity: 2,
            unit: 'kg'
          },
          {
            productId: 'product-2',
            quantity: 1,
            unit: 'piece'
          }
        ],
        organizationId: 'org-1'
      };

      const mockProduct1 = {
        id: 'product-1',
        name: 'Flour',
        organizationId: 'org-1'
      };

      const mockProduct2 = {
        id: 'product-2',
        name: 'Egg',
        organizationId: 'org-1'
      };

      const mockPrice1 = {
        price: new Decimal(2.50),
        supplierId: 'supplier-1',
        supplier: { name: 'Supplier 1' }
      };

      const mockPrice2 = {
        price: new Decimal(0.50),
        supplierId: 'supplier-2',
        supplier: { name: 'Supplier 2' }
      };

      mockPrisma.recipe.findFirst.mockResolvedValue(mockRecipe as any);
      mockPrisma.product.findFirst
        .mockResolvedValueOnce(mockProduct1 as any)
        .mockResolvedValueOnce(mockProduct2 as any);
      mockPrisma.supplierPrice.findFirst
        .mockResolvedValueOnce(mockPrice1 as any)
        .mockResolvedValueOnce(mockPrice2 as any);

      const result = await costingService.calculateRecipeCost(
        'recipe-1',
        'org-1',
        undefined,
        {}
      );

      expect(result).toBeDefined();
      expect(result.recipeId).toBe('recipe-1');
      expect(result.totalCost).toEqual(new Decimal(5.50)); // 2 * 2.50 + 1 * 0.50
      expect(result.costPerServing).toEqual(new Decimal(1.375)); // 5.50 / 4
      expect(result.ingredientCosts).toHaveLength(2);
      expect(result.ingredientCosts[0].productName).toBe('Flour');
      expect(result.ingredientCosts[0].totalCost).toEqual(new Decimal(5.00));
      expect(result.ingredientCosts[1].productName).toBe('Egg');
      expect(result.ingredientCosts[1].totalCost).toEqual(new Decimal(0.50));
    });

    it('should throw error when recipe not found', async () => {
      mockPrisma.recipe.findFirst.mockResolvedValue(null);

      await expect(
        costingService.calculateRecipeCost('recipe-1', 'org-1')
      ).rejects.toThrow('Recipe not found');
    });

    it('should throw error when product not found', async () => {
      const mockRecipe = {
        id: 'recipe-1',
        name: 'Test Recipe',
        servings: 4,
        ingredients: [{ productId: 'product-1', quantity: 2, unit: 'kg' }],
        organizationId: 'org-1'
      };

      mockPrisma.recipe.findFirst.mockResolvedValue(mockRecipe as any);
      mockPrisma.product.findFirst.mockResolvedValue(null);

      await expect(
        costingService.calculateRecipeCost('recipe-1', 'org-1')
      ).rejects.toThrow('Product not found: product-1');
    });

    it('should throw error when no price found', async () => {
      const mockRecipe = {
        id: 'recipe-1',
        name: 'Test Recipe',
        servings: 4,
        ingredients: [{ productId: 'product-1', quantity: 2, unit: 'kg' }],
        organizationId: 'org-1'
      };

      const mockProduct = {
        id: 'product-1',
        name: 'Flour',
        organizationId: 'org-1'
      };

      mockPrisma.recipe.findFirst.mockResolvedValue(mockRecipe as any);
      mockPrisma.product.findFirst.mockResolvedValue(mockProduct as any);
      mockPrisma.supplierPrice.findFirst.mockResolvedValue(null);

      await expect(
        costingService.calculateRecipeCost('recipe-1', 'org-1')
      ).rejects.toThrow('No price found for product: Flour');
    });
  });

  describe('getLatestRecipeCost', () => {
    it('should return latest recipe cost', async () => {
      const mockCost = {
        recipeId: 'recipe-1',
        locationId: null,
        totalCost: new Decimal(10.00),
        costPerServing: new Decimal(2.50),
        ingredientCosts: [
          {
            productId: 'product-1',
            productName: 'Flour',
            quantity: 2,
            unit: 'kg',
            unitPrice: new Decimal(2.50),
            totalCost: new Decimal(5.00)
          }
        ],
        calculatedAt: new Date('2024-01-01'),
        organizationId: 'org-1'
      };

      mockPrisma.recipeCost.findFirst.mockResolvedValue(mockCost as any);

      const result = await costingService.getLatestRecipeCost(
        'recipe-1',
        'org-1'
      );

      expect(result).toBeDefined();
      expect(result?.recipeId).toBe('recipe-1');
      expect(result?.totalCost).toEqual(new Decimal(10.00));
    });

    it('should return null when no cost found', async () => {
      mockPrisma.recipeCost.findFirst.mockResolvedValue(null);

      const result = await costingService.getLatestRecipeCost(
        'recipe-1',
        'org-1'
      );

      expect(result).toBeNull();
    });
  });

  describe('saveRecipeCost', () => {
    it('should save recipe cost successfully', async () => {
      const costResult = {
        recipeId: 'recipe-1',
        locationId: undefined,
        totalCost: new Decimal(10.00),
        costPerServing: new Decimal(2.50),
        ingredientCosts: [],
        calculatedAt: new Date(),
        organizationId: 'org-1'
      };

      mockPrisma.recipeCost.create.mockResolvedValue({} as any);

      await costingService.saveRecipeCost(costResult);

      expect(mockPrisma.recipeCost.create).toHaveBeenCalledWith({
        data: {
          recipeId: 'recipe-1',
          locationId: undefined,
          totalCost: new Decimal(10.00),
          costPerServing: new Decimal(2.50),
          ingredientCosts: [],
          calculatedAt: costResult.calculatedAt,
          organizationId: 'org-1'
        }
      });
    });
  });
});

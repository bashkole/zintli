import { PrismaClient } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { recipeRepository, supplierRepository, productRepository } from '@/repositories';
import { prisma } from '@/config/database';

export interface IngredientCost {
  productId: string;
  productName: string;
  quantity: number;
  unit: string;
  unitPrice: Decimal;
  totalCost: Decimal;
  supplierId?: string;
  supplierName?: string;
}

export interface RecipeCostResult {
  recipeId: string;
  locationId?: string;
  totalCost: Decimal;
  costPerServing: Decimal;
  ingredientCosts: IngredientCost[];
  calculatedAt: Date;
  organizationId: string;
}

export interface CostCalculationOptions {
  useLocationSpecificPrices?: boolean;
  preferredSupplierId?: string;
  fallbackToAnySupplier?: boolean;
}

export class CostingService {
  constructor(private prisma: PrismaClient = prisma) {}

  /**
   * Calculate the cost of a recipe based on current supplier prices
   */
  async calculateRecipeCost(
    recipeId: string,
    organizationId: string,
    locationId?: string,
    options: CostCalculationOptions = {}
  ): Promise<RecipeCostResult> {
    // Use repository to find recipe
    const recipe = await recipeRepository.findById(recipeId);

    if (!recipe || recipe.organizationId !== organizationId) {
      throw new Error('Recipe not found');
    }

    // Verify location if specified
    if (locationId && recipe.locationId !== locationId) {
      throw new Error('Recipe location mismatch');
    }

    const ingredients = recipe.ingredients as any[];
    const ingredientCosts: IngredientCost[] = [];
    let totalCost = new Decimal(0);

    for (const ingredient of ingredients) {
      const cost = await this.calculateIngredientCost(
        ingredient,
        organizationId,
        locationId,
        options
      );
      
      ingredientCosts.push(cost);
      totalCost = totalCost.add(cost.totalCost);
    }

    const costPerServing = totalCost.div(recipe.servings);

    return {
      recipeId,
      locationId,
      totalCost,
      costPerServing,
      ingredientCosts,
      calculatedAt: new Date(),
      organizationId
    };
  }

  /**
   * Calculate the cost of a single ingredient
   */
  private async calculateIngredientCost(
    ingredient: any,
    organizationId: string,
    locationId?: string,
    options: CostCalculationOptions = {}
  ): Promise<IngredientCost> {
    const { productId, quantity, unit } = ingredient;

    // Get the product details using repository
    const product = await productRepository.findById(productId);

    if (!product || product.organizationId !== organizationId) {
      throw new Error(`Product not found: ${productId}`);
    }

    // Find the best price for this ingredient
    const price = await this.findBestPrice(
      productId,
      organizationId,
      locationId,
      options
    );

    if (!price) {
      throw new Error(`No price found for product: ${product.name}`);
    }

    const unitPrice = price.price;
    const totalCost = unitPrice.mul(quantity);

    return {
      productId,
      productName: product.name,
      quantity,
      unit,
      unitPrice,
      totalCost,
      supplierId: price.supplierId,
      supplierName: price.supplierName
    };
  }

  /**
   * Find the best price for a product
   */
  private async findBestPrice(
    productId: string,
    organizationId: string,
    locationId?: string,
    options: CostCalculationOptions = {}
  ): Promise<{
    price: Decimal;
    supplierId: string;
    supplierName: string;
  } | null> {
    const whereClause: any = {
      productId,
      organizationId,
      isActive: true,
      effectiveDate: { lte: new Date() },
      OR: [
        { endDate: null },
        { endDate: { gte: new Date() } }
      ]
    };

    // If location-specific prices are requested, add location filter
    if (options.useLocationSpecificPrices && locationId) {
      whereClause.supplier = {
        accounts: {
          some: {
            locationId
          }
        }
      };
    }

    // If a preferred supplier is specified, prioritize it
    if (options.preferredSupplierId) {
      const preferredPrice = await this.prisma.supplierPrice.findFirst({
        where: {
          ...whereClause,
          supplierId: options.preferredSupplierId
        },
        include: {
          supplier: true
        },
        orderBy: {
          price: 'asc'
        }
      });

      if (preferredPrice) {
        return {
          price: preferredPrice.price,
          supplierId: preferredPrice.supplierId,
          supplierName: preferredPrice.supplier.name
        };
      }

      // If preferred supplier not available and fallback is disabled, return null
      if (!options.fallbackToAnySupplier) {
        return null;
      }
    }

    // Find the best available price
    const bestPrice = await this.prisma.supplierPrice.findFirst({
      where: whereClause,
      include: {
        supplier: true
      },
      orderBy: {
        price: 'asc'
      }
    });

    if (!bestPrice) {
      return null;
    }

    return {
      price: bestPrice.price,
      supplierId: bestPrice.supplierId,
      supplierName: bestPrice.supplier.name
    };
  }

  /**
   * Save calculated recipe cost to database
   */
  async saveRecipeCost(costResult: RecipeCostResult): Promise<void> {
    await this.prisma.recipeCost.create({
      data: {
        recipeId: costResult.recipeId,
        locationId: costResult.locationId,
        totalCost: costResult.totalCost,
        costPerServing: costResult.costPerServing,
        ingredientCosts: costResult.ingredientCosts,
        calculatedAt: costResult.calculatedAt,
        organizationId: costResult.organizationId
      }
    });
  }

  /**
   * Get the latest cost for a recipe
   */
  async getLatestRecipeCost(
    recipeId: string,
    organizationId: string,
    locationId?: string
  ): Promise<RecipeCostResult | null> {
    const cost = await this.prisma.recipeCost.findFirst({
      where: {
        recipeId,
        organizationId,
        ...(locationId && { locationId })
      },
      orderBy: {
        calculatedAt: 'desc'
      }
    });

    if (!cost) {
      return null;
    }

    return {
      recipeId: cost.recipeId,
      locationId: cost.locationId || undefined,
      totalCost: cost.totalCost,
      costPerServing: cost.costPerServing,
      ingredientCosts: cost.ingredientCosts as IngredientCost[],
      calculatedAt: cost.calculatedAt,
      organizationId: cost.organizationId
    };
  }

  /**
   * Recalculate all recipe costs for an organization
   */
  async recalculateAllRecipeCosts(
    organizationId: string,
    locationId?: string,
    options: CostCalculationOptions = {}
  ): Promise<void> {
    const recipes = await this.prisma.recipe.findMany({
      where: {
        organizationId,
        ...(locationId && { locationId })
      }
    });

    for (const recipe of recipes) {
      try {
        const costResult = await this.calculateRecipeCost(
          recipe.id,
          organizationId,
          locationId,
          options
        );
        await this.saveRecipeCost(costResult);
      } catch (error) {
        console.error(`Failed to calculate cost for recipe ${recipe.id}:`, error);
        // Continue with other recipes
      }
    }
  }

  /**
   * Get cost trend for a recipe over time
   */
  async getRecipeCostTrend(
    recipeId: string,
    organizationId: string,
    locationId?: string,
    days: number = 30
  ): Promise<RecipeCostResult[]> {
    const since = new Date();
    since.setDate(since.getDate() - days);

    const costs = await this.prisma.recipeCost.findMany({
      where: {
        recipeId,
        organizationId,
        ...(locationId && { locationId }),
        calculatedAt: { gte: since }
      },
      orderBy: {
        calculatedAt: 'asc'
      }
    });

    return costs.map(cost => ({
      recipeId: cost.recipeId,
      locationId: cost.locationId || undefined,
      totalCost: cost.totalCost,
      costPerServing: cost.costPerServing,
      ingredientCosts: cost.ingredientCosts as IngredientCost[],
      calculatedAt: cost.calculatedAt,
      organizationId: cost.organizationId
    }));
  }

  /**
   * Calculate cost variance between two periods
   */
  async calculateCostVariance(
    recipeId: string,
    organizationId: string,
    locationId?: string,
    currentPeriodDays: number = 7,
    previousPeriodDays: number = 7
  ): Promise<{
    currentAverage: Decimal;
    previousAverage: Decimal;
    variance: Decimal;
    variancePercentage: Decimal;
  }> {
    const now = new Date();
    const currentStart = new Date(now);
    currentStart.setDate(currentStart.getDate() - currentPeriodDays);
    
    const previousStart = new Date(currentStart);
    previousStart.setDate(previousStart.getDate() - previousPeriodDays);

    const [currentCosts, previousCosts] = await Promise.all([
      this.prisma.recipeCost.findMany({
        where: {
          recipeId,
          organizationId,
          ...(locationId && { locationId }),
          calculatedAt: { gte: currentStart, lt: now }
        }
      }),
      this.prisma.recipeCost.findMany({
        where: {
          recipeId,
          organizationId,
          ...(locationId && { locationId }),
          calculatedAt: { gte: previousStart, lt: currentStart }
        }
      })
    ]);

    const currentAverage = currentCosts.length > 0 
      ? currentCosts.reduce((sum, cost) => sum.add(cost.totalCost), new Decimal(0))
          .div(currentCosts.length)
      : new Decimal(0);

    const previousAverage = previousCosts.length > 0
      ? previousCosts.reduce((sum, cost) => sum.add(cost.totalCost), new Decimal(0))
          .div(previousCosts.length)
      : new Decimal(0);

    const variance = currentAverage.sub(previousAverage);
    const variancePercentage = previousAverage.gt(0) 
      ? variance.div(previousAverage).mul(100)
      : new Decimal(0);

    return {
      currentAverage,
      previousAverage,
      variance,
      variancePercentage
    };
  }
}

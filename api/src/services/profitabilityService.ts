import { PrismaClient } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { recipeRepository, locationRepository } from '@/repositories';
import { prisma } from '@/config/database';

export interface ProfitabilityAnalysis {
  recipeId: string;
  recipeName: string;
  locationId?: string;
  locationName?: string;
  period: {
    startDate: Date;
    endDate: Date;
  };
  metrics: {
    totalSales: Decimal;
    totalCost: Decimal;
    grossProfit: Decimal;
    grossMargin: Decimal;
    netProfit: Decimal;
    netMargin: Decimal;
    salesVolume: number;
    averageSellingPrice: Decimal;
    averageCost: Decimal;
    profitPerUnit: Decimal;
  };
  trends: {
    salesTrend: 'INCREASING' | 'DECREASING' | 'STABLE';
    costTrend: 'INCREASING' | 'DECREASING' | 'STABLE';
    marginTrend: 'INCREASING' | 'DECREASING' | 'STABLE';
  };
  recommendations: string[];
}

export interface RecipeProfitabilityComparison {
  recipes: {
    recipeId: string;
    recipeName: string;
    grossMargin: Decimal;
    netMargin: Decimal;
    salesVolume: number;
    totalProfit: Decimal;
    rank: number;
  }[];
  bestPerformer: {
    recipeId: string;
    recipeName: string;
    grossMargin: Decimal;
  };
  worstPerformer: {
    recipeId: string;
    recipeName: string;
    grossMargin: Decimal;
  };
}

export interface LocationProfitabilityAnalysis {
  locationId: string;
  locationName: string;
  totalSales: Decimal;
  totalCost: Decimal;
  grossProfit: Decimal;
  grossMargin: Decimal;
  recipeCount: number;
  topPerformingRecipes: {
    recipeId: string;
    recipeName: string;
    grossMargin: Decimal;
    salesVolume: number;
  }[];
}

export class ProfitabilityService {
  constructor(private prisma: PrismaClient = prisma) {}

  /**
   * Analyze profitability for a specific recipe
   */
  async analyzeRecipeProfitability(
    recipeId: string,
    organizationId: string,
    locationId?: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<ProfitabilityAnalysis | null> {
    // Use repository to find recipe
    const recipe = await recipeRepository.findById(recipeId);

    if (!recipe || recipe.organizationId !== organizationId) {
      return null;
    }

    // Verify location if specified
    if (locationId && recipe.locationId !== locationId) {
      return null;
    }

    // Set default date range if not provided
    const now = new Date();
    const defaultStartDate = startDate || new Date(now.getFullYear(), now.getMonth(), 1);
    const defaultEndDate = endDate || now;

    // Get sales data
    const salesRecords = await this.prisma.salesRecord.findMany({
      where: {
        recipeId,
        organizationId,
        ...(locationId && { locationId }),
        date: {
          gte: defaultStartDate,
          lte: defaultEndDate
        }
      }
    });

    // Get cost data
    const costRecords = await this.prisma.recipeCost.findMany({
      where: {
        recipeId,
        organizationId,
        ...(locationId && { locationId }),
        calculatedAt: {
          gte: defaultStartDate,
          lte: defaultEndDate
        }
      },
      orderBy: {
        calculatedAt: 'desc'
      }
    });

    if (salesRecords.length === 0) {
      return null;
    }

    // Calculate metrics
    const totalSales = salesRecords.reduce((sum, record) => sum.add(record.totalAmount), new Decimal(0));
    const salesVolume = salesRecords.reduce((sum, record) => sum + record.quantity, 0);
    const averageSellingPrice = salesVolume > 0 ? totalSales.div(salesVolume) : new Decimal(0);

    // Use the most recent cost calculation
    const latestCost = costRecords[0];
    const averageCost = latestCost ? latestCost.costPerServing : new Decimal(0);
    const totalCost = averageCost.mul(salesVolume);

    const grossProfit = totalSales.sub(totalCost);
    const grossMargin = totalSales.gt(0) ? grossProfit.div(totalSales).mul(100) : new Decimal(0);
    const netProfit = grossProfit; // Assuming no additional costs for now
    const netMargin = totalSales.gt(0) ? netProfit.div(totalSales).mul(100) : new Decimal(0);
    const profitPerUnit = salesVolume > 0 ? grossProfit.div(salesVolume) : new Decimal(0);

    // Calculate trends
    const trends = await this.calculateTrends(
      recipeId,
      organizationId,
      locationId,
      defaultStartDate,
      defaultEndDate
    );

    // Generate recommendations
    const recommendations = this.generateRecommendations({
      grossMargin,
      salesVolume,
      trends,
      averageSellingPrice,
      averageCost
    });

    return {
      recipeId,
      recipeName: recipe.name,
      locationId: recipe.locationId || undefined,
      locationName: recipe.location?.name,
      period: {
        startDate: defaultStartDate,
        endDate: defaultEndDate
      },
      metrics: {
        totalSales,
        totalCost,
        grossProfit,
        grossMargin,
        netProfit,
        netMargin,
        salesVolume,
        averageSellingPrice,
        averageCost,
        profitPerUnit
      },
      trends,
      recommendations
    };
  }

  /**
   * Compare profitability across multiple recipes
   */
  async compareRecipeProfitability(
    organizationId: string,
    locationId?: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<RecipeProfitabilityComparison> {
    const now = new Date();
    const defaultStartDate = startDate || new Date(now.getFullYear(), now.getMonth(), 1);
    const defaultEndDate = endDate || now;

    // Get all recipes for the organization/location using repository
    const recipes = await recipeRepository.findMany({
      organizationId,
      ...(locationId && { locationId }),
    });

    const recipeAnalyses = await Promise.all(
      recipes.map(async (recipe) => {
        const analysis = await this.analyzeRecipeProfitability(
          recipe.id,
          organizationId,
          locationId,
          defaultStartDate,
          defaultEndDate
        );
        return analysis ? { ...analysis, recipeId: recipe.id, recipeName: recipe.name } : null;
      })
    );

    const validAnalyses = recipeAnalyses.filter((analysis): analysis is NonNullable<typeof analysis> => analysis !== null);

    // Sort by gross margin
    const sortedRecipes = validAnalyses
      .map((analysis, index) => ({
        recipeId: analysis.recipeId,
        recipeName: analysis.recipeName,
        grossMargin: analysis.metrics.grossMargin,
        netMargin: analysis.metrics.netMargin,
        salesVolume: analysis.metrics.salesVolume,
        totalProfit: analysis.metrics.grossProfit,
        rank: index + 1
      }))
      .sort((a, b) => b.grossMargin.comparedTo(a.grossMargin));

    return {
      recipes: sortedRecipes,
      bestPerformer: {
        recipeId: sortedRecipes[0]?.recipeId || '',
        recipeName: sortedRecipes[0]?.recipeName || '',
        grossMargin: sortedRecipes[0]?.grossMargin || new Decimal(0)
      },
      worstPerformer: {
        recipeId: sortedRecipes[sortedRecipes.length - 1]?.recipeId || '',
        recipeName: sortedRecipes[sortedRecipes.length - 1]?.recipeName || '',
        grossMargin: sortedRecipes[sortedRecipes.length - 1]?.grossMargin || new Decimal(0)
      }
    };
  }

  /**
   * Analyze profitability by location
   */
  async analyzeLocationProfitability(
    organizationId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<LocationProfitabilityAnalysis[]> {
    const now = new Date();
    const defaultStartDate = startDate || new Date(now.getFullYear(), now.getMonth(), 1);
    const defaultEndDate = endDate || now;

    // Get all locations using repository
    const locations = await locationRepository.findMany({
      organizationId,
    });

    const locationAnalyses = await Promise.all(
      locations.map(async (location) => {
        // Get sales data for this location
        const salesRecords = await this.prisma.salesRecord.findMany({
          where: {
            locationId: location.id,
            organizationId,
            date: {
              gte: defaultStartDate,
              lte: defaultEndDate
            }
          },
          include: {
            recipe: true
          }
        });

        if (salesRecords.length === 0) {
          return null;
        }

        const totalSales = salesRecords.reduce((sum, record) => sum.add(record.totalAmount), new Decimal(0));

        // Get cost data for this location
        const recipeIds = [...new Set(salesRecords.map(r => r.recipeId))];
        const costRecords = await this.prisma.recipeCost.findMany({
          where: {
            recipeId: { in: recipeIds },
            organizationId,
            locationId: location.id,
            calculatedAt: {
              gte: defaultStartDate,
              lte: defaultEndDate
            }
          }
        });

        const totalCost = costRecords.reduce((sum, cost) => {
          const salesForRecipe = salesRecords.filter(s => s.recipeId === cost.recipeId);
          const totalQuantity = salesForRecipe.reduce((sum, s) => sum + s.quantity, 0);
          return sum.add(cost.costPerServing.mul(totalQuantity));
        }, new Decimal(0));

        const grossProfit = totalSales.sub(totalCost);
        const grossMargin = totalSales.gt(0) ? grossProfit.div(totalSales).mul(100) : new Decimal(0);

        // Get top performing recipes for this location
        const recipeProfits = new Map<string, { recipeId: string; recipeName: string; grossMargin: Decimal; salesVolume: number }>();
        
        for (const salesRecord of salesRecords) {
          const costRecord = costRecords.find(c => c.recipeId === salesRecord.recipeId);
          if (costRecord) {
            const recipeCost = costRecord.costPerServing.mul(salesRecord.quantity);
            const recipeProfit = salesRecord.totalAmount.sub(recipeCost);
            const recipeMargin = salesRecord.totalAmount.gt(0) ? recipeProfit.div(salesRecord.totalAmount).mul(100) : new Decimal(0);

            const existing = recipeProfits.get(salesRecord.recipeId);
            if (existing) {
              existing.grossMargin = existing.grossMargin.add(recipeMargin).div(2); // Average margin
              existing.salesVolume += salesRecord.quantity;
            } else {
              recipeProfits.set(salesRecord.recipeId, {
                recipeId: salesRecord.recipeId,
                recipeName: salesRecord.recipe.name,
                grossMargin: recipeMargin,
                salesVolume: salesRecord.quantity
              });
            }
          }
        }

        const topPerformingRecipes = Array.from(recipeProfits.values())
          .sort((a, b) => b.grossMargin.comparedTo(a.grossMargin))
          .slice(0, 5);

        return {
          locationId: location.id,
          locationName: location.name,
          totalSales,
          totalCost,
          grossProfit,
          grossMargin,
          recipeCount: recipeIds.length,
          topPerformingRecipes
        };
      })
    );

    return locationAnalyses.filter((analysis): analysis is NonNullable<typeof analysis> => analysis !== null);
  }

  /**
   * Calculate trends for a recipe
   */
  private async calculateTrends(
    recipeId: string,
    organizationId: string,
    locationId: string | undefined,
    startDate: Date,
    endDate: Date
  ): Promise<{
    salesTrend: 'INCREASING' | 'DECREASING' | 'STABLE';
    costTrend: 'INCREASING' | 'DECREASING' | 'STABLE';
    marginTrend: 'INCREASING' | 'DECREASING' | 'STABLE';
  }> {
    const midDate = new Date(startDate.getTime() + (endDate.getTime() - startDate.getTime()) / 2);

    // Get sales data for first and second half
    const [firstHalfSales, secondHalfSales] = await Promise.all([
      this.prisma.salesRecord.findMany({
        where: {
          recipeId,
          organizationId,
          ...(locationId && { locationId }),
          date: { gte: startDate, lt: midDate }
        }
      }),
      this.prisma.salesRecord.findMany({
        where: {
          recipeId,
          organizationId,
          ...(locationId && { locationId }),
          date: { gte: midDate, lte: endDate }
        }
      })
    ]);

    const firstHalfTotal = firstHalfSales.reduce((sum, record) => sum.add(record.totalAmount), new Decimal(0));
    const secondHalfTotal = secondHalfSales.reduce((sum, record) => sum.add(record.totalAmount), new Decimal(0));

    const salesTrend = this.determineTrend(firstHalfTotal, secondHalfTotal);

    // Get cost data for first and second half
    const [firstHalfCosts, secondHalfCosts] = await Promise.all([
      this.prisma.recipeCost.findMany({
        where: {
          recipeId,
          organizationId,
          ...(locationId && { locationId }),
          calculatedAt: { gte: startDate, lt: midDate }
        },
        orderBy: { calculatedAt: 'desc' },
        take: 1
      }),
      this.prisma.recipeCost.findMany({
        where: {
          recipeId,
          organizationId,
          ...(locationId && { locationId }),
          calculatedAt: { gte: midDate, lte: endDate }
        },
        orderBy: { calculatedAt: 'desc' },
        take: 1
      })
    ]);

    const firstHalfCost = firstHalfCosts[0]?.costPerServing || new Decimal(0);
    const secondHalfCost = secondHalfCosts[0]?.costPerServing || new Decimal(0);

    const costTrend = this.determineTrend(firstHalfCost, secondHalfCost);

    // Calculate margin trend
    const firstHalfMargin = firstHalfTotal.gt(0) 
      ? firstHalfTotal.sub(firstHalfCost.mul(firstHalfSales.reduce((sum, r) => sum + r.quantity, 0))).div(firstHalfTotal).mul(100)
      : new Decimal(0);
    
    const secondHalfMargin = secondHalfTotal.gt(0)
      ? secondHalfTotal.sub(secondHalfCost.mul(secondHalfSales.reduce((sum, r) => sum + r.quantity, 0))).div(secondHalfTotal).mul(100)
      : new Decimal(0);

    const marginTrend = this.determineTrend(firstHalfMargin, secondHalfMargin);

    return {
      salesTrend,
      costTrend,
      marginTrend
    };
  }

  /**
   * Determine trend direction between two values
   */
  private determineTrend(first: Decimal, second: Decimal): 'INCREASING' | 'DECREASING' | 'STABLE' {
    const change = second.sub(first);
    const threshold = first.mul(0.05); // 5% threshold for stability

    if (change.gt(threshold)) {
      return 'INCREASING';
    } else if (change.lt(threshold.neg())) {
      return 'DECREASING';
    } else {
      return 'STABLE';
    }
  }

  /**
   * Generate recommendations based on analysis
   */
  private generateRecommendations(data: {
    grossMargin: Decimal;
    salesVolume: number;
    trends: any;
    averageSellingPrice: Decimal;
    averageCost: Decimal;
  }): string[] {
    const recommendations: string[] = [];

    if (data.grossMargin.lt(20)) {
      recommendations.push('Consider increasing selling price or reducing ingredient costs to improve margins');
    }

    if (data.salesVolume < 10) {
      recommendations.push('Low sales volume - consider marketing or menu placement improvements');
    }

    if (data.trends.salesTrend === 'DECREASING') {
      recommendations.push('Sales are declining - investigate market demand and competition');
    }

    if (data.trends.costTrend === 'INCREASING') {
      recommendations.push('Costs are increasing - review supplier prices and consider alternatives');
    }

    if (data.trends.marginTrend === 'DECREASING') {
      recommendations.push('Margins are declining - urgent review of pricing and cost management needed');
    }

    if (data.grossMargin.gt(40) && data.salesVolume > 50) {
      recommendations.push('High-performing recipe - consider expanding production or featuring prominently');
    }

    return recommendations;
  }
}

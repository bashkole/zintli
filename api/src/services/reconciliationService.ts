import { PrismaClient } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { locationRepository, recipeRepository } from '@/repositories';
import { prisma } from '@/config/database';

export interface StockReconciliationResult {
  locationId: string;
  locationName: string;
  reconciliationDate: Date;
  totalProducts: number;
  reconciledProducts: number;
  discrepancies: StockDiscrepancy[];
  summary: {
    totalVariance: Decimal;
    totalVarianceValue: Decimal;
    averageVariancePercentage: Decimal;
    criticalDiscrepancies: number;
  };
}

export interface StockDiscrepancy {
  productId: string;
  productName: string;
  expectedQuantity: Decimal;
  actualQuantity: Decimal;
  variance: Decimal;
  variancePercentage: Decimal;
  varianceValue: Decimal;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  possibleCauses: string[];
  recommendations: string[];
}

export interface ReconciliationReport {
  locationId: string;
  locationName: string;
  period: {
    startDate: Date;
    endDate: Date;
  };
  results: StockReconciliationResult[];
  trends: {
    totalDiscrepancies: number;
    averageVariance: Decimal;
    improvementTrend: 'IMPROVING' | 'DECLINING' | 'STABLE';
  };
}

export class ReconciliationService {
  constructor(private prisma: PrismaClient = prisma) {}

  /**
   * Perform stock reconciliation for a location
   */
  async reconcileStock(
    locationId: string,
    organizationId: string,
    reconciliationDate: Date = new Date()
  ): Promise<StockReconciliationResult> {
    // Use repository to find location
    const location = await locationRepository.findById(locationId);

    if (!location || location.organizationId !== organizationId) {
      throw new Error('Location not found');
    }

    // Get all products used in recipes at this location using repository
    const recipes = await recipeRepository.findMany({
      locationId,
      organizationId,
    });

    // Get recipe costs separately (using Prisma directly for now - RecipeCost repository not created yet)
    const recipeIds = recipes.map(r => r.id);
    const recipeCosts = await this.prisma.recipeCost.findMany({
      where: {
        recipeId: { in: recipeIds },
        locationId,
        calculatedAt: {
          gte: new Date(reconciliationDate.getTime() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
        }
      },
      orderBy: {
        calculatedAt: 'desc'
      },
      distinct: ['recipeId'],
      take: 1
    });

    // Extract unique products from recipe ingredients
    const productIds = new Set<string>();
    const productUsage = new Map<string, { quantity: number; unit: string }>();

    for (const recipe of recipes) {
      const ingredients = recipe.ingredients as any[];
      for (const ingredient of ingredients) {
        productIds.add(ingredient.productId);
        const existing = productUsage.get(ingredient.productId);
        if (existing) {
          existing.quantity += ingredient.quantity;
        } else {
          productUsage.set(ingredient.productId, {
            quantity: ingredient.quantity,
            unit: ingredient.unit
          });
        }
      }
    }

    // Get actual stock levels from stock records
    const stockRecords = await this.prisma.stockRecord.findMany({
      where: {
        locationId,
        organizationId,
        date: {
          gte: new Date(reconciliationDate.getTime() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
        }
      },
      include: {
        product: true
      },
      orderBy: {
        date: 'desc'
      }
    });

    // Group stock records by product (get latest)
    const latestStock = new Map<string, { quantity: Decimal; unit: string; date: Date }>();
    for (const record of stockRecords) {
      if (!latestStock.has(record.productId)) {
        latestStock.set(record.productId, {
          quantity: record.quantity,
          unit: record.unit,
          date: record.date
        });
      }
    }

    // Calculate expected quantities based on sales
    const salesRecords = await this.prisma.salesRecord.findMany({
      where: {
        locationId,
        organizationId,
        date: {
          gte: new Date(reconciliationDate.getTime() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
        }
      },
      include: {
        recipe: true
      }
    });

    const expectedUsage = this.calculateExpectedUsage(salesRecords, recipes);

    // Compare expected vs actual
    const discrepancies: StockDiscrepancy[] = [];
    let totalVariance = new Decimal(0);
    let totalVarianceValue = new Decimal(0);
    let criticalDiscrepancies = 0;

    for (const productId of productIds) {
      const product = await this.prisma.product.findFirst({
        where: { id: productId, organizationId }
      });

      if (!product) continue;

      const expected = expectedUsage.get(productId) || new Decimal(0);
      const actual = latestStock.get(productId)?.quantity || new Decimal(0);
      const variance = actual.sub(expected);
      const variancePercentage = expected.gt(0) ? variance.div(expected).mul(100) : new Decimal(0);

      // Get current product price for value calculation
      const currentPrice = await this.getCurrentProductPrice(productId, organizationId);
      const varianceValue = variance.mul(currentPrice);

      const severity = this.determineSeverity(variancePercentage, variance);
      if (severity === 'CRITICAL') criticalDiscrepancies++;

      const discrepancy: StockDiscrepancy = {
        productId,
        productName: product.name,
        expectedQuantity: expected,
        actualQuantity: actual,
        variance,
        variancePercentage,
        varianceValue,
        severity,
        possibleCauses: this.identifyPossibleCauses(variance, expected, actual),
        recommendations: this.generateRecommendations(variance, severity, product.name)
      };

      discrepancies.push(discrepancy);
      totalVariance = totalVariance.add(variance.abs());
      totalVarianceValue = totalVarianceValue.add(varianceValue.abs());
    }

    const averageVariancePercentage = discrepancies.length > 0
      ? discrepancies.reduce((sum, d) => sum.add(d.variancePercentage.abs()), new Decimal(0))
          .div(discrepancies.length)
      : new Decimal(0);

    return {
      locationId,
      locationName: location.name,
      reconciliationDate,
      totalProducts: productIds.size,
      reconciledProducts: discrepancies.length,
      discrepancies,
      summary: {
        totalVariance,
        totalVarianceValue,
        averageVariancePercentage,
        criticalDiscrepancies
      }
    };
  }

  /**
   * Calculate expected product usage based on sales
   */
  private calculateExpectedUsage(salesRecords: any[], recipes: any[]): Map<string, Decimal> {
    const expectedUsage = new Map<string, Decimal>();

    for (const salesRecord of salesRecords) {
      const recipe = recipes.find(r => r.id === salesRecord.recipeId);
      if (!recipe) continue;

      const ingredients = recipe.ingredients as any[];
      for (const ingredient of ingredients) {
        const usagePerServing = new Decimal(ingredient.quantity);
        const totalUsage = usagePerServing.mul(salesRecord.quantity);

        const existing = expectedUsage.get(ingredient.productId) || new Decimal(0);
        expectedUsage.set(ingredient.productId, existing.add(totalUsage));
      }
    }

    return expectedUsage;
  }

  /**
   * Get current product price
   */
  private async getCurrentProductPrice(productId: string, organizationId: string): Promise<Decimal> {
    const supplierPrice = await this.prisma.supplierPrice.findFirst({
      where: {
        productId,
        organizationId,
        isActive: true,
        effectiveDate: { lte: new Date() },
        OR: [
          { endDate: null },
          { endDate: { gte: new Date() } }
        ]
      },
      orderBy: {
        price: 'asc'
      }
    });

    return supplierPrice?.price || new Decimal(0);
  }

  /**
   * Determine severity of discrepancy
   */
  private determineSeverity(variancePercentage: Decimal, variance: Decimal): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
    const absPercentage = variancePercentage.abs();
    const absVariance = variance.abs();

    if (absPercentage.gt(50) || absVariance.gt(100)) {
      return 'CRITICAL';
    } else if (absPercentage.gt(25) || absVariance.gt(50)) {
      return 'HIGH';
    } else if (absPercentage.gt(10) || absVariance.gt(20)) {
      return 'MEDIUM';
    } else {
      return 'LOW';
    }
  }

  /**
   * Identify possible causes of discrepancy
   */
  private identifyPossibleCauses(variance: Decimal, expected: Decimal, actual: Decimal): string[] {
    const causes: string[] = [];

    if (variance.gt(0)) {
      // More stock than expected
      causes.push('Over-ordering or over-delivery');
      causes.push('Incorrect sales recording');
      causes.push('Waste/spoilage not recorded');
      causes.push('Theft or unauthorized use');
    } else if (variance.lt(0)) {
      // Less stock than expected
      causes.push('Under-ordering or delivery shortfall');
      causes.push('Waste/spoilage not recorded');
      causes.push('Theft or unauthorized use');
      causes.push('Incorrect inventory counting');
      causes.push('Product substitution in recipes');
    }

    if (expected.eq(0) && actual.gt(0)) {
      causes.push('Product not used in any recipes');
      causes.push('Obsolete inventory');
    }

    return causes;
  }

  /**
   * Generate recommendations for discrepancy
   */
  private generateRecommendations(variance: Decimal, severity: string, productName: string): string[] {
    const recommendations: string[] = [];

    if (severity === 'CRITICAL' || severity === 'HIGH') {
      recommendations.push(`Immediate investigation required for ${productName}`);
      recommendations.push('Review recent deliveries and usage patterns');
    }

    if (variance.gt(0)) {
      recommendations.push('Consider reducing future orders');
      recommendations.push('Review if product is being used as expected');
    } else if (variance.lt(0)) {
      recommendations.push('Consider increasing future orders');
      recommendations.push('Check for waste or spoilage issues');
    }

    if (severity === 'MEDIUM' || severity === 'HIGH') {
      recommendations.push('Implement more frequent stock checks');
      recommendations.push('Review inventory management procedures');
    }

    return recommendations;
  }

  /**
   * Generate reconciliation report for multiple locations
   */
  async generateReconciliationReport(
    organizationId: string,
    startDate: Date,
    endDate: Date
  ): Promise<ReconciliationReport[]> {
    const locations = await this.prisma.location.findMany({
      where: { organizationId }
    });

    const results = await Promise.all(
      locations.map(async (location) => {
        const reconciliation = await this.reconcileStock(location.id, organizationId, endDate);
        return reconciliation;
      })
    );

    // Calculate trends
    const totalDiscrepancies = results.reduce((sum, r) => sum + r.discrepancies.length, 0);
    const averageVariance = results.length > 0
      ? results.reduce((sum, r) => sum.add(r.summary.averageVariancePercentage), new Decimal(0))
          .div(results.length)
      : new Decimal(0);

    // Determine improvement trend (simplified - would need historical data for accurate trend)
    const improvementTrend: 'IMPROVING' | 'DECLINING' | 'STABLE' = 'STABLE';

    return results.map(result => ({
      locationId: result.locationId,
      locationName: result.locationName,
      period: { startDate, endDate },
      results: [result],
      trends: {
        totalDiscrepancies,
        averageVariance,
        improvementTrend
      }
    }));
  }

  /**
   * Get reconciliation history for a location
   */
  async getReconciliationHistory(
    locationId: string,
    organizationId: string,
    days: number = 30
  ): Promise<StockReconciliationResult[]> {
    const since = new Date();
    since.setDate(since.getDate() - days);

    // This would typically be stored in a separate reconciliation history table
    // For now, we'll simulate by running reconciliation for different dates
    const results: StockReconciliationResult[] = [];
    
    for (let i = 0; i < days; i += 7) { // Weekly reconciliations
      const date = new Date(since);
      date.setDate(date.getDate() + i);
      
      try {
        const result = await this.reconcileStock(locationId, organizationId, date);
        results.push(result);
      } catch (error) {
        console.error(`Failed to reconcile for ${date}:`, error);
      }
    }

    return results;
  }

  /**
   * Export reconciliation data to CSV
   */
  async exportReconciliationToCSV(
    reconciliationResult: StockReconciliationResult
  ): Promise<string> {
    const headers = [
      'Product ID',
      'Product Name',
      'Expected Quantity',
      'Actual Quantity',
      'Variance',
      'Variance Percentage',
      'Variance Value',
      'Severity',
      'Possible Causes',
      'Recommendations'
    ];

    const rows = reconciliationResult.discrepancies.map(d => [
      d.productId,
      d.productName,
      d.expectedQuantity.toString(),
      d.actualQuantity.toString(),
      d.variance.toString(),
      d.variancePercentage.toString(),
      d.varianceValue.toString(),
      d.severity,
      d.possibleCauses.join('; '),
      d.recommendations.join('; ')
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n');

    return csvContent;
  }
}

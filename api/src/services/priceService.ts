import { PrismaClient } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { productRepository, supplierRepository } from '@/repositories';
import { prisma } from '@/config/database';

export interface PriceChangeData {
  supplierId: string;
  productId: string;
  oldPrice: Decimal;
  newPrice: Decimal;
  changeType: 'INCREASE' | 'DECREASE' | 'TEMPORARY' | 'PERMANENT';
  effectiveDate: Date;
  reason?: string;
  approvedBy?: string;
  organizationId: string;
}

export interface PriceComparison {
  productId: string;
  productName: string;
  suppliers: {
    supplierId: string;
    supplierName: string;
    price: Decimal;
    unit: string;
    effectiveDate: Date;
    isActive: boolean;
  }[];
  bestPrice: {
    supplierId: string;
    supplierName: string;
    price: Decimal;
    savings: Decimal;
  };
}

export interface PriceTrend {
  productId: string;
  productName: string;
  supplierId: string;
  supplierName: string;
  prices: {
    date: Date;
    price: Decimal;
    changeType?: 'INCREASE' | 'DECREASE' | 'TEMPORARY' | 'PERMANENT';
  }[];
  averagePrice: Decimal;
  priceVolatility: Decimal;
  trend: 'INCREASING' | 'DECREASING' | 'STABLE';
}

export class PriceService {
  constructor(private prisma: PrismaClient = prisma) {}

  /**
   * Update supplier price and track the change
   */
  async updateSupplierPrice(
    supplierId: string,
    productId: string,
    newPrice: Decimal,
    unit: string,
    effectiveDate: Date,
    organizationId: string,
    reason?: string,
    approvedBy?: string
  ): Promise<void> {
    // Get current active price
    const currentPrice = await this.prisma.supplierPrice.findFirst({
      where: {
        supplierId,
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
        effectiveDate: 'desc'
      }
    });

    // End the current price if it exists
    if (currentPrice) {
      await this.prisma.supplierPrice.update({
        where: { id: currentPrice.id },
        data: {
          endDate: new Date(effectiveDate.getTime() - 1),
          isActive: false
        }
      });

      // Record price change
      const changeType = newPrice.gt(currentPrice.price) ? 'INCREASE' : 'DECREASE';
      await this.recordPriceChange({
        supplierId,
        productId,
        oldPrice: currentPrice.price,
        newPrice,
        changeType,
        effectiveDate,
        reason,
        approvedBy,
        organizationId
      });
    }

    // Create new price record
    await this.prisma.supplierPrice.create({
      data: {
        supplierId,
        productId,
        price: newPrice,
        unit,
        effectiveDate,
        organizationId,
        isActive: true
      }
    });
  }

  /**
   * Record a price change in the system
   */
  private async recordPriceChange(data: PriceChangeData): Promise<void> {
    await this.prisma.priceChange.create({
      data: {
        supplierId: data.supplierId,
        productId: data.productId,
        oldPrice: data.oldPrice,
        newPrice: data.newPrice,
        changeType: data.changeType,
        effectiveDate: data.effectiveDate,
        reason: data.reason,
        approvedBy: data.approvedBy,
        organizationId: data.organizationId
      }
    });
  }

  /**
   * Get current prices for all suppliers of a product
   */
  async getProductPriceComparison(
    productId: string,
    organizationId: string,
    locationId?: string
  ): Promise<PriceComparison | null> {
    // Use repository to find product
    const product = await productRepository.findById(productId);
    
    if (!product || product.organizationId !== organizationId) {
      return null;
    }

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

    // If location-specific prices are requested
    if (locationId) {
      whereClause.supplier = {
        accounts: {
          some: {
            locationId
          }
        }
      };
    }

    const prices = await this.prisma.supplierPrice.findMany({
      where: whereClause,
      include: {
        supplier: true
      },
      orderBy: {
        price: 'asc'
      }
    });

    if (prices.length === 0) {
      return null;
    }

    const suppliers = prices.map(price => ({
      supplierId: price.supplierId,
      supplierName: price.supplier.name,
      price: price.price,
      unit: price.unit,
      effectiveDate: price.effectiveDate,
      isActive: price.isActive
    }));

    const bestPrice = suppliers[0];
    const worstPrice = suppliers[suppliers.length - 1];
    const savings = worstPrice.price.sub(bestPrice.price);

    return {
      productId,
      productName: product.name,
      suppliers,
      bestPrice: {
        supplierId: bestPrice.supplierId,
        supplierName: bestPrice.supplierName,
        price: bestPrice.price,
        savings
      }
    };
  }

  /**
   * Get price trend for a product from a specific supplier
   */
  async getProductPriceTrend(
    productId: string,
    supplierId: string,
    organizationId: string,
    days: number = 90
  ): Promise<PriceTrend | null> {
    // Use repositories to find product and supplier
    const product = await productRepository.findById(productId);
    const supplier = await supplierRepository.findById(supplierId);

    if (!product || product.organizationId !== organizationId || 
        !supplier || supplier.organizationId !== organizationId) {
      return null;
    }

    const since = new Date();
    since.setDate(since.getDate() - days);

    const prices = await this.prisma.supplierPrice.findMany({
      where: {
        productId,
        supplierId,
        organizationId,
        effectiveDate: { gte: since }
      },
      orderBy: {
        effectiveDate: 'asc'
      }
    });

    const priceChanges = await this.prisma.priceChange.findMany({
      where: {
        productId,
        supplierId,
        organizationId,
        effectiveDate: { gte: since }
      },
      orderBy: {
        effectiveDate: 'asc'
      }
    });

    const priceData = prices.map(price => {
      const change = priceChanges.find(pc => 
        pc.effectiveDate.getTime() === price.effectiveDate.getTime()
      );
      
      return {
        date: price.effectiveDate,
        price: price.price,
        changeType: change?.changeType
      };
    });

    // Calculate statistics
    const priceValues = priceData.map(p => p.price);
    const averagePrice = priceValues.reduce((sum, price) => sum.add(price), new Decimal(0))
      .div(priceValues.length);

    // Calculate volatility (standard deviation)
    const variance = priceValues.reduce((sum, price) => {
      const diff = price.sub(averagePrice);
      return sum.add(diff.mul(diff));
    }, new Decimal(0)).div(priceValues.length);
    
    const priceVolatility = variance.sqrt();

    // Determine trend
    let trend: 'INCREASING' | 'DECREASING' | 'STABLE' = 'STABLE';
    if (priceData.length >= 2) {
      const firstPrice = priceData[0].price;
      const lastPrice = priceData[priceData.length - 1].price;
      const change = lastPrice.sub(firstPrice);
      
      if (change.gt(0)) {
        trend = 'INCREASING';
      } else if (change.lt(0)) {
        trend = 'DECREASING';
      }
    }

    return {
      productId,
      productName: product.name,
      supplierId,
      supplierName: supplier.name,
      prices: priceData,
      averagePrice,
      priceVolatility,
      trend
    };
  }

  /**
   * Get all price changes for a supplier within a date range
   */
  async getSupplierPriceChanges(
    supplierId: string,
    organizationId: string,
    startDate: Date,
    endDate: Date
  ): Promise<any[]> {
    return await this.prisma.priceChange.findMany({
      where: {
        supplierId,
        organizationId,
        effectiveDate: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        product: true,
        supplier: true
      },
      orderBy: {
        effectiveDate: 'desc'
      }
    });
  }

  /**
   * Get price performance analytics for a supplier
   */
  async getSupplierPricePerformance(
    supplierId: string,
    organizationId: string,
    days: number = 30
  ): Promise<{
    supplierId: string;
    supplierName: string;
    totalPriceChanges: number;
    averagePriceIncrease: Decimal;
    averagePriceDecrease: Decimal;
    mostVolatileProducts: {
      productId: string;
      productName: string;
      volatility: Decimal;
    }[];
    priceStabilityScore: Decimal;
  }> {
    // Use repository to find supplier
    const supplier = await supplierRepository.findById(supplierId);
    
    if (!supplier || supplier.organizationId !== organizationId) {
      throw new Error('Supplier not found');
    }

    const since = new Date();
    since.setDate(since.getDate() - days);

    const priceChanges = await this.prisma.priceChange.findMany({
      where: {
        supplierId,
        organizationId,
        effectiveDate: { gte: since }
      },
      include: {
        product: true
      }
    });

    const increases = priceChanges.filter(pc => pc.changeType === 'INCREASE');
    const decreases = priceChanges.filter(pc => pc.changeType === 'DECREASE');

    const averageIncrease = increases.length > 0
      ? increases.reduce((sum, pc) => sum.add(pc.newPrice.sub(pc.oldPrice)), new Decimal(0))
          .div(increases.length)
      : new Decimal(0);

    const averageDecrease = decreases.length > 0
      ? decreases.reduce((sum, pc) => sum.add(pc.oldPrice.sub(pc.newPrice)), new Decimal(0))
          .div(decreases.length)
      : new Decimal(0);

    // Calculate volatility per product
    const productVolatility = new Map<string, { productId: string; productName: string; volatility: Decimal }>();
    
    for (const change of priceChanges) {
      const key = change.productId;
      if (!productVolatility.has(key)) {
        productVolatility.set(key, {
          productId: change.productId,
          productName: change.product.name,
          volatility: new Decimal(0)
        });
      }
    }

    // Calculate volatility for each product
    for (const [productId, data] of productVolatility) {
      const productChanges = priceChanges.filter(pc => pc.productId === productId);
      if (productChanges.length > 1) {
        const prices = productChanges.map(pc => pc.newPrice);
        const avgPrice = prices.reduce((sum, price) => sum.add(price), new Decimal(0))
          .div(prices.length);
        
        const variance = prices.reduce((sum, price) => {
          const diff = price.sub(avgPrice);
          return sum.add(diff.mul(diff));
        }, new Decimal(0)).div(prices.length);
        
        data.volatility = variance.sqrt();
      }
    }

    const mostVolatileProducts = Array.from(productVolatility.values())
      .sort((a, b) => b.volatility.comparedTo(a.volatility))
      .slice(0, 5);

    // Calculate price stability score (0-100, higher is more stable)
    const totalChanges = priceChanges.length;
    const stabilityScore = totalChanges === 0 
      ? new Decimal(100)
      : new Decimal(100).sub(new Decimal(totalChanges).div(days).mul(100));

    return {
      supplierId,
      supplierName: supplier.name,
      totalPriceChanges: totalChanges,
      averagePriceIncrease: averageIncrease,
      averagePriceDecrease: averageDecrease,
      mostVolatileProducts,
      priceStabilityScore: stabilityScore.max(0).min(100)
    };
  }

  /**
   * Check for price alerts and create them if thresholds are breached
   */
  async checkPriceAlerts(
    productId: string,
    supplierId: string,
    newPrice: Decimal,
    organizationId: string
  ): Promise<void> {
    // Get existing alerts for this product/supplier
    const alerts = await this.prisma.priceAlert.findMany({
      where: {
        productId,
        supplierId,
        organizationId,
        isActive: true
      }
    });

    for (const alert of alerts) {
      let shouldTrigger = false;
      let alertType: 'PRICE_INCREASE' | 'PRICE_DECREASE' | 'COST_THRESHOLD' | 'PROFIT_MARGIN' | 'STOCK_VARIANCE' = 'COST_THRESHOLD';

      switch (alert.alertType) {
        case 'PRICE_INCREASE':
          shouldTrigger = newPrice.gt(alert.threshold);
          break;
        case 'PRICE_DECREASE':
          shouldTrigger = newPrice.lt(alert.threshold);
          break;
        case 'COST_THRESHOLD':
          shouldTrigger = newPrice.gt(alert.threshold);
          break;
        default:
          continue;
      }

      if (shouldTrigger) {
        await this.prisma.priceAlert.update({
          where: { id: alert.id },
          data: {
            currentPrice: newPrice,
            triggeredAt: new Date(),
            isActive: false
          }
        });
      }
    }
  }
}

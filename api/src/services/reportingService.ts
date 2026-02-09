import { PrismaClient, OrderStatus, DeliveryStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import * as ExcelJS from 'exceljs';
import * as PDFDocument from 'pdfkit';
import * as fs from 'fs';
import * as path from 'path';
import { locationRepository } from '@/repositories';
import { prisma } from '@/config/database';

export interface ReportGenerationOptions {
  format: 'PDF' | 'EXCEL' | 'CSV';
  includeCharts?: boolean;
  includeDetails?: boolean;
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
  locationIds?: string[];
  reportTypes?: string[];
}

export interface CostReportData {
  reportId: string;
  name: string;
  type: string;
  period: string;
  locationId?: string;
  locationName?: string;
  generatedAt: Date;
  data: any;
  filePath?: string;
  fileFormat?: string;
}

export class ReportingService {
  constructor(private prisma: PrismaClient = prisma) {}

  private decimalToNumber(value: Decimal | number | null | undefined): number {
    if (value === null || value === undefined) {
      return 0;
    }

    if (value instanceof Decimal) {
      return Number(value.toFixed(2));
    }

    if (typeof value === 'number') {
      return Number(value.toFixed(2));
    }

    return Number(value);
  }

  private createCostBreakdown(amount: Decimal | number) {
    const numericAmount = this.decimalToNumber(amount);

    return {
      grossCost: numericAmount,
      netCost: numericAmount,
      taxAmount: 0,
      taxRate: 0,
    };
  }

  private createCostBreakdownWithValue(amount: Decimal | number) {
    const breakdown = this.createCostBreakdown(amount);

    return {
      value: breakdown.netCost,
      ...breakdown,
    };
  }

  async getCostSummary(
    organizationId: string,
    startDate: Date,
    endDate: Date,
    locationId?: string
  ): Promise<any> {
    const [costData, ordersCount, location] = await Promise.all([
      this.getCostDataForPeriod(organizationId, startDate, endDate, locationId),
      this.prisma.order.count({
        where: {
          organizationId,
          status: OrderStatus.DELIVERED,
          ...(locationId && { locationId }),
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
        },
      }),
      locationId
        ? locationRepository.findById(locationId).then(loc => loc ? { name: loc.name } : null)
        : Promise.resolve(null),
    ]);

    const averageOrderValue = ordersCount > 0
      ? costData.totalSales.div(ordersCount)
      : new Decimal(0);

    return {
      periodStart: startDate.toISOString(),
      periodEnd: endDate.toISOString(),
      siteId: locationId,
      siteName: location?.name,
      totalRevenue: this.createCostBreakdownWithValue(costData.totalSales),
      totalCosts: this.createCostBreakdown(costData.totalCost),
      profitMargin: {
        gross: this.decimalToNumber(costData.grossMargin),
        net: this.decimalToNumber(costData.grossMargin),
      },
      orders: ordersCount,
      averageOrderValue: this.createCostBreakdownWithValue(averageOrderValue),
    };
  }

  async getExpenseAnalytics(
    organizationId: string,
    startDate: Date,
    endDate: Date,
    filters: { locationId?: string; supplierId?: string } = {}
  ): Promise<any> {
    const { locationId, supplierId } = filters;

    const invoices = await this.prisma.invoice.findMany({
      where: {
        organizationId,
        ...(locationId && { locationId }),
        ...(supplierId && { supplierId }),
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        supplier: true,
        creditNotes: true,
      },
    });

    const totalSpend = invoices.reduce(
      (sum, invoice) => sum.add(invoice.totalAmount),
      new Decimal(0)
    );

    const totalCredits = invoices.reduce((sum, invoice) => {
      const invoiceCredits = invoice.creditNotes.reduce(
        (creditSum, credit) => creditSum.add(credit.amount),
        new Decimal(0)
      );
      return sum.add(invoiceCredits);
    }, new Decimal(0));

    const netSpend = totalSpend.sub(totalCredits);

    const categories = new Map<string, Decimal>();

    invoices.forEach((invoice) => {
      const key = invoice.supplier?.name ?? 'Unattributed';
      const current = categories.get(key) ?? new Decimal(0);

      const invoiceCredits = invoice.creditNotes.reduce(
        (creditSum, credit) => creditSum.add(credit.amount),
        new Decimal(0)
      );

      categories.set(key, current.add(invoice.totalAmount.sub(invoiceCredits)));
    });

    const netSpendNumber = this.decimalToNumber(netSpend);

    const categoryBreakdowns = Array.from(categories.entries())
      .map(([category, amount]) => {
        const spendNumber = this.decimalToNumber(amount);
        const percentage =
          netSpendNumber > 0 ? (spendNumber / netSpendNumber) * 100 : 0;

        return {
          category,
          spend: this.createCostBreakdown(amount),
          percentage: Number(percentage.toFixed(2)),
        };
      })
      .sort((a, b) => b.spend.grossCost - a.spend.grossCost);

    return {
      periodStart: startDate.toISOString(),
      periodEnd: endDate.toISOString(),
      siteId: locationId,
      supplierId,
      totalSpend: this.createCostBreakdown(netSpend),
      budgetAmount: null,
      varianceAmount: this.createCostBreakdownWithValue(new Decimal(0)),
      invoiceCount: invoices.length,
      categories: categoryBreakdowns,
    };
  }

  async getSupplierPerformance(
    organizationId: string,
    startDate: Date,
    endDate: Date,
    filters: { locationId?: string; supplierId?: string } = {}
  ): Promise<any[]> {
    const { locationId, supplierId } = filters;

    const [suppliers, orders, invoices, priceChanges] = await Promise.all([
      this.prisma.supplier.findMany({
        where: {
          organizationId,
          ...(supplierId && { id: supplierId }),
        },
        select: {
          id: true,
          name: true,
        },
      }),
      this.prisma.order.findMany({
        where: {
          organizationId,
          status: OrderStatus.DELIVERED,
          ...(supplierId && { supplierId }),
          ...(locationId && { locationId }),
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
        },
        select: {
          id: true,
          supplierId: true,
          expectedDate: true,
          createdAt: true,
          deliveries: {
            where: {
              status: DeliveryStatus.DELIVERED,
            },
            select: {
              deliveredAt: true,
            },
          },
        },
      }),
      this.prisma.invoice.findMany({
        where: {
          organizationId,
          ...(supplierId && { supplierId }),
          ...(locationId && { locationId }),
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
        },
        include: {
          creditNotes: true,
        },
      }),
      this.prisma.priceChange.findMany({
        where: {
          organizationId,
          ...(supplierId && { supplierId }),
          effectiveDate: {
            gte: startDate,
            lte: endDate,
          },
        },
      }),
    ]);

    const supplierLookup = new Map<string, { id: string; name: string }>();
    suppliers.forEach((supplier) => supplierLookup.set(supplier.id, supplier));

    type SupplierAggregate = {
      supplierId: string;
      supplierName: string;
      orders: typeof orders;
      invoices: typeof invoices;
      priceChanges: typeof priceChanges;
    };

    const aggregates = new Map<string, SupplierAggregate>();

    const ensureSupplier = (id: string): SupplierAggregate => {
      if (!aggregates.has(id)) {
        const supplier = supplierLookup.get(id);
        aggregates.set(id, {
          supplierId: id,
          supplierName: supplier?.name ?? 'Unknown Supplier',
          orders: [],
          invoices: [],
          priceChanges: [],
        });
      }
      return aggregates.get(id)!;
    };

    orders.forEach((order) => {
      const aggregate = ensureSupplier(order.supplierId);
      aggregate.orders.push(order);
    });

    invoices.forEach((invoice) => {
      const aggregate = ensureSupplier(invoice.supplierId);
      aggregate.invoices.push(invoice);
    });

    priceChanges.forEach((change) => {
      const aggregate = ensureSupplier(change.supplierId);
      aggregate.priceChanges.push(change);
    });

    return Array.from(aggregates.values())
      .map((aggregate) => {
        const totalInvoiceAmount = aggregate.invoices.reduce(
          (sum, invoice) => sum.add(invoice.totalAmount),
          new Decimal(0)
        );

        const totalCredits = aggregate.invoices.reduce((sum, invoice) => {
          const invoiceCredits = invoice.creditNotes.reduce(
            (creditSum, credit) => creditSum.add(credit.amount),
            new Decimal(0)
          );
          return sum.add(invoiceCredits);
        }, new Decimal(0));

        const netSpend = totalInvoiceAmount.sub(totalCredits);

        const totalOrders = aggregate.orders.length;
        const onTimeOrders = aggregate.orders.filter((order) => {
          if (!order.expectedDate) {
            return false;
          }

          const delivered = order.deliveries.find(
            (delivery) => delivery.deliveredAt
          );

          if (!delivered?.deliveredAt) {
            return false;
          }

          return delivered.deliveredAt <= order.expectedDate;
        }).length;

        const onTimeRate =
          totalOrders > 0 ? (onTimeOrders / totalOrders) * 100 : 0;

        const priceChangeCount = aggregate.priceChanges.length;
        const priceStabilityScore = Math.max(
          0,
          Number((10 - Math.min(priceChangeCount, 10)).toFixed(2))
        );

        const creditNoteCount = aggregate.invoices.reduce(
          (count, invoice) => count + invoice.creditNotes.length,
          0
        );

        const qualityRating = Math.max(
          0,
          Number((5 - Math.min(creditNoteCount, 5)).toFixed(2))
        );

        const averageOrderValue = totalOrders > 0
          ? netSpend.div(totalOrders)
          : new Decimal(0);

        return {
          supplierId: aggregate.supplierId,
          supplierName: aggregate.supplierName,
          periodStart: startDate.toISOString(),
          periodEnd: endDate.toISOString(),
          siteId: locationId,
          totalSpend: this.createCostBreakdown(netSpend),
          onTimeDeliveryRate: Number(onTimeRate.toFixed(2)),
          priceStabilityScore,
          qualityRating,
          totalOrders,
          averageOrderValue: this.createCostBreakdownWithValue(averageOrderValue),
        };
      })
      .sort((a, b) => b.totalSpend.grossCost - a.totalSpend.grossCost);
  }

  /**
   * Generate daily cost report
   */
  async generateDailyCostReport(
    organizationId: string,
    date: Date,
    locationId?: string,
    generatedBy: string,
    options: ReportGenerationOptions = { format: 'PDF' }
  ): Promise<CostReportData> {
    const reportName = `Daily Cost Report - ${date.toISOString().split('T')[0]}`;
    const period = date.toISOString().split('T')[0];

    // Get cost data for the day
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const costData = await this.getCostDataForPeriod(
      organizationId,
      startOfDay,
      endOfDay,
      locationId
    );

    const reportData = {
      summary: {
        totalCost: costData.totalCost,
        totalSales: costData.totalSales,
        grossProfit: costData.grossProfit,
        grossMargin: costData.grossMargin,
        recipeCount: costData.recipeCount,
        locationCount: costData.locationCount
      },
      recipes: costData.recipes,
      locations: costData.locations,
      trends: costData.trends
    };

    const report = await this.saveReport(
      reportName,
      'DAILY_COST',
      period,
      locationId,
      reportData,
      generatedBy,
      organizationId
    );

    // Generate file if requested
    if (options.format !== 'CSV') {
      const filePath = await this.generateReportFile(report, options);
      await this.updateReportFilePath(report.id, filePath, options.format);
    }

    return report;
  }

  /**
   * Generate weekly cost report
   */
  async generateWeeklyCostReport(
    organizationId: string,
    weekStartDate: Date,
    locationId?: string,
    generatedBy: string,
    options: ReportGenerationOptions = { format: 'PDF' }
  ): Promise<CostReportData> {
    const weekEndDate = new Date(weekStartDate);
    weekEndDate.setDate(weekEndDate.getDate() + 6);
    
    const reportName = `Weekly Cost Report - Week of ${weekStartDate.toISOString().split('T')[0]}`;
    const period = `${weekStartDate.toISOString().split('T')[0]} to ${weekEndDate.toISOString().split('T')[0]}`;

    const costData = await this.getCostDataForPeriod(
      organizationId,
      weekStartDate,
      weekEndDate,
      locationId
    );

    const reportData = {
      summary: {
        totalCost: costData.totalCost,
        totalSales: costData.totalSales,
        grossProfit: costData.grossProfit,
        grossMargin: costData.grossMargin,
        recipeCount: costData.recipeCount,
        locationCount: costData.locationCount,
        averageDailyCost: costData.totalCost.div(7),
        averageDailySales: costData.totalSales.div(7)
      },
      dailyBreakdown: await this.getDailyBreakdown(organizationId, weekStartDate, weekEndDate, locationId),
      recipes: costData.recipes,
      locations: costData.locations,
      trends: costData.trends
    };

    const report = await this.saveReport(
      reportName,
      'WEEKLY_COST',
      period,
      locationId,
      reportData,
      generatedBy,
      organizationId
    );

    if (options.format !== 'CSV') {
      const filePath = await this.generateReportFile(report, options);
      await this.updateReportFilePath(report.id, filePath, options.format);
    }

    return report;
  }

  /**
   * Generate monthly cost report
   */
  async generateMonthlyCostReport(
    organizationId: string,
    year: number,
    month: number,
    locationId?: string,
    generatedBy: string,
    options: ReportGenerationOptions = { format: 'PDF' }
  ): Promise<CostReportData> {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    
    const reportName = `Monthly Cost Report - ${year}-${month.toString().padStart(2, '0')}`;
    const period = `${year}-${month.toString().padStart(2, '0')}`;

    const costData = await this.getCostDataForPeriod(
      organizationId,
      startDate,
      endDate,
      locationId
    );

    const reportData = {
      summary: {
        totalCost: costData.totalCost,
        totalSales: costData.totalSales,
        grossProfit: costData.grossProfit,
        grossMargin: costData.grossMargin,
        recipeCount: costData.recipeCount,
        locationCount: costData.locationCount,
        averageDailyCost: costData.totalCost.div(endDate.getDate()),
        averageDailySales: costData.totalSales.div(endDate.getDate())
      },
      weeklyBreakdown: await this.getWeeklyBreakdown(organizationId, startDate, endDate, locationId),
      recipes: costData.recipes,
      locations: costData.locations,
      trends: costData.trends,
      comparisons: await this.getMonthlyComparisons(organizationId, year, month, locationId)
    };

    const report = await this.saveReport(
      reportName,
      'MONTHLY_COST',
      period,
      locationId,
      reportData,
      generatedBy,
      organizationId
    );

    if (options.format !== 'CSV') {
      const filePath = await this.generateReportFile(report, options);
      await this.updateReportFilePath(report.id, filePath, options.format);
    }

    return report;
  }

  /**
   * Generate profitability report
   */
  async generateProfitabilityReport(
    organizationId: string,
    startDate: Date,
    endDate: Date,
    locationId?: string,
    generatedBy: string,
    options: ReportGenerationOptions = { format: 'PDF' }
  ): Promise<CostReportData> {
    const reportName = `Profitability Report - ${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`;
    const period = `${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`;

    // Get profitability data
    const profitabilityData = await this.getProfitabilityData(
      organizationId,
      startDate,
      endDate,
      locationId
    );

    const report = await this.saveReport(
      reportName,
      'PROFITABILITY',
      period,
      locationId,
      profitabilityData,
      generatedBy,
      organizationId
    );

    if (options.format !== 'CSV') {
      const filePath = await this.generateReportFile(report, options);
      await this.updateReportFilePath(report.id, filePath, options.format);
    }

    return report;
  }

  /**
   * Get cost data for a specific period
   */
  private async getCostDataForPeriod(
    organizationId: string,
    startDate: Date,
    endDate: Date,
    locationId?: string
  ): Promise<any> {
    // Get sales data
    const salesRecords = await this.prisma.salesRecord.findMany({
      where: {
        organizationId,
        ...(locationId && { locationId }),
        date: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        recipe: true,
        location: true
      }
    });

    // Get cost data
    const costRecords = await this.prisma.recipeCost.findMany({
      where: {
        organizationId,
        ...(locationId && { locationId }),
        calculatedAt: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        recipe: true,
        location: true
      }
    });

    const totalSales = salesRecords.reduce((sum, record) => sum.add(record.totalAmount), new Decimal(0));
    const totalCost = costRecords.reduce((sum, cost) => {
      const salesForRecipe = salesRecords.filter(s => s.recipeId === cost.recipeId);
      const totalQuantity = salesForRecipe.reduce((sum, s) => sum + s.quantity, 0);
      return sum.add(cost.costPerServing.mul(totalQuantity));
    }, new Decimal(0));

    const grossProfit = totalSales.sub(totalCost);
    const grossMargin = totalSales.gt(0) ? grossProfit.div(totalSales).mul(100) : new Decimal(0);

    // Group by recipe
    const recipeData = new Map<string, any>();
    for (const salesRecord of salesRecords) {
      const costRecord = costRecords.find(c => c.recipeId === salesRecord.recipeId);
      if (costRecord) {
        const recipeCost = costRecord.costPerServing.mul(salesRecord.quantity);
        const recipeProfit = salesRecord.totalAmount.sub(recipeCost);
        const recipeMargin = salesRecord.totalAmount.gt(0) ? recipeProfit.div(salesRecord.totalAmount).mul(100) : new Decimal(0);

        const existing = recipeData.get(salesRecord.recipeId);
        if (existing) {
          existing.totalSales = existing.totalSales.add(salesRecord.totalAmount);
          existing.totalCost = existing.totalCost.add(recipeCost);
          existing.quantity += salesRecord.quantity;
        } else {
          recipeData.set(salesRecord.recipeId, {
            recipeId: salesRecord.recipeId,
            recipeName: salesRecord.recipe.name,
            totalSales: salesRecord.totalAmount,
            totalCost: recipeCost,
            quantity: salesRecord.quantity,
            grossMargin: recipeMargin
          });
        }
      }
    }

    // Group by location
    const locationData = new Map<string, any>();
    for (const salesRecord of salesRecords) {
      const existing = locationData.get(salesRecord.locationId);
      if (existing) {
        existing.totalSales = existing.totalSales.add(salesRecord.totalAmount);
        existing.quantity += salesRecord.quantity;
      } else {
        locationData.set(salesRecord.locationId, {
          locationId: salesRecord.locationId,
          locationName: salesRecord.location.name,
          totalSales: salesRecord.totalAmount,
          quantity: salesRecord.quantity
        });
      }
    }

    return {
      totalSales,
      totalCost,
      grossProfit,
      grossMargin,
      recipeCount: recipeData.size,
      locationCount: locationData.size,
      recipes: Array.from(recipeData.values()),
      locations: Array.from(locationData.values()),
      trends: await this.calculateTrends(organizationId, startDate, endDate, locationId)
    };
  }

  /**
   * Get daily breakdown for a period
   */
  private async getDailyBreakdown(
    organizationId: string,
    startDate: Date,
    endDate: Date,
    locationId?: string
  ): Promise<any[]> {
    const breakdown = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      const dayStart = new Date(currentDate);
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(currentDate);
      dayEnd.setHours(23, 59, 59, 999);

      const dayData = await this.getCostDataForPeriod(
        organizationId,
        dayStart,
        dayEnd,
        locationId
      );

      breakdown.push({
        date: currentDate.toISOString().split('T')[0],
        totalSales: dayData.totalSales,
        totalCost: dayData.totalCost,
        grossProfit: dayData.grossProfit,
        grossMargin: dayData.grossMargin
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return breakdown;
  }

  /**
   * Get weekly breakdown for a period
   */
  private async getWeeklyBreakdown(
    organizationId: string,
    startDate: Date,
    endDate: Date,
    locationId?: string
  ): Promise<any[]> {
    const breakdown = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      const weekEnd = new Date(currentDate);
      weekEnd.setDate(weekEnd.getDate() + 6);

      const weekData = await this.getCostDataForPeriod(
        organizationId,
        currentDate,
        weekEnd,
        locationId
      );

      breakdown.push({
        weekStart: currentDate.toISOString().split('T')[0],
        weekEnd: weekEnd.toISOString().split('T')[0],
        totalSales: weekData.totalSales,
        totalCost: weekData.totalCost,
        grossProfit: weekData.grossProfit,
        grossMargin: weekData.grossMargin
      });

      currentDate.setDate(currentDate.getDate() + 7);
    }

    return breakdown;
  }

  /**
   * Get monthly comparisons
   */
  private async getMonthlyComparisons(
    organizationId: string,
    year: number,
    month: number,
    locationId?: string
  ): Promise<any> {
    const currentMonth = new Date(year, month - 1, 1);
    const previousMonth = new Date(year, month - 2, 1);
    const previousYear = new Date(year - 1, month - 1, 1);

    const [currentData, previousMonthData, previousYearData] = await Promise.all([
      this.getCostDataForPeriod(organizationId, currentMonth, new Date(year, month, 0), locationId),
      this.getCostDataForPeriod(organizationId, previousMonth, new Date(year, month - 1, 0), locationId),
      this.getCostDataForPeriod(organizationId, previousYear, new Date(year - 1, month, 0), locationId)
    ]);

    return {
      vsPreviousMonth: {
        salesChange: this.calculatePercentageChange(previousMonthData.totalSales, currentData.totalSales),
        costChange: this.calculatePercentageChange(previousMonthData.totalCost, currentData.totalCost),
        marginChange: this.calculatePercentageChange(previousMonthData.grossMargin, currentData.grossMargin)
      },
      vsPreviousYear: {
        salesChange: this.calculatePercentageChange(previousYearData.totalSales, currentData.totalSales),
        costChange: this.calculatePercentageChange(previousYearData.totalCost, currentData.totalCost),
        marginChange: this.calculatePercentageChange(previousYearData.grossMargin, currentData.grossMargin)
      }
    };
  }

  /**
   * Get profitability data
   */
  private async getProfitabilityData(
    organizationId: string,
    startDate: Date,
    endDate: Date,
    locationId?: string
  ): Promise<any> {
    // This would integrate with the ProfitabilityService
    // For now, return basic structure
    return {
      summary: {
        totalRecipes: 0,
        profitableRecipes: 0,
        averageMargin: new Decimal(0),
        topPerformers: [],
        bottomPerformers: []
      },
      recipes: [],
      locations: []
    };
  }

  /**
   * Calculate trends
   */
  private async calculateTrends(
    organizationId: string,
    startDate: Date,
    endDate: Date,
    locationId?: string
  ): Promise<any> {
    // Simplified trend calculation
    return {
      salesTrend: 'STABLE',
      costTrend: 'STABLE',
      marginTrend: 'STABLE'
    };
  }

  /**
   * Calculate percentage change
   */
  private calculatePercentageChange(oldValue: Decimal, newValue: Decimal): Decimal {
    if (oldValue.eq(0)) return new Decimal(0);
    return newValue.sub(oldValue).div(oldValue).mul(100);
  }

  /**
   * Save report to database
   */
  private async saveReport(
    name: string,
    type: string,
    period: string,
    locationId: string | undefined,
    data: any,
    generatedBy: string,
    organizationId: string
  ): Promise<CostReportData> {
    const report = await this.prisma.costReport.create({
      data: {
        name,
        type: type as any,
        period,
        locationId,
        data,
        generatedBy,
        organizationId
      },
      include: {
        location: true
      }
    });

    return {
      reportId: report.id,
      name: report.name,
      type: report.type,
      period: report.period,
      locationId: report.locationId || undefined,
      locationName: report.location?.name,
      generatedAt: report.createdAt,
      data: report.data
    };
  }

  /**
   * Update report file path
   */
  private async updateReportFilePath(
    reportId: string,
    filePath: string,
    fileFormat: string
  ): Promise<void> {
    await this.prisma.costReport.update({
      where: { id: reportId },
      data: {
        filePath,
        fileFormat
      }
    });
  }

  /**
   * Generate report file
   */
  private async generateReportFile(
    report: CostReportData,
    options: ReportGenerationOptions
  ): Promise<string> {
    const reportsDir = path.join(process.cwd(), 'reports');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    const fileName = `${report.reportId}.${options.format.toLowerCase()}`;
    const filePath = path.join(reportsDir, fileName);

    if (options.format === 'PDF') {
      await this.generatePDFReport(report, filePath);
    } else if (options.format === 'EXCEL') {
      await this.generateExcelReport(report, filePath);
    }

    return filePath;
  }

  /**
   * Generate PDF report
   */
  private async generatePDFReport(report: CostReportData, filePath: string): Promise<void> {
    const doc = new PDFDocument();
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    // Add title
    doc.fontSize(20).text(report.name, 50, 50);
    doc.fontSize(12).text(`Generated: ${report.generatedAt.toISOString()}`, 50, 80);
    doc.text(`Period: ${report.period}`, 50, 100);
    if (report.locationName) {
      doc.text(`Location: ${report.locationName}`, 50, 120);
    }

    // Add summary data
    doc.fontSize(16).text('Summary', 50, 150);
    const summary = report.data.summary;
    doc.fontSize(12)
      .text(`Total Sales: $${summary.totalSales.toString()}`, 70, 180)
      .text(`Total Cost: $${summary.totalCost.toString()}`, 70, 200)
      .text(`Gross Profit: $${summary.grossProfit.toString()}`, 70, 220)
      .text(`Gross Margin: ${summary.grossMargin.toString()}%`, 70, 240);

    doc.end();
  }

  /**
   * Generate Excel report
   */
  private async generateExcelReport(report: CostReportData, filePath: string): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Cost Report');

    // Add headers
    worksheet.addRow(['Report', report.name]);
    worksheet.addRow(['Generated', report.generatedAt.toISOString()]);
    worksheet.addRow(['Period', report.period]);
    if (report.locationName) {
      worksheet.addRow(['Location', report.locationName]);
    }

    // Add summary data
    worksheet.addRow([]);
    worksheet.addRow(['Summary']);
    const summary = report.data.summary;
    worksheet.addRow(['Total Sales', summary.totalSales.toString()]);
    worksheet.addRow(['Total Cost', summary.totalCost.toString()]);
    worksheet.addRow(['Gross Profit', summary.grossProfit.toString()]);
    worksheet.addRow(['Gross Margin', summary.grossMargin.toString()]);

    // Add recipe data if available
    if (report.data.recipes && report.data.recipes.length > 0) {
      worksheet.addRow([]);
      worksheet.addRow(['Recipes']);
      worksheet.addRow(['Recipe Name', 'Total Sales', 'Total Cost', 'Gross Margin']);
      
      report.data.recipes.forEach((recipe: any) => {
        worksheet.addRow([
          recipe.recipeName,
          recipe.totalSales.toString(),
          recipe.totalCost.toString(),
          recipe.grossMargin.toString()
        ]);
      });
    }

    await workbook.xlsx.writeFile(filePath);
  }
}

import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { ReportingService } from '@/services/reportingService';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();
const reportingService = new ReportingService(prisma);

export const reportsController = {
  /**
   * Generate daily cost report
   */
  async generateDailyCostReport(req: Request, res: Response) {
    try {
      const { date, locationId, format = 'PDF', includeCharts = false, includeDetails = true } = req.body;
      let organizationId = req.user?.organizationId;
      
      // If organizationId is null (app owner), fetch from database
      if (!organizationId && (req as any).user?.userId) {
        const user = await prisma.user.findUnique({
          where: { id: (req as any).user.userId },
          select: { organizationId: true }
        });
        organizationId = user?.organizationId || null;
      }

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const report = await reportingService.generateDailyCostReport(
        organizationId,
        new Date(date),
        locationId,
        req.user?.id || '',
        {
          format: format as 'PDF' | 'EXCEL' | 'CSV',
          includeCharts,
          includeDetails
        }
      );

      res.json({
        success: true,
        data: report
      });
    } catch (error) {
      console.error('Error generating daily cost report:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Generate weekly cost report
   */
  async generateWeeklyCostReport(req: Request, res: Response) {
    try {
      const { weekStartDate, locationId, format = 'PDF', includeCharts = false, includeDetails = true } = req.body;
      let organizationId = req.user?.organizationId;
      
      // If organizationId is null (app owner), fetch from database
      if (!organizationId && (req as any).user?.userId) {
        const user = await prisma.user.findUnique({
          where: { id: (req as any).user.userId },
          select: { organizationId: true }
        });
        organizationId = user?.organizationId || null;
      }

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const report = await reportingService.generateWeeklyCostReport(
        organizationId,
        new Date(weekStartDate),
        locationId,
        req.user?.id || '',
        {
          format: format as 'PDF' | 'EXCEL' | 'CSV',
          includeCharts,
          includeDetails
        }
      );

      res.json({
        success: true,
        data: report
      });
    } catch (error) {
      console.error('Error generating weekly cost report:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Generate monthly cost report
   */
  async generateMonthlyCostReport(req: Request, res: Response) {
    try {
      const { year, month, locationId, format = 'PDF', includeCharts = false, includeDetails = true } = req.body;
      let organizationId = req.user?.organizationId;
      
      // If organizationId is null (app owner), fetch from database
      if (!organizationId && (req as any).user?.userId) {
        const user = await prisma.user.findUnique({
          where: { id: (req as any).user.userId },
          select: { organizationId: true }
        });
        organizationId = user?.organizationId || null;
      }

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const report = await reportingService.generateMonthlyCostReport(
        organizationId,
        year,
        month,
        locationId,
        req.user?.id || '',
        {
          format: format as 'PDF' | 'EXCEL' | 'CSV',
          includeCharts,
          includeDetails
        }
      );

      res.json({
        success: true,
        data: report
      });
    } catch (error) {
      console.error('Error generating monthly cost report:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Generate profitability report
   */
  async generateProfitabilityReport(req: Request, res: Response) {
    try {
      const { startDate, endDate, locationId, format = 'PDF', includeCharts = false, includeDetails = true } = req.body;
      let organizationId = req.user?.organizationId;
      
      // If organizationId is null (app owner), fetch from database
      if (!organizationId && (req as any).user?.userId) {
        const user = await prisma.user.findUnique({
          where: { id: (req as any).user.userId },
          select: { organizationId: true }
        });
        organizationId = user?.organizationId || null;
      }

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const report = await reportingService.generateProfitabilityReport(
        organizationId,
        new Date(startDate),
        new Date(endDate),
        locationId,
        req.user?.id || '',
        {
          format: format as 'PDF' | 'EXCEL' | 'CSV',
          includeCharts,
          includeDetails
        }
      );

      res.json({
        success: true,
        data: report
      });
    } catch (error) {
      console.error('Error generating profitability report:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Get cost summary analytics
   */
  async getCostSummary(req: Request, res: Response) {
    try {
      let organizationId = req.user?.organizationId;
      
      // If organizationId is null (app owner), fetch from database
      if (!organizationId && (req as any).user?.userId) {
        const user = await prisma.user.findUnique({
          where: { id: (req as any).user.userId },
          select: { organizationId: true }
        });
        organizationId = user?.organizationId || null;
      }

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const { from, to, site_id } = req.query;

      if (typeof from !== 'string' || typeof to !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Query parameters "from" and "to" are required ISO date strings'
        });
      }

      const startDate = new Date(from);
      const endDate = new Date(to);

      if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Query parameters "from" and "to" must be valid ISO date strings'
        });
      }

      if (startDate > endDate) {
        return res.status(400).json({
          success: false,
          message: '"from" date must be before or equal to "to" date'
        });
      }

      const locationId =
        typeof site_id === 'string' && site_id.length > 0 ? site_id : undefined;

      const summary = await reportingService.getCostSummary(
        organizationId,
        startDate,
        endDate,
        locationId
      );

      res.json({
        success: true,
        data: summary
      });
    } catch (error) {
      console.error('Error fetching cost summary:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Get expense analytics
   */
  async getExpenseAnalytics(req: Request, res: Response) {
    try {
      let organizationId = req.user?.organizationId;
      
      // If organizationId is null (app owner), fetch from database
      if (!organizationId && (req as any).user?.userId) {
        const user = await prisma.user.findUnique({
          where: { id: (req as any).user.userId },
          select: { organizationId: true }
        });
        organizationId = user?.organizationId || null;
      }

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const { period_start, period_end, site_id, supplier_id } = req.query;

      if (typeof period_start !== 'string' || typeof period_end !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Query parameters "period_start" and "period_end" are required ISO date strings'
        });
      }

      const startDate = new Date(period_start);
      const endDate = new Date(period_end);

      if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Query parameters "period_start" and "period_end" must be valid ISO date strings'
        });
      }

      if (startDate > endDate) {
        return res.status(400).json({
          success: false,
          message: '"period_start" must be before or equal to "period_end"'
        });
      }

      const locationId =
        typeof site_id === 'string' && site_id.length > 0 ? site_id : undefined;
      const supplierId =
        typeof supplier_id === 'string' && supplier_id.length > 0 ? supplier_id : undefined;

      const analytics = await reportingService.getExpenseAnalytics(
        organizationId,
        startDate,
        endDate,
        {
          locationId,
          supplierId
        }
      );

      res.json({
        success: true,
        data: analytics
      });
    } catch (error) {
      console.error('Error fetching expense analytics:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Get supplier performance analytics
   */
  async getSupplierPerformance(req: Request, res: Response) {
    try {
      let organizationId = req.user?.organizationId;
      
      // If organizationId is null (app owner), fetch from database
      if (!organizationId && (req as any).user?.userId) {
        const user = await prisma.user.findUnique({
          where: { id: (req as any).user.userId },
          select: { organizationId: true }
        });
        organizationId = user?.organizationId || null;
      }

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const { from, to, site_id, supplier_id } = req.query;

      if (typeof from !== 'string' || typeof to !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Query parameters "from" and "to" are required ISO date strings'
        });
      }

      const startDate = new Date(from);
      const endDate = new Date(to);

      if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Query parameters "from" and "to" must be valid ISO date strings'
        });
      }

      if (startDate > endDate) {
        return res.status(400).json({
          success: false,
          message: '"from" date must be before or equal to "to" date'
        });
      }

      const locationId =
        typeof site_id === 'string' && site_id.length > 0 ? site_id : undefined;
      const supplierId =
        typeof supplier_id === 'string' && supplier_id.length > 0 ? supplier_id : undefined;

      const performance = await reportingService.getSupplierPerformance(
        organizationId,
        startDate,
        endDate,
        {
          locationId,
          supplierId
        }
      );

      res.json({
        success: true,
        data: performance
      });
    } catch (error) {
      console.error('Error fetching supplier performance:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Get report details
   */
  async getReport(req: Request, res: Response) {
    try {
      const { reportId } = req.params;
      let organizationId = req.user?.organizationId;
      
      // If organizationId is null (app owner), fetch from database
      if (!organizationId && (req as any).user?.userId) {
        const user = await prisma.user.findUnique({
          where: { id: (req as any).user.userId },
          select: { organizationId: true }
        });
        organizationId = user?.organizationId || null;
      }

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const report = await prisma.costReport.findFirst({
        where: {
          id: reportId,
          organizationId
        },
        include: {
          location: true
        }
      });

      if (!report) {
        return res.status(404).json({
          success: false,
          message: 'Report not found'
        });
      }

      res.json({
        success: true,
        data: {
          reportId: report.id,
          name: report.name,
          type: report.type,
          period: report.period,
          locationId: report.locationId || undefined,
          locationName: report.location?.name,
          generatedAt: report.createdAt,
          data: report.data,
          filePath: report.filePath,
          fileFormat: report.fileFormat
        }
      });
    } catch (error) {
      console.error('Error getting report:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Download report file
   */
  async downloadReport(req: Request, res: Response) {
    try {
      const { reportId } = req.params;
      let organizationId = req.user?.organizationId;
      
      // If organizationId is null (app owner), fetch from database
      if (!organizationId && (req as any).user?.userId) {
        const user = await prisma.user.findUnique({
          where: { id: (req as any).user.userId },
          select: { organizationId: true }
        });
        organizationId = user?.organizationId || null;
      }

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const report = await prisma.costReport.findFirst({
        where: {
          id: reportId,
          organizationId
        }
      });

      if (!report) {
        return res.status(404).json({
          success: false,
          message: 'Report not found'
        });
      }

      if (!report.filePath || !fs.existsSync(report.filePath)) {
        return res.status(404).json({
          success: false,
          message: 'Report file not found'
        });
      }

      const fileExtension = path.extname(report.filePath);
      const mimeType = fileExtension === '.pdf' ? 'application/pdf' : 
                      fileExtension === '.xlsx' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' :
                      'application/octet-stream';

      res.setHeader('Content-Type', mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${report.name}${fileExtension}"`);
      
      const fileStream = fs.createReadStream(report.filePath);
      fileStream.pipe(res);
    } catch (error) {
      console.error('Error downloading report:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }
};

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
      const organizationId = req.user?.organizationId;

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
      const organizationId = req.user?.organizationId;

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
      const organizationId = req.user?.organizationId;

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
      const organizationId = req.user?.organizationId;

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
   * Get report details
   */
  async getReport(req: Request, res: Response) {
    try {
      const { reportId } = req.params;
      const organizationId = req.user?.organizationId;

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
      const organizationId = req.user?.organizationId;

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

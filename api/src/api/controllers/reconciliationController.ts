import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { ReconciliationService } from '@/services/reconciliationService';

const prisma = new PrismaClient();
const reconciliationService = new ReconciliationService(prisma);

export const reconciliationController = {
  /**
   * Reconcile stock for a location
   */
  async reconcileStock(req: Request, res: Response) {
    try {
      const { locationId } = req.params;
      const { reconciliationDate } = req.body;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const result = await reconciliationService.reconcileStock(
        locationId,
        organizationId,
        reconciliationDate ? new Date(reconciliationDate) : new Date()
      );

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      console.error('Error reconciling stock:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Generate reconciliation report
   */
  async generateReconciliationReport(req: Request, res: Response) {
    try {
      const { startDate, endDate } = req.body;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const report = await reconciliationService.generateReconciliationReport(
        organizationId,
        new Date(startDate),
        new Date(endDate)
      );

      res.json({
        success: true,
        data: report
      });
    } catch (error) {
      console.error('Error generating reconciliation report:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Get reconciliation history
   */
  async getReconciliationHistory(req: Request, res: Response) {
    try {
      const { locationId } = req.params;
      const { days = 30 } = req.query;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const history = await reconciliationService.getReconciliationHistory(
        locationId,
        organizationId,
        parseInt(days as string)
      );

      res.json({
        success: true,
        data: history
      });
    } catch (error) {
      console.error('Error getting reconciliation history:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Export reconciliation to CSV
   */
  async exportReconciliationToCSV(req: Request, res: Response) {
    try {
      const { reconciliationId } = req.params;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      // Get reconciliation result from database or cache
      // For now, we'll simulate this by getting the latest reconciliation
      const reconciliation = await reconciliationService.reconcileStock(
        'dummy-location-id', // This would be retrieved from the reconciliationId
        organizationId
      );

      const csvContent = await reconciliationService.exportReconciliationToCSV(reconciliation);

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="reconciliation_${reconciliationId}.csv"`);
      res.send(csvContent);
    } catch (error) {
      console.error('Error exporting reconciliation to CSV:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }
};

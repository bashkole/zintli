import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { ProfitabilityService } from '@/services/profitabilityService';

const prisma = new PrismaClient();
const profitabilityService = new ProfitabilityService(prisma);

export const profitabilityController = {
  /**
   * Analyze recipe profitability
   */
  async analyzeRecipeProfitability(req: Request, res: Response) {
    try {
      const { recipeId } = req.params;
      const { locationId, startDate, endDate } = req.query;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const analysis = await profitabilityService.analyzeRecipeProfitability(
        recipeId,
        organizationId,
        locationId as string,
        startDate ? new Date(startDate as string) : undefined,
        endDate ? new Date(endDate as string) : undefined
      );

      if (!analysis) {
        return res.status(404).json({
          success: false,
          message: 'Recipe not found or no data available'
        });
      }

      res.json({
        success: true,
        data: analysis
      });
    } catch (error) {
      console.error('Error analyzing recipe profitability:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Compare recipe profitability
   */
  async compareRecipeProfitability(req: Request, res: Response) {
    try {
      const { locationId, startDate, endDate } = req.query;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const comparison = await profitabilityService.compareRecipeProfitability(
        organizationId,
        locationId as string,
        startDate ? new Date(startDate as string) : undefined,
        endDate ? new Date(endDate as string) : undefined
      );

      res.json({
        success: true,
        data: comparison
      });
    } catch (error) {
      console.error('Error comparing recipe profitability:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Analyze location profitability
   */
  async analyzeLocationProfitability(req: Request, res: Response) {
    try {
      const { startDate, endDate } = req.query;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const analysis = await profitabilityService.analyzeLocationProfitability(
        organizationId,
        startDate ? new Date(startDate as string) : undefined,
        endDate ? new Date(endDate as string) : undefined
      );

      res.json({
        success: true,
        data: analysis
      });
    } catch (error) {
      console.error('Error analyzing location profitability:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }
};

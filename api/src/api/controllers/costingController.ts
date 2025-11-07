import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { CostingService } from '@/services/costingService';

const prisma = new PrismaClient();
const costingService = new CostingService(prisma);

export const costingController = {
  /**
   * Calculate recipe cost
   */
  async calculateRecipeCost(req: Request, res: Response) {
    try {
      const { recipeId } = req.params;
      const { locationId, useLocationSpecificPrices, preferredSupplierId, fallbackToAnySupplier } = req.body;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const costResult = await costingService.calculateRecipeCost(
        recipeId,
        organizationId,
        locationId,
        {
          useLocationSpecificPrices,
          preferredSupplierId,
          fallbackToAnySupplier
        }
      );

      // Save the calculated cost
      await costingService.saveRecipeCost(costResult);

      res.json({
        success: true,
        data: costResult
      });
    } catch (error) {
      console.error('Error calculating recipe cost:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Get latest recipe cost
   */
  async getLatestRecipeCost(req: Request, res: Response) {
    try {
      const { recipeId } = req.params;
      const { locationId } = req.query;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const costResult = await costingService.getLatestRecipeCost(
        recipeId,
        organizationId,
        locationId as string
      );

      if (!costResult) {
        return res.status(404).json({
          success: false,
          message: 'Recipe cost not found'
        });
      }

      res.json({
        success: true,
        data: costResult
      });
    } catch (error) {
      console.error('Error getting latest recipe cost:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Get recipe cost trend
   */
  async getRecipeCostTrend(req: Request, res: Response) {
    try {
      const { recipeId } = req.params;
      const { locationId, days = 30 } = req.query;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const trend = await costingService.getRecipeCostTrend(
        recipeId,
        organizationId,
        locationId as string,
        parseInt(days as string)
      );

      res.json({
        success: true,
        data: trend
      });
    } catch (error) {
      console.error('Error getting recipe cost trend:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Calculate cost variance
   */
  async calculateCostVariance(req: Request, res: Response) {
    try {
      const { recipeId } = req.params;
      const { 
        locationId, 
        currentPeriodDays = 7, 
        previousPeriodDays = 7 
      } = req.query;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const variance = await costingService.calculateCostVariance(
        recipeId,
        organizationId,
        locationId as string,
        parseInt(currentPeriodDays as string),
        parseInt(previousPeriodDays as string)
      );

      res.json({
        success: true,
        data: variance
      });
    } catch (error) {
      console.error('Error calculating cost variance:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Recalculate all recipe costs
   */
  async recalculateAllRecipeCosts(req: Request, res: Response) {
    try {
      const { locationId, useLocationSpecificPrices, preferredSupplierId, fallbackToAnySupplier } = req.body;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      // Run in background
      setImmediate(async () => {
        try {
          await costingService.recalculateAllRecipeCosts(
            organizationId,
            locationId,
            {
              useLocationSpecificPrices,
              preferredSupplierId,
              fallbackToAnySupplier
            }
          );
        } catch (error) {
          console.error('Error in background recalculation:', error);
        }
      });

      res.json({
        success: true,
        message: 'Recipe cost recalculation started in background'
      });
    } catch (error) {
      console.error('Error starting recipe cost recalculation:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }
};

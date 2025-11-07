import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { PriceService } from '@/services/priceService';

const prisma = new PrismaClient();
const priceService = new PriceService(prisma);

export const pricingController = {
  /**
   * Update supplier price
   */
  async updateSupplierPrice(req: Request, res: Response) {
    try {
      const { supplierId, productId } = req.params;
      const { price, unit, effectiveDate, reason } = req.body;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      await priceService.updateSupplierPrice(
        supplierId,
        productId,
        new Decimal(price),
        unit,
        new Date(effectiveDate),
        organizationId,
        reason,
        req.user?.id
      );

      res.json({
        success: true,
        message: 'Supplier price updated successfully'
      });
    } catch (error) {
      console.error('Error updating supplier price:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Get product price comparison
   */
  async getProductPriceComparison(req: Request, res: Response) {
    try {
      const { productId } = req.params;
      const { locationId } = req.query;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const comparison = await priceService.getProductPriceComparison(
        productId,
        organizationId,
        locationId as string
      );

      if (!comparison) {
        return res.status(404).json({
          success: false,
          message: 'Product not found or no prices available'
        });
      }

      res.json({
        success: true,
        data: comparison
      });
    } catch (error) {
      console.error('Error getting product price comparison:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Get product price trend
   */
  async getProductPriceTrend(req: Request, res: Response) {
    try {
      const { productId, supplierId } = req.params;
      const { days = 90 } = req.query;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const trend = await priceService.getProductPriceTrend(
        productId,
        supplierId,
        organizationId,
        parseInt(days as string)
      );

      if (!trend) {
        return res.status(404).json({
          success: false,
          message: 'Product or supplier not found'
        });
      }

      res.json({
        success: true,
        data: trend
      });
    } catch (error) {
      console.error('Error getting product price trend:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Get supplier price changes
   */
  async getSupplierPriceChanges(req: Request, res: Response) {
    try {
      const { supplierId } = req.params;
      const { startDate, endDate } = req.query;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const changes = await priceService.getSupplierPriceChanges(
        supplierId,
        organizationId,
        new Date(startDate as string),
        new Date(endDate as string)
      );

      res.json({
        success: true,
        data: changes
      });
    } catch (error) {
      console.error('Error getting supplier price changes:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Get supplier price performance
   */
  async getSupplierPricePerformance(req: Request, res: Response) {
    try {
      const { supplierId } = req.params;
      const { days = 30 } = req.query;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      const performance = await priceService.getSupplierPricePerformance(
        supplierId,
        organizationId,
        parseInt(days as string)
      );

      res.json({
        success: true,
        data: performance
      });
    } catch (error) {
      console.error('Error getting supplier price performance:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }
};

import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { UploadService } from '@/services/uploadService';

const prisma = new PrismaClient();
const uploadService = new UploadService(prisma);

export const uploadController = {
  /**
   * Upload sales data
   */
  async uploadSalesData(req: Request, res: Response) {
    try {
      const file = req.file;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      if (!file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }

      const result = await uploadService.processSalesUpload(
        file.buffer,
        file.originalname,
        req.user?.id || '',
        organizationId
      );

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      console.error('Error uploading sales data:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Upload stock data
   */
  async uploadStockData(req: Request, res: Response) {
    try {
      const file = req.file;
      const organizationId = req.user?.organizationId;

      if (!organizationId) {
        return res.status(401).json({
          success: false,
          message: 'Organization ID not found'
        });
      }

      if (!file) {
        return res.status(400).json({
          success: false,
          message: 'No file uploaded'
        });
      }

      const result = await uploadService.processStockUpload(
        file.buffer,
        file.originalname,
        req.user?.id || '',
        organizationId
      );

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      console.error('Error uploading stock data:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Get upload status
   */
  async getUploadStatus(req: Request, res: Response) {
    try {
      const { uploadId } = req.params;
      const { type } = req.query;

      if (!type || (type !== 'sales' && type !== 'stock')) {
        return res.status(400).json({
          success: false,
          message: 'Invalid upload type. Must be "sales" or "stock"'
        });
      }

      const result = await uploadService.getUploadStatus(
        uploadId,
        type as 'sales' | 'stock'
      );

      if (!result) {
        return res.status(404).json({
          success: false,
          message: 'Upload not found'
        });
      }

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      console.error('Error getting upload status:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Get sales upload template
   */
  async getSalesUploadTemplate(req: Request, res: Response) {
    try {
      const template = uploadService.getSalesUploadTemplate();
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="sales_upload_template.csv"');
      res.send(template);
    } catch (error) {
      console.error('Error getting sales upload template:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  },

  /**
   * Get stock upload template
   */
  async getStockUploadTemplate(req: Request, res: Response) {
    try {
      const template = uploadService.getStockUploadTemplate();
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="stock_upload_template.csv"');
      res.send(template);
    } catch (error) {
      console.error('Error getting stock upload template:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }
};

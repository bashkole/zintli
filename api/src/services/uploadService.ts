import { PrismaClient } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import * as csv from 'fast-csv';
import { Readable } from 'stream';

export interface UploadResult {
  uploadId: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  totalRecords: number;
  processedRecords: number;
  errorRecords: number;
  errors: UploadError[];
}

export interface UploadError {
  row: number;
  field: string;
  message: string;
  value?: any;
}

export interface SalesRecordData {
  recipeId: string;
  locationId: string;
  date: Date;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
}

export interface StockRecordData {
  productId: string;
  locationId: string;
  date: Date;
  quantity: number;
  unit: string;
  unitCost?: number;
  totalValue?: number;
}

export class UploadService {
  constructor(private prisma: PrismaClient) {}

  /**
   * Process sales data CSV upload
   */
  async processSalesUpload(
    fileBuffer: Buffer,
    fileName: string,
    uploadedBy: string,
    organizationId: string
  ): Promise<UploadResult> {
    const upload = await this.prisma.salesUpload.create({
      data: {
        fileName,
        fileSize: fileBuffer.length,
        status: 'PENDING',
        uploadedBy,
        organizationId
      }
    });

    try {
      // Update status to processing
      await this.prisma.salesUpload.update({
        where: { id: upload.id },
        data: { status: 'PROCESSING' }
      });

      const records: SalesRecordData[] = [];
      const errors: UploadError[] = [];
      let rowNumber = 0;

      // Parse CSV
      const stream = Readable.from(fileBuffer);
      await new Promise<void>((resolve, reject) => {
        csv.parseStream(stream, { headers: true })
          .on('data', (row) => {
            rowNumber++;
            try {
              const record = this.validateSalesRecord(row, rowNumber);
              if (record) {
                records.push(record);
              }
            } catch (error) {
              errors.push({
                row: rowNumber,
                field: 'general',
                message: error instanceof Error ? error.message : 'Unknown error',
                value: row
              });
            }
          })
          .on('end', () => resolve())
          .on('error', (error) => reject(error));
      });

      // Validate records against database
      const validatedRecords = await this.validateSalesRecordsAgainstDB(records, organizationId, errors);

      // Save valid records
      let processedCount = 0;
      for (const record of validatedRecords) {
        try {
          await this.prisma.salesRecord.create({
            data: {
              uploadId: upload.id,
              recipeId: record.recipeId,
              locationId: record.locationId,
              date: record.date,
              quantity: record.quantity,
              unitPrice: new Decimal(record.unitPrice),
              totalAmount: new Decimal(record.totalAmount),
              organizationId
            }
          });
          processedCount++;
        } catch (error) {
          errors.push({
            row: records.indexOf(record) + 1,
            field: 'database',
            message: error instanceof Error ? error.message : 'Database error',
            value: record
          });
        }
      }

      // Update upload status
      await this.prisma.salesUpload.update({
        where: { id: upload.id },
        data: {
          status: errors.length > 0 && processedCount === 0 ? 'FAILED' : 'COMPLETED',
          totalRecords: records.length,
          processedRecords: processedCount,
          errorRecords: errors.length,
          errors: errors,
          processedAt: new Date()
        }
      });

      return {
        uploadId: upload.id,
        status: errors.length > 0 && processedCount === 0 ? 'FAILED' : 'COMPLETED',
        totalRecords: records.length,
        processedRecords: processedCount,
        errorRecords: errors.length,
        errors
      };

    } catch (error) {
      await this.prisma.salesUpload.update({
        where: { id: upload.id },
        data: {
          status: 'FAILED',
          errors: [{ row: 0, field: 'general', message: error instanceof Error ? error.message : 'Unknown error' }],
          processedAt: new Date()
        }
      });

      return {
        uploadId: upload.id,
        status: 'FAILED',
        totalRecords: 0,
        processedRecords: 0,
        errorRecords: 1,
        errors: [{ row: 0, field: 'general', message: error instanceof Error ? error.message : 'Unknown error' }]
      };
    }
  }

  /**
   * Process stock data CSV upload
   */
  async processStockUpload(
    fileBuffer: Buffer,
    fileName: string,
    uploadedBy: string,
    organizationId: string
  ): Promise<UploadResult> {
    const upload = await this.prisma.stockUpload.create({
      data: {
        fileName,
        fileSize: fileBuffer.length,
        status: 'PENDING',
        uploadedBy,
        organizationId
      }
    });

    try {
      // Update status to processing
      await this.prisma.stockUpload.update({
        where: { id: upload.id },
        data: { status: 'PROCESSING' }
      });

      const records: StockRecordData[] = [];
      const errors: UploadError[] = [];
      let rowNumber = 0;

      // Parse CSV
      const stream = Readable.from(fileBuffer);
      await new Promise<void>((resolve, reject) => {
        csv.parseStream(stream, { headers: true })
          .on('data', (row) => {
            rowNumber++;
            try {
              const record = this.validateStockRecord(row, rowNumber);
              if (record) {
                records.push(record);
              }
            } catch (error) {
              errors.push({
                row: rowNumber,
                field: 'general',
                message: error instanceof Error ? error.message : 'Unknown error',
                value: row
              });
            }
          })
          .on('end', () => resolve())
          .on('error', (error) => reject(error));
      });

      // Validate records against database
      const validatedRecords = await this.validateStockRecordsAgainstDB(records, organizationId, errors);

      // Save valid records
      let processedCount = 0;
      for (const record of validatedRecords) {
        try {
          await this.prisma.stockRecord.create({
            data: {
              uploadId: upload.id,
              productId: record.productId,
              locationId: record.locationId,
              date: record.date,
              quantity: new Decimal(record.quantity),
              unit: record.unit,
              unitCost: record.unitCost ? new Decimal(record.unitCost) : null,
              totalValue: record.totalValue ? new Decimal(record.totalValue) : null,
              organizationId
            }
          });
          processedCount++;
        } catch (error) {
          errors.push({
            row: records.indexOf(record) + 1,
            field: 'database',
            message: error instanceof Error ? error.message : 'Database error',
            value: record
          });
        }
      }

      // Update upload status
      await this.prisma.stockUpload.update({
        where: { id: upload.id },
        data: {
          status: errors.length > 0 && processedCount === 0 ? 'FAILED' : 'COMPLETED',
          totalRecords: records.length,
          processedRecords: processedCount,
          errorRecords: errors.length,
          errors: errors,
          processedAt: new Date()
        }
      });

      return {
        uploadId: upload.id,
        status: errors.length > 0 && processedCount === 0 ? 'FAILED' : 'COMPLETED',
        totalRecords: records.length,
        processedRecords: processedCount,
        errorRecords: errors.length,
        errors
      };

    } catch (error) {
      await this.prisma.stockUpload.update({
        where: { id: upload.id },
        data: {
          status: 'FAILED',
          errors: [{ row: 0, field: 'general', message: error instanceof Error ? error.message : 'Unknown error' }],
          processedAt: new Date()
        }
      });

      return {
        uploadId: upload.id,
        status: 'FAILED',
        totalRecords: 0,
        processedRecords: 0,
        errorRecords: 1,
        errors: [{ row: 0, field: 'general', message: error instanceof Error ? error.message : 'Unknown error' }]
      };
    }
  }

  /**
   * Validate a single sales record from CSV
   */
  private validateSalesRecord(row: any, rowNumber: number): SalesRecordData | null {
    const errors: string[] = [];

    // Required fields validation
    if (!row.recipeId) errors.push('recipeId is required');
    if (!row.locationId) errors.push('locationId is required');
    if (!row.date) errors.push('date is required');
    if (!row.quantity) errors.push('quantity is required');
    if (!row.unitPrice) errors.push('unitPrice is required');
    if (!row.totalAmount) errors.push('totalAmount is required');

    if (errors.length > 0) {
      throw new Error(`Row ${rowNumber}: ${errors.join(', ')}`);
    }

    // Data type validation
    const quantity = parseInt(row.quantity);
    if (isNaN(quantity) || quantity <= 0) {
      throw new Error(`Row ${rowNumber}: quantity must be a positive number`);
    }

    const unitPrice = parseFloat(row.unitPrice);
    if (isNaN(unitPrice) || unitPrice < 0) {
      throw new Error(`Row ${rowNumber}: unitPrice must be a non-negative number`);
    }

    const totalAmount = parseFloat(row.totalAmount);
    if (isNaN(totalAmount) || totalAmount < 0) {
      throw new Error(`Row ${rowNumber}: totalAmount must be a non-negative number`);
    }

    // Date validation
    const date = new Date(row.date);
    if (isNaN(date.getTime())) {
      throw new Error(`Row ${rowNumber}: date must be a valid date`);
    }

    return {
      recipeId: row.recipeId.trim(),
      locationId: row.locationId.trim(),
      date,
      quantity,
      unitPrice,
      totalAmount
    };
  }

  /**
   * Validate a single stock record from CSV
   */
  private validateStockRecord(row: any, rowNumber: number): StockRecordData | null {
    const errors: string[] = [];

    // Required fields validation
    if (!row.productId) errors.push('productId is required');
    if (!row.locationId) errors.push('locationId is required');
    if (!row.date) errors.push('date is required');
    if (!row.quantity) errors.push('quantity is required');
    if (!row.unit) errors.push('unit is required');

    if (errors.length > 0) {
      throw new Error(`Row ${rowNumber}: ${errors.join(', ')}`);
    }

    // Data type validation
    const quantity = parseFloat(row.quantity);
    if (isNaN(quantity) || quantity < 0) {
      throw new Error(`Row ${rowNumber}: quantity must be a non-negative number`);
    }

    const unitCost = row.unitCost ? parseFloat(row.unitCost) : undefined;
    if (unitCost !== undefined && (isNaN(unitCost) || unitCost < 0)) {
      throw new Error(`Row ${rowNumber}: unitCost must be a non-negative number`);
    }

    const totalValue = row.totalValue ? parseFloat(row.totalValue) : undefined;
    if (totalValue !== undefined && (isNaN(totalValue) || totalValue < 0)) {
      throw new Error(`Row ${rowNumber}: totalValue must be a non-negative number`);
    }

    // Date validation
    const date = new Date(row.date);
    if (isNaN(date.getTime())) {
      throw new Error(`Row ${rowNumber}: date must be a valid date`);
    }

    return {
      productId: row.productId.trim(),
      locationId: row.locationId.trim(),
      date,
      quantity,
      unit: row.unit.trim(),
      unitCost,
      totalValue
    };
  }

  /**
   * Validate sales records against database
   */
  private async validateSalesRecordsAgainstDB(
    records: SalesRecordData[],
    organizationId: string,
    errors: UploadError[]
  ): Promise<SalesRecordData[]> {
    const validRecords: SalesRecordData[] = [];
    const recipeIds = [...new Set(records.map(r => r.recipeId))];
    const locationIds = [...new Set(records.map(r => r.locationId))];

    // Check if recipes exist
    const existingRecipes = await this.prisma.recipe.findMany({
      where: {
        id: { in: recipeIds },
        organizationId
      },
      select: { id: true }
    });

    const existingRecipeIds = new Set(existingRecipes.map(r => r.id));

    // Check if locations exist
    const existingLocations = await this.prisma.location.findMany({
      where: {
        id: { in: locationIds },
        organizationId
      },
      select: { id: true }
    });

    const existingLocationIds = new Set(existingLocations.map(l => l.id));

    // Validate each record
    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      let isValid = true;

      if (!existingRecipeIds.has(record.recipeId)) {
        errors.push({
          row: i + 1,
          field: 'recipeId',
          message: 'Recipe not found',
          value: record.recipeId
        });
        isValid = false;
      }

      if (!existingLocationIds.has(record.locationId)) {
        errors.push({
          row: i + 1,
          field: 'locationId',
          message: 'Location not found',
          value: record.locationId
        });
        isValid = false;
      }

      if (isValid) {
        validRecords.push(record);
      }
    }

    return validRecords;
  }

  /**
   * Validate stock records against database
   */
  private async validateStockRecordsAgainstDB(
    records: StockRecordData[],
    organizationId: string,
    errors: UploadError[]
  ): Promise<StockRecordData[]> {
    const validRecords: StockRecordData[] = [];
    const productIds = [...new Set(records.map(r => r.productId))];
    const locationIds = [...new Set(records.map(r => r.locationId))];

    // Check if products exist
    const existingProducts = await this.prisma.product.findMany({
      where: {
        id: { in: productIds },
        organizationId
      },
      select: { id: true }
    });

    const existingProductIds = new Set(existingProducts.map(p => p.id));

    // Check if locations exist
    const existingLocations = await this.prisma.location.findMany({
      where: {
        id: { in: locationIds },
        organizationId
      },
      select: { id: true }
    });

    const existingLocationIds = new Set(existingLocations.map(l => l.id));

    // Validate each record
    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      let isValid = true;

      if (!existingProductIds.has(record.productId)) {
        errors.push({
          row: i + 1,
          field: 'productId',
          message: 'Product not found',
          value: record.productId
        });
        isValid = false;
      }

      if (!existingLocationIds.has(record.locationId)) {
        errors.push({
          row: i + 1,
          field: 'locationId',
          message: 'Location not found',
          value: record.locationId
        });
        isValid = false;
      }

      if (isValid) {
        validRecords.push(record);
      }
    }

    return validRecords;
  }

  /**
   * Get upload status
   */
  async getUploadStatus(uploadId: string, type: 'sales' | 'stock'): Promise<UploadResult | null> {
    const upload = type === 'sales'
      ? await this.prisma.salesUpload.findUnique({ where: { id: uploadId } })
      : await this.prisma.stockUpload.findUnique({ where: { id: uploadId } });

    if (!upload) {
      return null;
    }

    return {
      uploadId: upload.id,
      status: upload.status,
      totalRecords: upload.totalRecords || 0,
      processedRecords: upload.processedRecords || 0,
      errorRecords: upload.errorRecords || 0,
      errors: (upload.errors as UploadError[]) || []
    };
  }

  /**
   * Get CSV template for sales upload
   */
  getSalesUploadTemplate(): string {
    return 'recipeId,locationId,date,quantity,unitPrice,totalAmount\n' +
           'recipe-123,location-456,2024-01-15,10,5.50,55.00\n' +
           'recipe-789,location-456,2024-01-15,5,3.25,16.25';
  }

  /**
   * Get CSV template for stock upload
   */
  getStockUploadTemplate(): string {
    return 'productId,locationId,date,quantity,unit,unitCost,totalValue\n' +
           'product-123,location-456,2024-01-15,100,kg,2.50,250.00\n' +
           'product-789,location-456,2024-01-15,50,pieces,1.25,62.50';
  }
}

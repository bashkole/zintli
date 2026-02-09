import { Request, Response, NextFunction } from 'express';
import { logger } from '@/utils/logger';

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

export class CustomError extends Error implements AppError {
  statusCode: number;
  isOperational: boolean;

  constructor(message: string, statusCode: number = 500, isOperational: boolean = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorHandler = (
  error: AppError,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const { statusCode = 500, message, isOperational = false } = error;

  // Log error
  logger.error('Error occurred:', {
    error: {
      message,
      statusCode,
      stack: error.stack,
      isOperational,
    },
    request: {
      method: req.method,
      url: req.url,
      headers: req.headers,
      body: req.body,
      params: req.params,
      query: req.query,
    },
  });

  // Send error response
  // For 401 errors, use simpler format that matches client expectations
  if (statusCode === 401) {
    res.status(statusCode).json({
      error: isOperational ? message : 'Unauthorized',
    });
  } else {
    res.status(statusCode).json({
      success: false,
      error: {
        message: isOperational ? message : 'Internal Server Error',
        statusCode,
        ...(process.env['NODE_ENV'] === 'development' && { stack: error.stack }),
      },
    });
  }
};

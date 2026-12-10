import { Request, Response, NextFunction } from 'express';
import { AppError } from './app-error.js';
import { logger } from '../../infrastructure/logging/logger.js';

export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction) {
  const requestId = (req.headers['x-request-id'] as string) || 'N/A';

  if (err instanceof AppError) {
    logger.error(`Operational Error [${err.errorCode}]: ${err.message}`, { requestId, statusCode: err.statusCode });
    return res.status(err.statusCode).json({
      error: {
        code: err.errorCode,
        message: err.message,
        requestId
      }
    });
  }

  logger.error(`Unhandled Technical Error: ${err.message}`, { requestId, stack: err.stack });
  return res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected internal server error occurred.',
      requestId
    }
  });
}

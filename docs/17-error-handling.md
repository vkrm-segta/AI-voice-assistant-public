# 17 - Error Handling Strategy

## Centralized Error Architecture

The application defines a strict error hierarchy extending `AppError`:

```typescript
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly errorCode: string;

  constructor(message: string, statusCode = 500, errorCode = 'INTERNAL_ERROR', isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400, 'VALIDATION_ERROR');
  }
}

export class DatabaseError extends AppError {
  constructor(message: string) {
    super(message, 500, 'DATABASE_ERROR');
  }
}

export class EmbeddingError extends AppError {
  constructor(message: string) {
    super(message, 502, 'EMBEDDING_PROVIDER_ERROR');
  }
}

export class ExternalApiError extends AppError {
  constructor(message: string) {
    super(message, 502, 'EXTERNAL_API_ERROR');
  }
}
```

## Central Error Handler Middleware

```typescript
export function errorHandler(err: Error, req: Request, res: Response, next: NextFunction) {
  const requestId = req.headers['x-request-id'] || 'N/A';
  
  if (err instanceof AppError) {
    logger.error(`Operational Error [${err.errorCode}]: ${err.message}`, { requestId, statusCode: err.statusCode });
    return res.status(err.statusCode).json({
      error: {
        code: err.errorCode,
        message: err.message,
        requestId,
      }
    });
  }

  logger.error(`Unhandled Technical Error: ${err.message}`, { requestId, stack: err.stack });
  return res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected internal error occurred.',
      requestId,
    }
  });
}
```

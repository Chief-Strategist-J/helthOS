export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number = 500,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'AppError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id: string) {
    super('NOT_FOUND', `${resource} not found: ${id}`, 404);
    this.name = 'NotFoundError';
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('VALIDATION_ERROR', message, 400, details);
    this.name = 'ValidationError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super('CONFLICT', message, 409);
    this.name = 'ConflictError';
  }
}

export class ImmutableRecordError extends AppError {
  constructor(resource: string) {
    super(
      'IMMUTABLE_RECORD',
      `${resource} is immutable and cannot be modified after posting`,
      409,
    );
    this.name = 'ImmutableRecordError';
  }
}

export class UnprocessableEntityError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('UNPROCESSABLE_ENTITY', message, 422, details);
    this.name = 'UnprocessableEntityError';
  }
}

export function isAppError(err: unknown): err is AppError {
  return err instanceof AppError;
}

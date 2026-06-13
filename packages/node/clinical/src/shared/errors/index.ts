export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code: string,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id: string) {
    super(`${resource} with id '${id}' not found`, 404, 'NOT_FOUND');
    this.name = 'NotFoundError';
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(message, 400, 'VALIDATION_ERROR', details);
    this.name = 'ValidationError';
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, 'CONFLICT');
    this.name = 'ConflictError';
  }
}

export class EncounterLockedError extends AppError {
  constructor(encounterId: string) {
    super(
      `Encounter '${encounterId}' is finalized and cannot be modified`,
      409,
      'ENCOUNTER_LOCKED'
    );
    this.name = 'EncounterLockedError';
  }
}

export class DatabaseError extends AppError {
  constructor(message: string, cause?: unknown) {
    super(message, 500, 'DATABASE_ERROR', cause);
    this.name = 'DatabaseError';
  }
}

export function isAppError(err: unknown): err is AppError {
  return err instanceof AppError;
}

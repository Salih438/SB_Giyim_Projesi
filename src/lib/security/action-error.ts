import { AppError } from '../errors';

/** Exposes expected domain errors while hiding database and infrastructure details. */
export function safeActionErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof AppError && error.isOperational && error.statusCode < 500) return error.message;
  return fallback;
}

import { ZodError, type ZodType } from 'zod';
import { ValidationError } from '../errors';

/**
 * Validates input data against a Zod schema.
 * Throws a typed ValidationError if validation fails.
 */
export function validate<Output>(schema: ZodType<Output>, data: unknown): Output {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof ZodError) {
      const message = error.issues.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ');
      throw new ValidationError(`Validation failed: ${message}`, error.flatten());
    }
    throw error;
  }
}

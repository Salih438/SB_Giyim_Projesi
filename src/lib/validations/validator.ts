import { ZodError, type ZodType, type ZodTypeDef } from 'zod';
import { ValidationError } from '../errors';

/**
 * Validates input data against a Zod schema.
 * Throws a typed ValidationError if validation fails.
 */
export function validate<Output, Input>(schema: ZodType<Output, ZodTypeDef, Input>, data: unknown): Output {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof ZodError) {
      const message = error.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ');
      throw new ValidationError(`Validation failed: ${message}`, error.flatten());
    }
    throw error;
  }
}

import { z } from 'zod';

const optionalText = z.string().trim().min(1).max(120).optional().catch(undefined);
const price = z.string().regex(/^\d{1,8}(?:\.\d{1,2})?$/).refine((value) => Number(value) * 100 <= 2_147_483_647)
  .optional().catch(undefined);
const numeric = z.string().regex(/^\d{1,4}$/).transform(Number);
const catalogueQuery = z.object({
  search: optionalText,
  category: optionalText,
  size: optionalText,
  color: optionalText,
  minPrice: price,
  maxPrice: price,
  sortBy: z.enum(['newest', 'price-asc', 'price-desc', 'name-asc', 'name-desc']).catch('newest'),
  page: numeric.pipe(z.number().min(1).max(1000)).catch(1),
  limit: numeric.pipe(z.number().min(1).max(100)).catch(12),
  inStock: z.literal('true').optional().catch(undefined),
});

/** Parses public listing parameters and discards invalid or repeated scalar values. */
export function parseStorefrontProductFilters(query: Record<string, string | string[] | undefined>) {
  const values = catalogueQuery.parse(query);
  return {
    ...values,
    minPriceKurus: values.minPrice === undefined ? undefined : Math.round(Number(values.minPrice) * 100),
    maxPriceKurus: values.maxPrice === undefined ? undefined : Math.round(Number(values.maxPrice) * 100),
  };
}

/**
 * Global TypeScript type definitions for SB_Giyim_Projesi.
 *
 * Add shared types here. Domain-specific types should live closer
 * to their feature (e.g. src/lib/services/product.types.ts).
 */

// ─── API Response Envelope ─────────────────────────────────────────────────────

/** Generic API success response */
export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

/** Generic API error response */
export interface ApiErrorResponse {
  success: false;
  error: string;
  code?: string;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

// ─── Pagination ────────────────────────────────────────────────────────────────

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

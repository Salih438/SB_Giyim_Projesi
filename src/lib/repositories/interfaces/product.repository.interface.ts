import type { PaginatedProducts, ProductEntity, ProductFilterParams } from './types';

/**
 * Interface for Product Data Access
 */
export interface IProductRepository {
  /**
   * Lists products with optional filters (category, size, color, pagination).
   */
  list(filters?: ProductFilterParams): Promise<PaginatedProducts>;

  /**
   * Finds a product by its unique slug, including its category and variants.
   */
  getBySlug(slug: string, includeDeleted?: boolean): Promise<ProductEntity | null>;

  /**
   * Finds a product by its unique ID, including its variants.
   */
  getById(id: string, includeDeleted?: boolean): Promise<ProductEntity | null>;

  /**
   * Finds related products in the same category or collection, excluding the current product.
   */
  getRelated(productId: string, categoryId: string, limit?: number): Promise<ProductEntity[]>;

  /**
   * Finds multiple products by their unique IDs.
   */
  getByIds(ids: string[]): Promise<ProductEntity[]>;

  /**
   * Creates a new product.
   */
  create(data: {
    name: string;
    description?: string | null;
    basePrice: number;
    categoryId: string;
  }): Promise<ProductEntity>;

  /**
   * Updates product details.
   */
  update(
    id: string,
    data: Partial<{
      name: string;
      description?: string | null;
      basePrice: number;
      categoryId: string;
    }>,
  ): Promise<ProductEntity>;

  /**
   * Soft-deletes a product by setting deletedAt.
   */
  softDelete(id: string): Promise<ProductEntity>;
}

import type { VariantEntity } from './types';

/**
 * Interface for Product Variant Data Access
 */
export interface IVariantRepository {
  /**
   * Retrieves a variant by ID with optional inventory and product info.
   */
  getById(id: string): Promise<VariantEntity | null>;

  /**
   * Retrieves a variant by its unique SKU.
   */
  getBySku(sku: string): Promise<VariantEntity | null>;

  /**
   * Lists all variants belonging to a specific product.
   */
  listByProduct(productId: string): Promise<VariantEntity[]>;

  /**
   * Creates a new variant for a product.
   */
  create(data: {
    productId: string;
    color: string;
    size: string;
    sku: string;
  }): Promise<VariantEntity>;

  /**
   * Updates an existing variant.
   */
  update(
    id: string,
    data: Partial<{
      color: string;
      size: string;
      sku: string;
    }>,
  ): Promise<VariantEntity>;
}

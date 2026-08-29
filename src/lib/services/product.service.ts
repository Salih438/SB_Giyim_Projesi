import type { IProductRepository } from '../repositories/interfaces/product.repository.interface';
import type { PaginatedProducts, ProductEntity, ProductFilterParams } from '../repositories/interfaces/types';
import { ProductNotFoundError } from '../errors';
import {
  validate,
  listProductsFilterSchema,
  getProductBySlugSchema,
  getProductByIdSchema,
  createProductSchema,
  updateProductSchema,
  type CreateProductInput,
  type UpdateProductInput,
} from '../validations';

/**
 * Product Business Logic Service
 * Orchestrates product catalog retrieval, filtering, and administration.
 */
export class ProductService {
  constructor(private readonly productRepo: IProductRepository) {}

  /**
   * Lists products with optional filters (category, size, color, pagination).
   */
  async listFiltered(filters?: ProductFilterParams): Promise<PaginatedProducts> {
    const validatedFilters = validate(listProductsFilterSchema, filters ?? {});
    return this.productRepo.list(validatedFilters);
  }

  /**
   * Retrieves an active product by its unique URL slug.
   * Throws ProductNotFoundError if not found.
   */
  async getBySlug(slug: string): Promise<ProductEntity> {
    const validated = validate(getProductBySlugSchema, { slug });
    const product = await this.productRepo.getBySlug(validated.slug);

    if (!product) {
      throw new ProductNotFoundError(slug);
    }

    return product;
  }

  /**
   * Retrieves a product by ID.
   * Throws ProductNotFoundError if not found.
   */
  async getById(id: string): Promise<ProductEntity> {
    const validated = validate(getProductByIdSchema, { id });
    const product = await this.productRepo.getById(validated.id);

    if (!product) {
      throw new ProductNotFoundError(id);
    }

    return product;
  }

  /**
   * Retrieves related cross-sell products sharing the same category or style.
   */
  async getRelatedProducts(productId: string, limit = 4): Promise<ProductEntity[]> {
    const product = await this.getById(productId);
    return this.productRepo.getRelated(product.id, product.categoryId, limit);
  }

  /**

   * Creates a new product in the catalog.
   */
  async create(input: CreateProductInput): Promise<ProductEntity> {
    const validated = validate(createProductSchema, input);
    return this.productRepo.create({
      name: validated.name,
      description: validated.description,
      basePrice: validated.basePrice,
      categoryId: validated.categoryId,
    });
  }

  /**
   * Updates an existing product.
   */
  async update(id: string, input: Omit<UpdateProductInput, 'id'>): Promise<ProductEntity> {
    const validated = validate(updateProductSchema, { id, ...input });
    const existing = await this.productRepo.getById(validated.id);

    if (!existing) {
      throw new ProductNotFoundError(validated.id);
    }

    return this.productRepo.update(validated.id, {
      name: validated.name,
      description: validated.description,
      basePrice: validated.basePrice,
      categoryId: validated.categoryId,
    });
  }

  /**
   * Soft-deletes a product, hiding it from public storefront while preserving order history.
   */
  async softDelete(id: string): Promise<ProductEntity> {
    const validated = validate(getProductByIdSchema, { id });
    const existing = await this.productRepo.getById(validated.id);

    if (!existing) {
      throw new ProductNotFoundError(id);
    }

    return this.productRepo.softDelete(validated.id);
  }
}

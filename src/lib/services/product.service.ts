import type { IProductRepository } from '../repositories/interfaces/product.repository.interface';
import type { PaginatedProducts, ProductEntity, ProductFilterParams } from '../repositories/interfaces/types';
import { ProductNotFoundError } from '../errors';
import { storefrontPhotoUrl } from '../catalog/demo-catalog-image';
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

export interface SearchSuggestionItem {
  id: string;
  name: string;
  price: number; // in kuruş
  categoryName?: string;
  imageUrl?: string;
}


export interface SearchSuggestionsResult {
  query: string;
  products: SearchSuggestionItem[];
  categories: { id: string; name: string; slug: string }[];
  totalMatches: number;
}

/**
 * Product Business Logic Service
 * Orchestrates product catalog retrieval, filtering, search autocomplete, and administration.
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
    return this.getRelatedProductsFor(product, limit);
  }

  /** Finds related items using a product that was already loaded by the caller. */
  getRelatedProductsFor(product: Pick<ProductEntity, 'id' | 'categoryId'>, limit = 4): Promise<ProductEntity[]> {
    return this.productRepo.getRelated(product.id, product.categoryId, limit);
  }

  /**
   * Provides fast, debounced search suggestions for live autocomplete.
   */
  async getSearchSuggestions(query: string, limit = 6): Promise<SearchSuggestionsResult> {
    const cleanQuery = typeof query === 'string' ? query.trim().slice(0, 100) : '';

    if (!cleanQuery || cleanQuery.length < 1) {
      return {
        query: cleanQuery,
        products: [],
        categories: [],
        totalMatches: 0,
      };
    }

    const searchResult = await this.productRepo.list({
      search: cleanQuery,
      limit: Math.min(limit, 12),
      page: 1,
    });

    const products: SearchSuggestionItem[] = searchResult.items.map((p) => {
      const photos = p.images?.filter((image) => storefrontPhotoUrl(image.url));
      const primaryImg = photos?.find((img) => img.isPrimary)?.url || photos?.[0]?.url;

      return {
        id: p.id,
        name: p.name,
        price: p.basePrice,
        categoryName: p.category?.name,
        imageUrl: primaryImg,
      };
    });


    // Extract distinct matching categories from returned search items
    const categoryMap = new Map<string, { id: string; name: string; slug: string }>();
    for (const item of searchResult.items) {
      if (item.category) {
        categoryMap.set(item.category.id, {
          id: item.category.id,
          name: item.category.name,
          slug: item.category.slug,
        });
      }
    }

    return {
      query: cleanQuery,
      products,
      categories: Array.from(categoryMap.values()),
      totalMatches: searchResult.total,
    };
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
   * Batch retrieves products by their IDs (used for wishlists, cart verification, etc.).
   */
  async getProductsByIds(ids: string[]): Promise<ProductEntity[]> {
    if (!Array.isArray(ids) || ids.length === 0) {
      return [];
    }

    const sanitizedIds = ids.filter((id) => typeof id === 'string' && id.trim().length > 0);
    if (sanitizedIds.length === 0) {
      return [];
    }

    return this.productRepo.getByIds(sanitizedIds);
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

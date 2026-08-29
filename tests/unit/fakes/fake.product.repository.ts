import type { IProductRepository } from '@/lib/repositories/interfaces/product.repository.interface';
import type {
  PaginatedProducts,
  ProductEntity,
  ProductFilterParams,
  VariantEntity,
} from '@/lib/repositories/interfaces/types';

export class FakeProductRepository implements IProductRepository {
  public products: ProductEntity[] = [];

  async list(filters: ProductFilterParams = {}): Promise<PaginatedProducts> {
    let filtered: ProductEntity[] = [...this.products];

    if (!filters.includeDeleted) {
      filtered = filtered.filter((p: ProductEntity) => p.deletedAt === null);
    }

    if (filters.categoryIds && filters.categoryIds.length > 0) {
      filtered = filtered.filter((p: ProductEntity) => filters.categoryIds!.includes(p.categoryId));
    } else if (filters.categoryId) {
      filtered = filtered.filter((p: ProductEntity) => p.categoryId === filters.categoryId);
    }

    if (filters.search) {
      const q = filters.search.toLowerCase();
      filtered = filtered.filter(
        (p: ProductEntity) =>
          p.name.toLowerCase().includes(q) || (p.description?.toLowerCase().includes(q) ?? false),
      );
    }

    if (filters.minPrice !== undefined) {
      filtered = filtered.filter((p: ProductEntity) => p.basePrice >= filters.minPrice!);
    }

    if (filters.maxPrice !== undefined) {
      filtered = filtered.filter((p: ProductEntity) => p.basePrice <= filters.maxPrice!);
    }

    if (filters.size || filters.color || filters.inStockOnly) {
      filtered = filtered.filter((p: ProductEntity) =>
        p.variants?.some(
          (v: VariantEntity) =>
            (!filters.size || v.size === filters.size) &&
            (!filters.color || v.color === filters.color) &&
            (!filters.inStockOnly || (v.inventory?.quantity ?? 0) > 0),
        ),
      );
    }


    if (filters.sortBy === 'price-asc') {
      filtered.sort((a, b) => a.basePrice - b.basePrice);
    } else if (filters.sortBy === 'price-desc') {
      filtered.sort((a, b) => b.basePrice - a.basePrice);
    } else if (filters.sortBy === 'name-asc') {
      filtered.sort((a, b) => a.name.localeCompare(b.name, 'tr'));
    } else if (filters.sortBy === 'name-desc') {
      filtered.sort((a, b) => b.name.localeCompare(a.name, 'tr'));
    } else if (filters.sortBy === 'newest') {
      filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }


    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.max(1, filters.limit ?? 20);
    const total = filtered.length;
    const start = (page - 1) * limit;
    const items = filtered.slice(start, start + limit);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getBySlug(slug: string, includeDeleted = false): Promise<ProductEntity | null> {
    const prod = this.products.find((p: ProductEntity) => p.name.toLowerCase().replace(/\s+/g, '-') === slug);
    if (!prod) return null;
    if (!includeDeleted && prod.deletedAt !== null) return null;
    return prod;
  }

  async getById(id: string, includeDeleted = false): Promise<ProductEntity | null> {
    const prod = this.products.find((p: ProductEntity) => p.id === id);
    if (!prod) return null;
    if (!includeDeleted && prod.deletedAt !== null) return null;
    return prod;
  }

  async getRelated(productId: string, categoryId: string, limit: number = 4): Promise<ProductEntity[]> {
    return this.products
      .filter((p: ProductEntity) => p.categoryId === categoryId && p.id !== productId && !p.deletedAt)
      .slice(0, limit);
  }

  async getByIds(ids: string[]): Promise<ProductEntity[]> {
    if (!ids || ids.length === 0) return [];
    return this.products.filter((p: ProductEntity) => ids.includes(p.id) && !p.deletedAt);
  }

  async create(data: {
    name: string;
    description?: string | null;
    basePrice: number;
    categoryId: string;
  }): Promise<ProductEntity> {
    const prod: ProductEntity = {
      id: `prod_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: data.name,
      description: data.description ?? null,
      basePrice: data.basePrice,
      categoryId: data.categoryId,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      variants: [],
    };
    this.products.push(prod);
    return prod;
  }

  async update(
    id: string,
    data: Partial<{
      name: string;
      description?: string | null;
      basePrice: number;
      categoryId: string;
    }>,
  ): Promise<ProductEntity> {
    const idx = this.products.findIndex((p: ProductEntity) => p.id === id);
    if (idx === -1) throw new Error('Product not found');
    const existing = this.products[idx]!;
    const updated: ProductEntity = {
      ...existing,
      ...(data.name !== undefined && { name: data.name }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.basePrice !== undefined && { basePrice: data.basePrice }),
      ...(data.categoryId !== undefined && { categoryId: data.categoryId }),
      updatedAt: new Date(),
    };
    this.products[idx] = updated;
    return updated;
  }

  async softDelete(id: string): Promise<ProductEntity> {
    const idx = this.products.findIndex((p: ProductEntity) => p.id === id);
    if (idx === -1) throw new Error('Product not found');
    const updated: ProductEntity = {
      ...this.products[idx]!,
      deletedAt: new Date(),
      updatedAt: new Date(),
    };
    this.products[idx] = updated;
    return updated;
  }
}

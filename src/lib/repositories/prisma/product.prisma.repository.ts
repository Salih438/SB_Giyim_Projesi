import { BasePrismaRepository, type PrismaClientOrTx } from './base.prisma.repository';
import type { IProductRepository } from '../interfaces/product.repository.interface';
import type { PaginatedProducts, ProductEntity, ProductFilterParams } from '../interfaces/types';
import type { Prisma } from '@prisma/client';

type ProductWithRelations = Prisma.ProductGetPayload<{
  include: {
    category: true;
    images: true;
    variants: {
      include: {
        inventory: true;
        images: true;
      };
    };
  };
}>;

type VariantWithRelations = Prisma.VariantGetPayload<{
  include: {
    inventory: true;
    images: true;
  };
}>;

/**
 * Prisma implementation of IProductRepository
 */
export class PrismaProductRepository extends BasePrismaRepository implements IProductRepository {
  constructor(db: PrismaClientOrTx) {
    super(db);
  }

  async list(filters: ProductFilterParams = {}): Promise<PaginatedProducts> {
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.max(1, Math.min(100, filters.limit ?? 20));
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {};

    if (!filters.includeDeleted) {
      where.deletedAt = null;
    }

    if (filters.categoryIds) {
      where.categoryId = { in: filters.categoryIds };
    } else if (filters.categoryId) {
      where.categoryId = filters.categoryId;
    }

    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.basePrice = {
        ...(filters.minPrice !== undefined && { gte: filters.minPrice }),
        ...(filters.maxPrice !== undefined && { lte: filters.maxPrice }),
      };
    }

    if (filters.size || filters.color || filters.inStockOnly) {
      where.variants = {
        some: {
          deletedAt: null,
          ...(filters.size && { size: filters.size }),
          ...(filters.color && {
            OR: [{ color: filters.color }, { color: { startsWith: `${filters.color}|` } }],
          }),
          ...(filters.inStockOnly && {
            inventory: {
              quantity: { gt: 0 },
            },
          }),
        },
      };
    }


    let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' };
    if (filters.sortBy === 'price-asc') {
      orderBy = { basePrice: 'asc' };
    } else if (filters.sortBy === 'price-desc') {
      orderBy = { basePrice: 'desc' };
    } else if (filters.sortBy === 'name-asc') {
      orderBy = { name: 'asc' };
    } else if (filters.sortBy === 'name-desc') {
      orderBy = { name: 'desc' };
    } else {
      orderBy = { createdAt: 'desc' };
    }


    const [items, total]: [ProductWithRelations[], number] = await Promise.all([
      this.db.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: [orderBy, { id: 'asc' }],
        include: {
          category: true,
          images: {
            orderBy: [{ isPrimary: 'desc' }, { displayOrder: 'asc' }],
          },
          variants: {
            include: {
              inventory: true,
              images: true,
            },
          },
        },
      }),
      this.db.product.count({ where }),
    ]);

    return {
      items: items.map((p: ProductWithRelations) => this.mapToEntity(p)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getBySlug(slug: string, includeDeleted = false): Promise<ProductEntity | null> {
    const normalizedName = slug.replace(/-/g, ' ');
    const product: ProductWithRelations | null = await this.db.product.findFirst({
      where: {
        OR: [
          { id: slug },
          { name: { equals: normalizedName, mode: 'insensitive' } },
        ],
      },
      include: {
        category: true,
        images: {
          orderBy: [{ isPrimary: 'desc' }, { displayOrder: 'asc' }],
        },
        variants: {
          include: {
            inventory: true,
            images: true,
          },
        },
      },
    });

    if (!product || (!includeDeleted && product.deletedAt !== null)) {
      return null;
    }

    return this.mapToEntity(product);
  }

  async getById(id: string, includeDeleted = false): Promise<ProductEntity | null> {
    const product: ProductWithRelations | null = await this.db.product.findUnique({
      where: { id },
      include: {
        category: true,
        images: {
          orderBy: [{ isPrimary: 'desc' }, { displayOrder: 'asc' }],
        },
        variants: {
          include: {
            inventory: true,
            images: true,
          },
        },
      },
    });

    if (!product || (!includeDeleted && product.deletedAt !== null)) {
      return null;
    }

    return this.mapToEntity(product);
  }

  async create(data: {
    name: string;
    description?: string | null;
    basePrice: number;
    categoryId: string;
  }): Promise<ProductEntity> {
    const created: ProductWithRelations = await this.db.product.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        basePrice: data.basePrice,
        categoryId: data.categoryId,
      },
      include: {
        category: true,
        images: true,
        variants: {
          include: { inventory: true, images: true },
        },
      },
    });

    return this.mapToEntity(created);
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
    const updated: ProductWithRelations = await this.db.product.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.basePrice !== undefined && { basePrice: data.basePrice }),
        ...(data.categoryId !== undefined && { categoryId: data.categoryId }),
      },
      include: {
        category: true,
        images: true,
        variants: {
          include: { inventory: true, images: true },
        },
      },
    });

    return this.mapToEntity(updated);
  }

  async getRelated(productId: string, categoryId: string, limit = 4): Promise<ProductEntity[]> {
    const products = await this.db.product.findMany({
      where: {
        categoryId,
        id: { not: productId },
        deletedAt: null,
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        category: true,
        images: {
          orderBy: [{ isPrimary: 'desc' }, { displayOrder: 'asc' }],
        },
        variants: {
          include: { inventory: true, images: true },
        },
      },
    });

    return products.map((p) => this.mapToEntity(p));
  }

  async getByIds(ids: string[]): Promise<ProductEntity[]> {
    if (!ids || ids.length === 0) {
      return [];
    }

    const products = await this.db.product.findMany({
      where: {
        id: { in: ids },
        deletedAt: null,
      },
      include: {
        category: true,
        images: {
          orderBy: [{ isPrimary: 'desc' }, { displayOrder: 'asc' }],
        },
        variants: {
          include: { inventory: true, images: true },
        },
      },
    });

    return products.map((p) => this.mapToEntity(p));
  }


  async softDelete(id: string): Promise<ProductEntity> {
    const deleted: ProductWithRelations = await this.db.product.update({
      where: { id },
      data: { deletedAt: new Date() },
      include: {
        category: true,
        images: true,
        variants: {
          include: { inventory: true, images: true },
        },
      },
    });

    return this.mapToEntity(deleted);
  }


  private mapToEntity(p: ProductWithRelations): ProductEntity {
    return {
      id: p.id,
      name: p.name,
      description: p.description,
      basePrice: p.basePrice,
      categoryId: p.categoryId,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      deletedAt: p.deletedAt,
      category: p.category
        ? {
            id: p.category.id,
            name: p.category.name,
            slug: p.category.slug,
            parentId: p.category.parentId,
          }
        : undefined,
      images: p.images?.map((img) => ({
        id: img.id,
        productId: img.productId,
        variantId: img.variantId,
        url: img.url,
        altText: img.altText,
        displayOrder: img.displayOrder,
        isPrimary: img.isPrimary,
        createdAt: img.createdAt,
      })),
      variants: p.variants?.map((v: VariantWithRelations) => ({
        id: v.id,
        productId: v.productId,
        color: v.color,
        size: v.size,
        sku: v.sku,
        deletedAt: v.deletedAt,
        images: v.images?.map((img) => ({
          id: img.id,
          productId: img.productId,
          variantId: img.variantId,
          url: img.url,
          altText: img.altText,
          displayOrder: img.displayOrder,
          isPrimary: img.isPrimary,
          createdAt: img.createdAt,
        })),
        inventory: v.inventory
          ? {
              id: v.inventory.id,
              variantId: v.inventory.variantId,
              quantity: v.inventory.quantity,
              lowStockThreshold: v.inventory.lowStockThreshold,
            }
          : null,
      })),
    };
  }
}

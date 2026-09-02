import { BasePrismaRepository, type PrismaClientOrTx } from './base.prisma.repository';
import type { ICategoryRepository } from '../interfaces/category.repository.interface';
import type { CategoryEntity } from '../interfaces/types';
import type { Category, Prisma } from '@prisma/client';

type CategoryWithChildren = Prisma.CategoryGetPayload<{
  include: {
    children: true;
  };
}>;

type CategoryWithChildrenAndParent = Prisma.CategoryGetPayload<{
  include: {
    children: true;
    parent: true;
  };
}>;

/**
 * Prisma implementation of ICategoryRepository
 */
export class PrismaCategoryRepository extends BasePrismaRepository implements ICategoryRepository {
  constructor(db: PrismaClientOrTx) {
    super(db);
  }

  async getTree(): Promise<CategoryEntity[]> {
    const categories: CategoryWithChildren[] = await this.db.category.findMany({
      where: { parentId: null },
      include: {
        children: true,
      },
      orderBy: { name: 'asc' },
    });

    return categories.map((cat: CategoryWithChildren): CategoryEntity => ({
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      parentId: cat.parentId,
      children: cat.children.map((child: Category): CategoryEntity => ({
        id: child.id,
        name: child.name,
        slug: child.slug,
        parentId: child.parentId,
      })),
    }));
  }

  async getBySlug(slug: string): Promise<CategoryEntity | null> {
    const cat: CategoryWithChildrenAndParent | null = await this.db.category.findUnique({
      where: { slug },
      include: {
        children: true,
        parent: true,
      },
    });

    if (!cat) return null;

    return {
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      parentId: cat.parentId,
      children: cat.children.map((child: Category): CategoryEntity => ({
        id: child.id,
        name: child.name,
        slug: child.slug,
        parentId: child.parentId,
      })),
      parent: cat.parent
        ? {
            id: cat.parent.id,
            name: cat.parent.name,
            slug: cat.parent.slug,
            parentId: cat.parent.parentId,
          }
        : null,
    };
  }

  async getById(id: string): Promise<CategoryEntity | null> {
    const cat: CategoryWithChildrenAndParent | null = await this.db.category.findUnique({
      where: { id },
      include: {
        children: true,
        parent: true,
      },
    });

    if (!cat) return null;

    return {
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      parentId: cat.parentId,
      children: cat.children.map((child: Category): CategoryEntity => ({
        id: child.id,
        name: child.name,
        slug: child.slug,
        parentId: child.parentId,
      })),
      parent: cat.parent
        ? {
            id: cat.parent.id,
            name: cat.parent.name,
            slug: cat.parent.slug,
            parentId: cat.parent.parentId,
          }
        : null,
    };
  }

  async create(data: { name: string; slug: string; parentId?: string | null }): Promise<CategoryEntity> {
    const created: Category = await this.db.category.create({
      data: {
        name: data.name,
        slug: data.slug,
        parentId: data.parentId ?? null,
      },
    });

    return {
      id: created.id,
      name: created.name,
      slug: created.slug,
      parentId: created.parentId,
    };
  }

  async update(
    id: string,
    data: Partial<{ name: string; slug: string; parentId?: string | null }>,
  ): Promise<CategoryEntity> {
    const updated: Category = await this.db.category.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.slug !== undefined && { slug: data.slug }),
        ...(data.parentId !== undefined && { parentId: data.parentId }),
      },
    });

    return {
      id: updated.id,
      name: updated.name,
      slug: updated.slug,
      parentId: updated.parentId,
    };
  }

  async delete(id: string): Promise<void> {
    await this.db.category.delete({
      where: { id },
    });
  }

  async hasProducts(categoryId: string): Promise<boolean> {
    const count = await this.db.product.count({
      where: { categoryId, deletedAt: null },
    });
    return count > 0;
  }
}

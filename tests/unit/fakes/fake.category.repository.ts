import type { ICategoryRepository } from '@/lib/repositories/interfaces/category.repository.interface';
import type { CategoryEntity } from '@/lib/repositories/interfaces/types';

export class FakeCategoryRepository implements ICategoryRepository {
  public categories: CategoryEntity[] = [];

  async getTree(): Promise<CategoryEntity[]> {
    const buildBranch = (parentId: string | null): CategoryEntity[] => {
      return this.categories
        .filter((c) => c.parentId === parentId)
        .map((c) => ({
          ...c,
          children: buildBranch(c.id),
        }));
    };
    return buildBranch(null);
  }

  async getBySlug(slug: string): Promise<CategoryEntity | null> {
    const cat = this.categories.find((c) => c.slug === slug);
    if (!cat) return null;
    return {
      ...cat,
      children: this.categories.filter((c) => c.parentId === cat.id),
      parent: this.categories.find((c) => c.id === cat.parentId) ?? null,
    };
  }

  async getById(id: string): Promise<CategoryEntity | null> {
    const cat = this.categories.find((c) => c.id === id);
    if (!cat) return null;
    return {
      ...cat,
      children: this.categories.filter((c) => c.parentId === cat.id),
      parent: this.categories.find((c) => c.id === cat.parentId) ?? null,
    };
  }

  async create(data: { name: string; slug: string; parentId?: string | null }): Promise<CategoryEntity> {
    const cat: CategoryEntity = {
      id: `cat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: data.name,
      slug: data.slug,
      parentId: data.parentId ?? null,
    };
    this.categories.push(cat);
    return cat;
  }

  async update(
    id: string,
    data: Partial<{ name: string; slug: string; parentId?: string | null }>,
  ): Promise<CategoryEntity> {
    const idx = this.categories.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Category not found');
    const existing = this.categories[idx]!;
    const updated: CategoryEntity = {
      ...existing,
      ...(data.name !== undefined && { name: data.name }),
      ...(data.slug !== undefined && { slug: data.slug }),
      ...(data.parentId !== undefined && { parentId: data.parentId }),
    };
    this.categories[idx] = updated;
    return updated;
  }

  async delete(id: string): Promise<void> {
    this.categories = this.categories.filter((c) => c.id !== id);
  }

  async hasProducts(categoryId: string): Promise<boolean> {
    void categoryId;
    return false;
  }
}

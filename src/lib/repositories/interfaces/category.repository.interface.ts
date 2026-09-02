import type { CategoryEntity } from './types';

/**
 * Interface for Category Data Access
 */
export interface ICategoryRepository {
  /**
   * Retrieves the category tree including subcategories.
   */
  getTree(): Promise<CategoryEntity[]>;

  /**
   * Finds a category by its unique URL slug.
   */
  getBySlug(slug: string): Promise<CategoryEntity | null>;

  /**
   * Finds a category by its ID.
   */
  getById(id: string): Promise<CategoryEntity | null>;

  /**
   * Creates a new category.
   */
  create(data: { name: string; slug: string; parentId?: string | null }): Promise<CategoryEntity>;

  /**
   * Updates an existing category.
   */
  update(id: string, data: Partial<{ name: string; slug: string; parentId?: string | null }>): Promise<CategoryEntity>;

  /**
   * Deletes a category by ID.
   */
  delete(id: string): Promise<void>;

  /**
   * Checks whether any active products are associated with this category.
   */
  hasProducts(categoryId: string): Promise<boolean>;
}

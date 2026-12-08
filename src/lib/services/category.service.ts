import type { ICategoryRepository } from '../repositories/interfaces/category.repository.interface';
import type { CategoryEntity } from '../repositories/interfaces/types';
import { CategoryHasChildrenError, CategoryHasProductsError, CategoryNotFoundError } from '../errors';
import {
  validate,
  createCategorySchema,
  updateCategorySchema,
  getCategoryBySlugSchema,
  getCategoryByIdSchema,
  deleteCategorySchema,
  type CreateCategoryInput,
  type UpdateCategoryInput,
} from '../validations';

function flattenCategories(nodes: CategoryEntity[]): CategoryEntity[] {
  return nodes.flatMap((node) => [node, ...flattenCategories(node.children ?? [])]);
}

/**
 * Category Business Logic Service
 * Orchestrates category hierarchy, tree listing, recursive descendant discovery, and administrative mutations.
 */
export class CategoryService {
  constructor(private readonly categoryRepo: ICategoryRepository) {}

  /**
   * Retrieves full hierarchical category tree with children.
   */
  async getTree(): Promise<CategoryEntity[]> {
    return this.categoryRepo.getTree();
  }

  /**
   * Retrieves category by slug. Throws CategoryNotFoundError if not found.
   */
  async getBySlug(slug: string): Promise<CategoryEntity> {
    const validated = validate(getCategoryBySlugSchema, { slug });
    const category = await this.categoryRepo.getBySlug(validated.slug);

    if (!category) {
      throw new CategoryNotFoundError(slug);
    }

    return category;
  }

  /**
   * Retrieves category by ID. Throws CategoryNotFoundError if not found.
   */
  async getById(id: string): Promise<CategoryEntity> {
    const validated = validate(getCategoryByIdSchema, { id });
    const category = await this.categoryRepo.getById(validated.id);

    if (!category) {
      throw new CategoryNotFoundError(id);
    }

    return category;
  }

  /**
   * Recursively resolves all descendant category IDs (self + all subcategories) for a given category slug or ID.
   * Enables parent category browsing (e.g. 'Erkek' / 'Men') to fetch all nested products.
   */
  async getDescendantCategoryIds(slugOrId: string, preloaded?: CategoryEntity[]): Promise<string[]> {
    const tree = preloaded ?? await this.getTree();
    const all = flattenCategories(tree);
    const root = all.find((node) => node.slug === slugOrId) ?? all.find((node) => node.id === slugOrId);
    return root ? flattenCategories([root]).map(({ id }) => id) : [];
  }

  /** Finds an exact category slug in a tree already loaded for the storefront. */
  getCategoryInTree(tree: CategoryEntity[], slug: string): CategoryEntity | undefined {
    return flattenCategories(tree).find((category) => category.slug === slug);
  }

  /**
   * Creates a new top-level or sub-category.
   */
  async create(input: CreateCategoryInput): Promise<CategoryEntity> {
    const validated = validate(createCategorySchema, input);

    if (validated.parentId) {
      const parent = await this.categoryRepo.getById(validated.parentId);
      if (!parent) {
        throw new CategoryNotFoundError(validated.parentId);
      }
    }

    return this.categoryRepo.create({
      name: validated.name,
      slug: validated.slug,
      parentId: validated.parentId ?? null,
    });
  }

  /**
   * Updates an existing category.
   */
  async update(id: string, input: Omit<UpdateCategoryInput, 'id'>): Promise<CategoryEntity> {
    const validated = validate(updateCategorySchema, { id, ...input });
    const existing = await this.categoryRepo.getById(validated.id);

    if (!existing) {
      throw new CategoryNotFoundError(validated.id);
    }

    if (validated.parentId && validated.parentId === validated.id) {
      throw new Error('A category cannot be its own parent');
    }

    if (validated.parentId) {
      const parent = await this.categoryRepo.getById(validated.parentId);
      if (!parent) {
        throw new CategoryNotFoundError(validated.parentId);
      }
    }

    return this.categoryRepo.update(validated.id, {
      name: validated.name,
      slug: validated.slug,
      parentId: validated.parentId,
    });
  }

  /**
   * Deletes a category by ID. Enforces hierarchy integrity and prevents deleting categories with children or products.
   */
  async delete(id: string): Promise<void> {
    const validated = validate(deleteCategorySchema, { id });
    const existing = await this.categoryRepo.getById(validated.id);

    if (!existing) {
      throw new CategoryNotFoundError(validated.id);
    }

    if (existing.children && existing.children.length > 0) {
      throw new CategoryHasChildrenError(validated.id);
    }

    const hasProducts = await this.categoryRepo.hasProducts(validated.id);
    if (hasProducts) {
      throw new CategoryHasProductsError(validated.id);
    }

    await this.categoryRepo.delete(validated.id);
  }
}

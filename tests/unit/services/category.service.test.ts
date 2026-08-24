import { describe, it, expect, beforeEach } from 'vitest';
import { CategoryService } from '@/lib/services/category.service';
import { FakeCategoryRepository } from '../fakes/fake.category.repository';
import { CategoryHasChildrenError, CategoryNotFoundError, ValidationError } from '@/lib/errors';

describe('CategoryService (Unit)', () => {
  let categoryRepo: FakeCategoryRepository;
  let categoryService: CategoryService;

  beforeEach(() => {
    categoryRepo = new FakeCategoryRepository();
    categoryService = new CategoryService(categoryRepo);
  });

  describe('getTree()', () => {
    it('returns hierarchical categories with nested children', async () => {
      const men = await categoryRepo.create({ name: 'Men', slug: 'men' });
      await categoryRepo.create({ name: 'Shirts', slug: 'shirts', parentId: men.id });

      const tree = await categoryService.getTree();
      expect(tree).toHaveLength(1);
      expect(tree[0]!.name).toBe('Men');
      expect(tree[0]!.children).toHaveLength(1);
      expect(tree[0]!.children![0]!.name).toBe('Shirts');
    });
  });

  describe('getDescendantCategoryIds()', () => {
    it('returns self ID and all nested descendant IDs recursively', async () => {
      const men = await categoryRepo.create({ name: 'Erkek', slug: 'erkek' });
      const topwear = await categoryRepo.create({ name: 'Ust Giyim', slug: 'ust-giyim', parentId: men.id });
      const shirts = await categoryRepo.create({ name: 'Gomlek', slug: 'gomlek', parentId: topwear.id });

      const ids = await categoryService.getDescendantCategoryIds('erkek');
      expect(ids).toHaveLength(3);
      expect(ids).toContain(men.id);
      expect(ids).toContain(topwear.id);
      expect(ids).toContain(shirts.id);
    });

    it('returns empty array when category slug does not exist', async () => {
      const ids = await categoryService.getDescendantCategoryIds('non-existent');
      expect(ids).toEqual([]);
    });
  });

  describe('getBySlug()', () => {
    it('returns category when valid slug exists', async () => {
      await categoryRepo.create({ name: 'Women', slug: 'women' });
      const found = await categoryService.getBySlug('women');
      expect(found.name).toBe('Women');
    });

    it('throws CategoryNotFoundError when slug does not exist', async () => {
      await expect(categoryService.getBySlug('non-existent')).rejects.toThrow(CategoryNotFoundError);
    });
  });

  describe('getById()', () => {
    it('returns category when valid id exists', async () => {
      const created = await categoryRepo.create({ name: 'Dresses', slug: 'dresses' });
      const found = await categoryService.getById(created.id);
      expect(found.id).toBe(created.id);
    });

    it('throws CategoryNotFoundError when id does not exist', async () => {
      await expect(categoryService.getById('non-existent-id')).rejects.toThrow(CategoryNotFoundError);
    });
  });

  describe('create()', () => {
    it('creates top-level category with valid input', async () => {
      const created = await categoryService.create({ name: 'Pants', slug: 'pants' });
      expect(created.name).toBe('Pants');
      expect(created.slug).toBe('pants');
      expect(created.parentId).toBeNull();
    });

    it('creates sub-category when parent exists', async () => {
      const parent = await categoryRepo.create({ name: 'Men', slug: 'men' });
      const sub = await categoryService.create({ name: 'Jeans', slug: 'jeans', parentId: parent.id });
      expect(sub.parentId).toBe(parent.id);
    });

    it('throws CategoryNotFoundError when parent does not exist', async () => {
      await expect(
        categoryService.create({ name: 'Jeans', slug: 'jeans', parentId: 'fake-parent' }),
      ).rejects.toThrow(CategoryNotFoundError);
    });

    it('throws ValidationError when slug contains invalid characters', async () => {
      await expect(
        categoryService.create({ name: 'Jeans', slug: 'Jeans & Pants!' }),
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('update()', () => {
    it('updates category successfully', async () => {
      const created = await categoryRepo.create({ name: 'Old Name', slug: 'old-name' });
      const updated = await categoryService.update(created.id, { name: 'New Name', slug: 'new-name' });
      expect(updated.name).toBe('New Name');
      expect(updated.slug).toBe('new-name');
    });

    it('throws error when trying to set parent to itself', async () => {
      const created = await categoryRepo.create({ name: 'Self Parent', slug: 'self-parent' });
      await expect(
        categoryService.update(created.id, { parentId: created.id }),
      ).rejects.toThrow('A category cannot be its own parent');
    });
  });

  describe('delete()', () => {
    it('deletes category successfully when it has no children', async () => {
      const created = await categoryRepo.create({ name: 'Delete Me', slug: 'delete-me' });
      await categoryService.delete(created.id);
      const tree = await categoryService.getTree();
      expect(tree).toHaveLength(0);
    });

    it('rejects deletion and throws CategoryHasChildrenError when category has subcategories', async () => {
      const parent = await categoryRepo.create({ name: 'Parent Category', slug: 'parent-cat' });
      await categoryRepo.create({ name: 'Child Category', slug: 'child-cat', parentId: parent.id });

      await expect(categoryService.delete(parent.id)).rejects.toThrow(CategoryHasChildrenError);
    });

    it('throws CategoryNotFoundError when deleting non-existent category', async () => {
      await expect(categoryService.delete('non-existent-id')).rejects.toThrow(CategoryNotFoundError);
    });
  });
});

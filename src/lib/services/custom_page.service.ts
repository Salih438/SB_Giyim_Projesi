import type { ICustomPageRepository } from '../repositories/interfaces/cms.repository.interface';
import type { CustomPageEntity } from '../repositories/interfaces/types';
import {
  validate,
  customPageSchema,
  updateCustomPageSchema,
  type CustomPageInput,
  type UpdateCustomPageInput,
} from '../validations';

/**
 * Custom Pages CMS Service
 * Manages static content and legal pages (About Us, Privacy Policy, Terms, etc.).
 */
export class CustomPageService {
  constructor(private readonly pageRepo: ICustomPageRepository) {}

  async getBySlug(slug: string, includeUnpublished = false): Promise<CustomPageEntity | null> {
    return this.pageRepo.getBySlug(slug, includeUnpublished);
  }

  async getById(id: string): Promise<CustomPageEntity | null> {
    return this.pageRepo.getById(id);
  }

  async listAll(includeUnpublished = true): Promise<CustomPageEntity[]> {
    return this.pageRepo.listAll(includeUnpublished);
  }

  async create(data: CustomPageInput): Promise<CustomPageEntity> {
    const validated = validate(customPageSchema, data);
    return this.pageRepo.create(validated);
  }

  async update(id: string, data: Omit<UpdateCustomPageInput, 'id'>): Promise<CustomPageEntity> {
    const validated = validate(updateCustomPageSchema, { id, ...data });
    return this.pageRepo.update(validated.id, validated);
  }

  async delete(id: string): Promise<void> {
    return this.pageRepo.delete(id);
  }
}

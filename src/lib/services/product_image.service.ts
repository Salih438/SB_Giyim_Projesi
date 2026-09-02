import type { IProductImageRepository } from '../repositories/interfaces/cms.repository.interface';
import type { ProductImageEntity } from '../repositories/interfaces/types';
import { validate, productImageSchema, type ProductImageInput } from '../validations';

/**
 * Product Image Media Service
 * Manages gallery photos, variant color linkings, and primary cover assignments.
 */
export class ProductImageService {
  constructor(private readonly imageRepo: IProductImageRepository) {}

  async listByProduct(productId: string): Promise<ProductImageEntity[]> {
    return this.imageRepo.listByProduct(productId);
  }

  async add(data: ProductImageInput): Promise<ProductImageEntity> {
    const validated = validate(productImageSchema, data);
    return this.imageRepo.create(validated);
  }

  async delete(id: string): Promise<void> {
    return this.imageRepo.delete(id);
  }

  async deleteByProduct(productId: string): Promise<void> {
    return this.imageRepo.deleteByProduct(productId);
  }

  async setPrimary(productId: string, imageId: string): Promise<void> {
    return this.imageRepo.setPrimary(productId, imageId);
  }
}

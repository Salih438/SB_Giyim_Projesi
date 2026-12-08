import type { IProductImageRepository } from '../repositories/interfaces/cms.repository.interface';
import type { ProductImageEntity } from '../repositories/interfaces/types';
import { validate, productImageSchema, type ProductImageInput } from '../validations';
import { ValidationError } from '../errors';

type GalleryImage = Omit<ProductImageInput, 'productId' | 'variantId'> & { id?: string };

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

  /** Saves the gallery while retaining the identity and variant of each surviving image. */
  async saveGallery(productId: string, images: GalleryImage[]): Promise<void> {
    const current = await this.imageRepo.listByProduct(productId);
    const retained = new Set(images.flatMap(({ id }) => id ? [id] : []));
    if ([...retained].some((id) => !current.some((image) => image.id === id))) {
      throw new ValidationError('Görseller değişti. Ürünü yenileyip tekrar deneyin.');
    }
    for (const image of current) {
      if (!retained.has(image.id)) await this.imageRepo.delete(image.id);
    }
    for (const { id, ...data } of images) {
      if (id) await this.imageRepo.update(id, data);
      else await this.add({ productId, ...data });
    }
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

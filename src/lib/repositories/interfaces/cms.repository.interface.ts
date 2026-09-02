import type { CustomPageEntity, SiteSettingEntity, ProductImageEntity } from './types';

export interface ISiteSettingRepository {
  get(key: string): Promise<string | null>;
  getAll(): Promise<Record<string, string>>;
  set(key: string, value: string): Promise<SiteSettingEntity>;
  setMany(settings: Record<string, string>): Promise<void>;
}

export interface ICustomPageRepository {
  getBySlug(slug: string, includeUnpublished?: boolean): Promise<CustomPageEntity | null>;
  getById(id: string): Promise<CustomPageEntity | null>;
  listAll(includeUnpublished?: boolean): Promise<CustomPageEntity[]>;
  create(data: { slug: string; title: string; content: string; isPublished?: boolean }): Promise<CustomPageEntity>;
  update(
    id: string,
    data: Partial<{ slug: string; title: string; content: string; isPublished: boolean }>,
  ): Promise<CustomPageEntity>;
  delete(id: string): Promise<void>;
}

export interface IProductImageRepository {
  listByProduct(productId: string): Promise<ProductImageEntity[]>;
  create(data: {
    productId: string;
    variantId?: string | null;
    url: string;
    altText?: string | null;
    displayOrder?: number;
    isPrimary?: boolean;
  }): Promise<ProductImageEntity>;
  update(
    id: string,
    data: Partial<{
      variantId?: string | null;
      url?: string;
      altText?: string | null;
      displayOrder?: number;
      isPrimary?: boolean;
    }>,
  ): Promise<ProductImageEntity>;
  delete(id: string): Promise<void>;
  deleteByProduct(productId: string): Promise<void>;
  setPrimary(productId: string, imageId: string): Promise<void>;
}

import type {
  ISiteSettingRepository,
  ICustomPageRepository,
  IProductImageRepository,
} from '@/lib/repositories/interfaces/cms.repository.interface';
import type { CustomPageEntity, SiteSettingEntity, ProductImageEntity } from '@/lib/repositories/interfaces/types';

export class FakeSiteSettingRepository implements ISiteSettingRepository {
  public settings: Map<string, string> = new Map();

  async get(key: string): Promise<string | null> {
    return this.settings.get(key) ?? null;
  }

  async getAll(): Promise<Record<string, string>> {
    const result: Record<string, string> = {};
    for (const [k, v] of this.settings.entries()) {
      result[k] = v;
    }
    return result;
  }

  async set(key: string, value: string): Promise<SiteSettingEntity> {
    this.settings.set(key, value);
    return {
      id: `set_${key}`,
      key,
      value,
      updatedAt: new Date(),
    };
  }

  async setMany(settings: Record<string, string>): Promise<void> {
    for (const [k, v] of Object.entries(settings)) {
      this.settings.set(k, v);
    }
  }
}

export class FakeCustomPageRepository implements ICustomPageRepository {
  public pages: CustomPageEntity[] = [];

  async getBySlug(slug: string, includeUnpublished = false): Promise<CustomPageEntity | null> {
    const page = this.pages.find((p) => p.slug === slug);
    if (!page || (!includeUnpublished && !page.isPublished)) return null;
    return { ...page };
  }

  async getById(id: string): Promise<CustomPageEntity | null> {
    const page = this.pages.find((p) => p.id === id);
    return page ? { ...page } : null;
  }

  async listAll(includeUnpublished = true): Promise<CustomPageEntity[]> {
    return this.pages
      .filter((p) => includeUnpublished || p.isPublished)
      .map((p) => ({ ...p }));
  }

  async create(data: {
    slug: string;
    title: string;
    content: string;
    isPublished?: boolean;
  }): Promise<CustomPageEntity> {
    const page: CustomPageEntity = {
      id: `page_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      slug: data.slug,
      title: data.title,
      content: data.content,
      isPublished: data.isPublished ?? true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.pages.push(page);
    return { ...page };
  }

  async update(
    id: string,
    data: Partial<{ slug: string; title: string; content: string; isPublished: boolean }>,
  ): Promise<CustomPageEntity> {
    const idx = this.pages.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Page not found');
    const existing = this.pages[idx]!;
    const updated: CustomPageEntity = {
      ...existing,
      ...(data.slug !== undefined && { slug: data.slug }),
      ...(data.title !== undefined && { title: data.title }),
      ...(data.content !== undefined && { content: data.content }),
      ...(data.isPublished !== undefined && { isPublished: data.isPublished }),
      updatedAt: new Date(),
    };
    this.pages[idx] = updated;
    return { ...updated };
  }

  async delete(id: string): Promise<void> {
    this.pages = this.pages.filter((p) => p.id !== id);
  }
}

export class FakeProductImageRepository implements IProductImageRepository {
  public images: ProductImageEntity[] = [];

  async listByProduct(productId: string): Promise<ProductImageEntity[]> {
    return this.images.filter((img) => img.productId === productId).map((img) => ({ ...img }));
  }

  async create(data: {
    productId: string;
    variantId?: string | null;
    url: string;
    altText?: string | null;
    displayOrder?: number;
    isPrimary?: boolean;
  }): Promise<ProductImageEntity> {
    if (data.isPrimary) {
      for (const img of this.images) {
        if (img.productId === data.productId) img.isPrimary = false;
      }
    }

    const created: ProductImageEntity = {
      id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      productId: data.productId,
      variantId: data.variantId ?? null,
      url: data.url,
      altText: data.altText ?? null,
      displayOrder: data.displayOrder ?? 0,
      isPrimary: data.isPrimary ?? false,
      createdAt: new Date(),
    };
    this.images.push(created);
    return { ...created };
  }

  async update(
    id: string,
    data: Partial<{
      variantId?: string | null;
      url?: string;
      altText?: string | null;
      displayOrder?: number;
      isPrimary?: boolean;
    }>,
  ): Promise<ProductImageEntity> {
    const idx = this.images.findIndex((img) => img.id === id);
    if (idx === -1) throw new Error('Image not found');
    const existing = this.images[idx]!;
    const updated: ProductImageEntity = {
      ...existing,
      ...(data.variantId !== undefined && { variantId: data.variantId }),
      ...(data.url !== undefined && { url: data.url }),
      ...(data.altText !== undefined && { altText: data.altText }),
      ...(data.displayOrder !== undefined && { displayOrder: data.displayOrder }),
      ...(data.isPrimary !== undefined && { isPrimary: data.isPrimary }),
    };
    this.images[idx] = updated;
    return { ...updated };
  }

  async delete(id: string): Promise<void> {
    this.images = this.images.filter((img) => img.id !== id);
  }

  async deleteByProduct(productId: string): Promise<void> {
    this.images = this.images.filter((img) => img.productId !== productId);
  }

  async setPrimary(productId: string, imageId: string): Promise<void> {
    for (const img of this.images) {
      if (img.productId === productId) {
        img.isPrimary = img.id === imageId;
      }
    }
  }
}

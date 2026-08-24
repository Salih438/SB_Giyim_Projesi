import type { IVariantRepository } from '@/lib/repositories/interfaces/variant.repository.interface';
import type { VariantEntity } from '@/lib/repositories/interfaces/types';

export class FakeVariantRepository implements IVariantRepository {
  public variants: VariantEntity[] = [];

  async getById(id: string): Promise<VariantEntity | null> {
    return this.variants.find((v) => v.id === id) ?? null;
  }

  async getBySku(sku: string): Promise<VariantEntity | null> {
    return this.variants.find((v) => v.sku === sku) ?? null;
  }

  async listByProduct(productId: string): Promise<VariantEntity[]> {
    return this.variants.filter((v) => v.productId === productId);
  }

  async create(data: {
    productId: string;
    color: string;
    size: string;
    sku: string;
  }): Promise<VariantEntity> {
    const v: VariantEntity = {
      id: `var_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      productId: data.productId,
      color: data.color,
      size: data.size,
      sku: data.sku,
    };
    this.variants.push(v);
    return v;
  }

  async update(
    id: string,
    data: Partial<{
      color: string;
      size: string;
      sku: string;
    }>,
  ): Promise<VariantEntity> {
    const idx = this.variants.findIndex((v) => v.id === id);
    if (idx === -1) throw new Error('Variant not found');
    const existing = this.variants[idx]!;
    const updated: VariantEntity = {
      ...existing,
      ...(data.color !== undefined && { color: data.color }),
      ...(data.size !== undefined && { size: data.size }),
      ...(data.sku !== undefined && { sku: data.sku }),
    };
    this.variants[idx] = updated;
    return updated;
  }
}

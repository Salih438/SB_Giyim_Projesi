import { BasePrismaRepository, type PrismaClientOrTx } from './base.prisma.repository';
import type { IProductImageRepository } from '../interfaces/cms.repository.interface';
import type { ProductImageEntity } from '../interfaces/types';
import type { Prisma } from '@prisma/client';

export class PrismaProductImageRepository extends BasePrismaRepository implements IProductImageRepository {
  constructor(db: PrismaClientOrTx) {
    super(db);
  }

  async listByProduct(productId: string): Promise<ProductImageEntity[]> {
    const images = await this.db.productImage.findMany({
      where: { productId },
      orderBy: [{ isPrimary: 'desc' }, { displayOrder: 'asc' }, { createdAt: 'asc' }],
    });

    return images.map((img: Prisma.ProductImageGetPayload<object>) => this.mapToEntity(img));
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
      await this.db.productImage.updateMany({
        where: { productId: data.productId },
        data: { isPrimary: false },
      });
    }

    const created = await this.db.productImage.create({
      data: {
        productId: data.productId,
        variantId: data.variantId ?? null,
        url: data.url,
        altText: data.altText ?? null,
        displayOrder: data.displayOrder ?? 0,
        isPrimary: data.isPrimary ?? false,
      },
    });

    return this.mapToEntity(created);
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
    if (data.isPrimary) {
      const existing = await this.db.productImage.findUnique({ where: { id } });
      if (existing) {
        await this.db.productImage.updateMany({
          where: { productId: existing.productId },
          data: { isPrimary: false },
        });
      }
    }

    const updated = await this.db.productImage.update({
      where: { id },
      data: {
        ...(data.variantId !== undefined && { variantId: data.variantId }),
        ...(data.url !== undefined && { url: data.url }),
        ...(data.altText !== undefined && { altText: data.altText }),
        ...(data.displayOrder !== undefined && { displayOrder: data.displayOrder }),
        ...(data.isPrimary !== undefined && { isPrimary: data.isPrimary }),
      },
    });

    return this.mapToEntity(updated);
  }

  async delete(id: string): Promise<void> {
    await this.db.productImage.delete({
      where: { id },
    });
  }

  async deleteByProduct(productId: string): Promise<void> {
    await this.db.productImage.deleteMany({
      where: { productId },
    });
  }

  async setPrimary(productId: string, imageId: string): Promise<void> {
    await this.db.productImage.updateMany({
      where: { productId },
      data: { isPrimary: false },
    });

    await this.db.productImage.update({
      where: { id: imageId },
      data: { isPrimary: true },
    });
  }

  private mapToEntity(img: {
    id: string;
    productId: string;
    variantId: string | null;
    url: string;
    altText: string | null;
    displayOrder: number;
    isPrimary: boolean;
    createdAt: Date;
  }): ProductImageEntity {
    return {
      id: img.id,
      productId: img.productId,
      variantId: img.variantId,
      url: img.url,
      altText: img.altText,
      displayOrder: img.displayOrder,
      isPrimary: img.isPrimary,
      createdAt: img.createdAt,
    };
  }
}

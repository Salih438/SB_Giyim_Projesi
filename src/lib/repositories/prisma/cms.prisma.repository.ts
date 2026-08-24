import { BasePrismaRepository, type PrismaClientOrTx } from './base.prisma.repository';
import type {
  ISiteSettingRepository,
  ICustomPageRepository,
} from '../interfaces/cms.repository.interface';
import type { CustomPageEntity, SiteSettingEntity } from '../interfaces/types';

export class PrismaSiteSettingRepository extends BasePrismaRepository implements ISiteSettingRepository {
  constructor(db: PrismaClientOrTx) {
    super(db);
  }

  async get(key: string): Promise<string | null> {
    const setting = await this.db.siteSetting.findUnique({
      where: { key },
    });
    return setting ? setting.value : null;
  }

  async getAll(): Promise<Record<string, string>> {
    const settings = await this.db.siteSetting.findMany();
    const result: Record<string, string> = {};
    for (const s of settings) {
      result[s.key] = s.value;
    }
    return result;
  }

  async set(key: string, value: string): Promise<SiteSettingEntity> {
    const setting = await this.db.siteSetting.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    });

    return {
      id: setting.id,
      key: setting.key,
      value: setting.value,
      updatedAt: setting.updatedAt,
    };
  }

  async setMany(settings: Record<string, string>): Promise<void> {
    await Promise.all(
      Object.entries(settings).map(([key, value]) =>
        this.db.siteSetting.upsert({
          where: { key },
          create: { key, value },
          update: { value },
        }),
      ),
    );
  }
}

export class PrismaCustomPageRepository extends BasePrismaRepository implements ICustomPageRepository {
  constructor(db: PrismaClientOrTx) {
    super(db);
  }

  async getBySlug(slug: string, includeUnpublished = false): Promise<CustomPageEntity | null> {
    const page = await this.db.customPage.findUnique({
      where: { slug },
    });

    if (!page || (!includeUnpublished && !page.isPublished)) {
      return null;
    }

    return this.mapToEntity(page);
  }

  async getById(id: string): Promise<CustomPageEntity | null> {
    const page = await this.db.customPage.findUnique({
      where: { id },
    });

    if (!page) return null;
    return this.mapToEntity(page);
  }

  async listAll(includeUnpublished = true): Promise<CustomPageEntity[]> {
    const pages = await this.db.customPage.findMany({
      where: includeUnpublished ? {} : { isPublished: true },
      orderBy: { createdAt: 'desc' },
    });

    return pages.map((p) => this.mapToEntity(p));
  }

  async create(data: {
    slug: string;
    title: string;
    content: string;
    isPublished?: boolean;
  }): Promise<CustomPageEntity> {
    const page = await this.db.customPage.create({
      data: {
        slug: data.slug,
        title: data.title,
        content: data.content,
        isPublished: data.isPublished ?? true,
      },
    });

    return this.mapToEntity(page);
  }

  async update(
    id: string,
    data: Partial<{ slug: string; title: string; content: string; isPublished: boolean }>,
  ): Promise<CustomPageEntity> {
    const page = await this.db.customPage.update({
      where: { id },
      data: {
        ...(data.slug !== undefined && { slug: data.slug }),
        ...(data.title !== undefined && { title: data.title }),
        ...(data.content !== undefined && { content: data.content }),
        ...(data.isPublished !== undefined && { isPublished: data.isPublished }),
      },
    });

    return this.mapToEntity(page);
  }

  async delete(id: string): Promise<void> {
    await this.db.customPage.delete({
      where: { id },
    });
  }

  private mapToEntity(p: {
    id: string;
    slug: string;
    title: string;
    content: string;
    isPublished: boolean;
    createdAt: Date;
    updatedAt: Date;
  }): CustomPageEntity {
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      content: p.content,
      isPublished: p.isPublished,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  }
}

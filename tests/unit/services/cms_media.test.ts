import { describe, it, expect, beforeEach } from 'vitest';
import { SiteSettingService } from '@/lib/services/site_setting.service';
import { CustomPageService } from '@/lib/services/custom_page.service';
import { ProductImageService } from '@/lib/services/product_image.service';
import {
  FakeSiteSettingRepository,
  FakeCustomPageRepository,
  FakeProductImageRepository,
} from '../fakes/fake.cms.repository';
import { ValidationError } from '@/lib/errors';

describe('Phase 6 — Dynamic Store Engine, CMS & Media Gallery', () => {
  let settingRepo: FakeSiteSettingRepository;
  let pageRepo: FakeCustomPageRepository;
  let imageRepo: FakeProductImageRepository;

  let settingService: SiteSettingService;
  let pageService: CustomPageService;
  let imageService: ProductImageService;

  beforeEach(() => {
    settingRepo = new FakeSiteSettingRepository();
    pageRepo = new FakeCustomPageRepository();
    imageRepo = new FakeProductImageRepository();

    settingService = new SiteSettingService(settingRepo);
    pageService = new CustomPageService(pageRepo);
    imageService = new ProductImageService(imageRepo);
  });

  describe('SiteSettingService', () => {
    it('sets and gets announcement bar and contact settings', async () => {
      await settingService.set('announcement_text', '🚀 500 TL Üzeri Ücretsiz Kargo');
      await settingService.set('contact_phone', '0212 555 00 00');

      const announcement = await settingService.get('announcement_text');
      expect(announcement).toBe('🚀 500 TL Üzeri Ücretsiz Kargo');

      const all = await settingService.getAll();
      expect(all['contact_phone']).toBe('0212 555 00 00');
    });

    it('returns default value when setting key does not exist', async () => {
      const val = await settingService.get('missing_key', 'Default Fallback');
      expect(val).toBe('Default Fallback');
    });

    it('sets multiple settings atomically in batch', async () => {
      await settingService.setMany({
        hero_title: 'Yeni Sezon',
        hero_subtitle: 'Şimdi Keşfedin',
        brand_slogan: 'Zamansız Şıklık',
      });

      const all = await settingService.getAll();
      expect(all['hero_title']).toBe('Yeni Sezon');
      expect(all['hero_subtitle']).toBe('Şimdi Keşfedin');
      expect(all['brand_slogan']).toBe('Zamansız Şıklık');
    });
  });

  describe('CustomPageService', () => {
    it('creates, retrieves by slug, updates and lists CMS pages', async () => {
      const page = await pageService.create({
        slug: 'hakkimizda',
        title: 'Hakkımızda',
        content: 'SB Giyim 2026 yılında kurulan öncü moda markasıdır.',
      });

      expect(page.id).toBeDefined();
      expect(page.slug).toBe('hakkimizda');

      const found = await pageService.getBySlug('hakkimizda');
      expect(found?.title).toBe('Hakkımızda');

      const updated = await pageService.update(page.id, {
        title: 'Biz Kimiz? (Hakkımızda)',
      });
      expect(updated.title).toBe('Biz Kimiz? (Hakkımızda)');

      const list = await pageService.listAll();
      expect(list).toHaveLength(1);
    });

    it('validates slug format strictly', async () => {
      await expect(
        pageService.create({
          slug: 'Invalid Slug With Spaces!',
          title: 'Title',
          content: 'Content',
        }),
      ).rejects.toThrow(ValidationError);
    });

    it('deletes CMS page successfully', async () => {
      const page = await pageService.create({
        slug: 'iade-kosullari',
        title: 'İade Koşulları',
        content: '14 gün içinde koşulsuz iade.',
      });

      await pageService.delete(page.id);
      const found = await pageService.getBySlug('iade-kosullari');
      expect(found).toBeNull();
    });
  });

  describe('ProductImageService', () => {
    it('adds multiple images, assigns primary cover, and filters by product', async () => {
      const img1 = await imageService.add({
        productId: 'prod_1',
        url: 'https://images.unsplash.com/photo-1?auto=format',
        altText: 'Front view',
        isPrimary: true,
      });

      const img2 = await imageService.add({
        productId: 'prod_1',
        url: 'https://images.unsplash.com/photo-2?auto=format',
        altText: 'Back view',
        isPrimary: false,
      });

      const images = await imageService.listByProduct('prod_1');
      expect(images).toHaveLength(2);

      // Reassign primary cover
      await imageService.setPrimary('prod_1', img2.id);
      const updatedList = await imageService.listByProduct('prod_1');
      const primary = updatedList.find((i) => i.isPrimary);
      expect(primary?.id).toBe(img2.id);
    });
  });
});

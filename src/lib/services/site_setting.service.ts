import type { ISiteSettingRepository } from '../repositories/interfaces/cms.repository.interface';
import type { SiteSettingEntity } from '../repositories/interfaces/types';
import { validate, siteSettingSchema, updateSiteSettingsSchema } from '../validations';

/**
 * Site Settings CMS Service
 * Manages key-value site configurations, announcement bars, hero banners, and contact information.
 */
export class SiteSettingService {
  constructor(private readonly settingRepo: ISiteSettingRepository) {}

  async get(key: string, defaultValue: string | null = null): Promise<string | null> {
    const value = await this.settingRepo.get(key);
    return value ?? defaultValue;
  }

  async getAll(): Promise<Record<string, string>> {
    return this.settingRepo.getAll();
  }

  async set(key: string, value: string): Promise<SiteSettingEntity> {
    const validated = validate(siteSettingSchema, { key, value });
    return this.settingRepo.set(validated.key, validated.value);
  }

  async setMany(settings: Record<string, string>): Promise<void> {
    const validated = validate(updateSiteSettingsSchema, settings);
    return this.settingRepo.setMany(validated);
  }
}

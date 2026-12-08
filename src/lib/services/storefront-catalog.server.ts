import { cache } from 'react';
import { prismaAdmin } from '../db';
import { PrismaCategoryRepository } from '../repositories/prisma/category.prisma.repository';
import { PrismaSiteSettingRepository } from '../repositories/prisma/cms.prisma.repository';
import { CategoryService } from './category.service';
import { SiteSettingService } from './site_setting.service';

const categoryService = new CategoryService(new PrismaCategoryRepository(prismaAdmin));
const settings = new SiteSettingService(new PrismaSiteSettingRepository(prismaAdmin));

/** Reuses the category tree across navigation and catalogue pages in a render. */
export const getStorefrontCategories = cache(() => categoryService.getTree());

/** Reuses the storefront settings across the shell and home page in a render. */
export const getStorefrontSettings = cache(() => settings.getAll());

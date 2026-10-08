import { prismaAdmin } from '@/lib/db';
import { PrismaSiteSettingRepository } from '@/lib/repositories/prisma/cms.prisma.repository';
import { SiteSettingService } from '@/lib/services/site_setting.service';
import { SettingsEditor } from './settings-editor';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const repo = new PrismaSiteSettingRepository(prismaAdmin);
  const service = new SiteSettingService(repo);
  const settings = await service.getAll();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-zinc-100 tracking-tight">Mağaza & CMS Ayarları</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Duyuru bandı, ana sayfa hero içeriği, iletişim ve sosyal medya bağlantılarını yönetin.
        </p>
      </div>

      <SettingsEditor initialSettings={settings} />
    </div>
  );
}

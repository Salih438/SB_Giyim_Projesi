import { prismaAdmin } from '@/lib/db';
import { PrismaCustomPageRepository } from '@/lib/repositories/prisma/cms.prisma.repository';
import { CustomPageService } from '@/lib/services/custom_page.service';
import Link from 'next/link';
import { PagesListTable } from './pages-list-table';

export const dynamic = 'force-dynamic';

export default async function AdminPagesPage() {
  const repo = new PrismaCustomPageRepository(prismaAdmin);
  const service = new CustomPageService(repo);
  const pages = await service.listAll(true);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-zinc-100 tracking-tight">Özel Sayfalar (CMS)</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Hakkımızda, Gizlilik Politikası, İade Koşulları gibi kurumsal içerik sayfalarını yönetin.
          </p>
        </div>

        <Link
          href="/admin/pages/new"
          className="px-4 py-2.5 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-orange-950/40 flex items-center gap-1.5"
        >
          <span>＋</span>
          <span>Yeni Sayfa Oluştur</span>
        </Link>
      </div>

      <PagesListTable pages={pages} />
    </div>
  );
}

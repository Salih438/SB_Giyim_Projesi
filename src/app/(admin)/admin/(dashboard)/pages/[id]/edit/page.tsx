import { prismaAdmin } from '@/lib/db';
import { PrismaCustomPageRepository } from '@/lib/repositories/prisma/cms.prisma.repository';
import { CustomPageService } from '@/lib/services/custom_page.service';
import { PageForm } from '../../page-form';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

interface AdminEditPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminEditPage({ params }: AdminEditPageProps) {
  const { id } = await params;

  const repo = new PrismaCustomPageRepository(prismaAdmin);
  const service = new CustomPageService(repo);

  const page = await service.getById(id);
  if (!page) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-zinc-100 tracking-tight">Sayfayı Düzenle</h1>
        <p className="text-xs text-zinc-400 mt-1">
          {page.title} (/pages/{page.slug})
        </p>
      </div>

      <PageForm initialPage={page} />
    </div>
  );
}

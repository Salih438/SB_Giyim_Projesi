import { prisma } from '@/lib/db';
import { PrismaCustomPageRepository } from '@/lib/repositories/prisma/cms.prisma.repository';
import { CustomPageService } from '@/lib/services/custom_page.service';
import { notFound } from 'next/navigation';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

interface StorefrontCustomPageProps {
  params: Promise<{ slug: string }>;
}

export default async function StorefrontCustomPage({ params }: StorefrontCustomPageProps) {
  const { slug } = await params;

  const repo = new PrismaCustomPageRepository(prisma);
  const service = new CustomPageService(repo);

  const page = await service.getBySlug(slug);
  if (!page) {
    notFound();
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {/* Breadcrumbs */}
      <nav className="text-xs text-zinc-500 flex items-center gap-2">
        <Link href="/" className="hover:text-zinc-300">
          Ana Sayfa
        </Link>
        <span>/</span>
        <span className="text-zinc-300 font-medium">{page.title}</span>
      </nav>

      {/* Page Header */}
      <div className="border-b border-zinc-800 pb-6 space-y-2">
        <h1 className="text-3xl sm:text-4xl font-black text-zinc-100 tracking-tight">
          {page.title}
        </h1>
        <div className="text-xs text-zinc-500">
          Son Güncelleme: {new Date(page.updatedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
        </div>
      </div>

      {/* Content Body */}
      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-8 sm:p-12 text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap shadow-xl">
        {page.content}
      </div>
    </div>
  );
}

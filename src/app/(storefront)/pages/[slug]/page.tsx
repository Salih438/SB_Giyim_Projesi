import type { Metadata } from 'next';
import { cache } from 'react';
import { readStorefrontContent } from '@/lib/services/storefront-content.server';
import { notFound } from 'next/navigation';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

interface StorefrontCustomPageProps {
  params: Promise<{ slug: string }>;
}

const readPage = cache(readStorefrontContent);

export async function generateMetadata({ params }: StorefrontCustomPageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await readPage(slug);
  if (!page) notFound();
  return { title: page.title, alternates: { canonical: `/pages/${encodeURIComponent(slug)}` } };
}

export default async function StorefrontCustomPage({ params }: StorefrontCustomPageProps) {
  const { slug } = await params;

  const page = await readPage(slug);
  if (!page) {
    notFound();
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8 text-neutral-900">
      {/* Breadcrumbs */}
      <nav className="text-xs text-neutral-500 flex items-center gap-2 uppercase tracking-widest font-semibold">
        <Link href="/" className="hover:text-neutral-950 transition-colors">
          Ana Sayfa
        </Link>
        <span>/</span>
        <span className="text-neutral-950 font-medium">{page.title}</span>
      </nav>

      {/* Page Header */}
      <div className="border-b border-stone-brand pb-6 space-y-2">
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-neutral-950 tracking-tight">
          {page.title}
        </h1>
        {page.updatedAt && <div className="text-xs text-neutral-500">
          Son Güncelleme: {new Date(page.updatedAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
        </div>}
      </div>

      {/* Content Body */}
      <div className="bg-cream border border-stone-brand rounded-3xl p-8 sm:p-12 text-neutral-700 text-sm sm:text-base leading-relaxed whitespace-pre-wrap shadow-xs">
        {page.content}
      </div>
    </div>
  );
}

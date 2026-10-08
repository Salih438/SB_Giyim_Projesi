'use client';

import { useState, useTransition } from 'react';
import { createCustomPageAction, updateCustomPageAction } from '@/lib/actions/admin.cms.actions';
import type { CustomPageEntity } from '@/lib/repositories/interfaces/types';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';

interface PageFormProps {
  initialPage?: CustomPageEntity;
}

export function PageForm({ initialPage }: PageFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [formData, setFormData] = useState({
    title: initialPage?.title ?? '',
    slug: initialPage?.slug ?? '',
    content: initialPage?.content ?? '',
    isPublished: initialPage?.isPublished ?? true,
  });

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value;
    setFormData((prev) => ({
      ...prev,
      title,
      slug: !initialPage ? title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') : prev.slug,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    startTransition(async () => {
      if (initialPage) {
        const res = await updateCustomPageAction(initialPage.id, formData);
        if (res.success) {
          toast.success('Sayfa başarıyla güncellendi!');
          router.push('/admin/pages');
        } else {
          toast.error(res.error ?? 'Sayfa güncellenemedi');
        }
      } else {
        const res = await createCustomPageAction(formData);
        if (res.success) {
          toast.success('Sayfa başarıyla oluşturuldu!');
          router.push('/admin/pages');
        } else {
          toast.error(res.error ?? 'Sayfa oluşturulamadı');
        }
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl space-y-6">
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 space-y-4 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Sayfa Başlığı *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={handleTitleChange}
              placeholder="Hakkımızda"
              className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              URL Slug (örn: hakkimizda) *
            </label>
            <input
              type="text"
              required
              value={formData.slug}
              onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase() })}
              placeholder="hakkimizda"
              className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500 font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1">
            Sayfa İçeriği (Markdown veya HTML) *
          </label>
          <textarea
            rows={12}
            required
            value={formData.content}
            onChange={(e) => setFormData({ ...formData, content: e.target.value })}
            placeholder="Sayfa detayları, paragraflar ve metin..."
            className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500 font-mono"
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <input
            type="checkbox"
            id="isPublished"
            checked={formData.isPublished}
            onChange={(e) => setFormData({ ...formData, isPublished: e.target.checked })}
            className="w-4 h-4 text-orange-600 bg-zinc-950 border-zinc-800 rounded focus:ring-orange-500"
          />
          <label htmlFor="isPublished" className="text-xs font-semibold text-zinc-300 cursor-pointer">
            Bu sayfayı hemen vitrinde yayınla
          </label>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <Link
          href="/admin/pages"
          className="px-4 py-2 text-zinc-400 hover:text-white text-xs font-semibold"
        >
          ← Listeye Dön
        </Link>
        <button
          type="submit"
          disabled={isPending}
          className="px-6 py-2.5 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-orange-950/40 disabled:opacity-50"
        >
          {isPending ? 'Kaydediliyor...' : initialPage ? 'Değişiklikleri Güncelle' : 'Sayfayı Oluştur'}
        </button>
      </div>
    </form>
  );
}

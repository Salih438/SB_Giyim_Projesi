'use client';

import { useState, useTransition } from 'react';
import type { CustomPageEntity } from '@/lib/repositories/interfaces/types';
import { deleteCustomPageAction } from '@/lib/actions/admin.cms.actions';
import Link from 'next/link';
import { toast } from 'sonner';

export function PagesListTable({ pages }: { pages: CustomPageEntity[] }) {
  const [pageList, setPageList] = useState<CustomPageEntity[]>(pages);
  const [isPending, startTransition] = useTransition();

  const handleDelete = (id: string, title: string) => {
    if (!confirm(`"${title}" sayfasını silmek istediğinize emin misiniz?`)) return;

    startTransition(async () => {
      const res = await deleteCustomPageAction(id);
      if (res.success) {
        setPageList((prev) => prev.filter((p) => p.id !== id));
        toast.success('Sayfa başarıyla silindi.');
      } else {
        toast.error(res.error ?? 'Sayfa silinemedi.');
      }
    });
  };

  if (pageList.length === 0) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-12 text-center space-y-4">
        <div className="text-3xl">📄</div>
        <h3 className="text-base font-bold text-zinc-200">Henüz özel sayfa bulunmuyor</h3>
        <p className="text-xs text-zinc-500">
          İlk kurumsal içerik veya yasal sayfanızı oluşturmak için &quot;Yeni Sayfa Oluştur&quot; butonunu kullanın.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-zinc-300">
          <thead className="bg-zinc-950/70 text-zinc-400 font-semibold border-b border-zinc-800">
            <tr>
              <th className="p-4">Sayfa Başlığı</th>
              <th className="p-4">URL Slug</th>
              <th className="p-4">Durum</th>
              <th className="p-4">Son Güncelleme</th>
              <th className="p-4 text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/80">
            {pageList.map((page) => (
              <tr key={page.id} className="hover:bg-zinc-950/40 transition-colors">
                <td className="p-4 font-bold text-zinc-100">{page.title}</td>
                <td className="p-4 font-mono text-zinc-400">/pages/{page.slug}</td>
                <td className="p-4">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                      page.isPublished
                        ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
                        : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                    }`}
                  >
                    {page.isPublished ? 'Yayında' : 'Taslak'}
                  </span>
                </td>
                <td className="p-4 text-zinc-500">
                  {new Date(page.updatedAt).toLocaleDateString('tr-TR')}
                </td>
                <td className="p-4 text-right space-x-2">
                  <Link
                    href={`/pages/${page.slug}`}
                    target="_blank"
                    className="px-2.5 py-1 text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors inline-block"
                  >
                    Görüntüle ↗
                  </Link>
                  <Link
                    href={`/admin/pages/${page.id}/edit`}
                    className="px-2.5 py-1 text-orange-400 hover:text-white bg-orange-950/40 hover:bg-orange-600 rounded-lg transition-colors inline-block border border-orange-800/50"
                  >
                    Düzenle
                  </Link>
                  <button
                    onClick={() => handleDelete(page.id, page.title)}
                    disabled={isPending}
                    className="px-2.5 py-1 text-red-400 hover:text-white bg-red-950/40 hover:bg-red-600 rounded-lg transition-colors border border-red-800/50"
                  >
                    Sil
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

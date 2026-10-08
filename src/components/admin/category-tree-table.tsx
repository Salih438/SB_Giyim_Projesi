'use client';

import { useState, useTransition } from 'react';
import type { CategoryEntity } from '@/lib/repositories/interfaces/types';
import {
  createCategoryAction,
  deleteCategoryAction,
} from '@/lib/actions/admin.category.actions';

interface CategoryTreeTableProps {
  categories: CategoryEntity[];
}

export function CategoryTreeTable({ categories }: CategoryTreeTableProps) {
  const [isPending, startTransition] = useTransition();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [parentId, setParentId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const handleNameChange = (val: string) => {
    setName(val);
    // Auto-generate slug
    const generated = val
      .toLowerCase()
      .trim()
      .replace(/ğ/g, 'g')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ı/g, 'i')
      .replace(/ö/g, 'o')
      .replace(/ç/g, 'c')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    setSlug(generated);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await createCategoryAction({
        name,
        slug,
        parentId: parentId ? parentId : null,
      });

      if (!res.success) {
        setError(res.error ?? 'Kategori oluşturulamadı');
        return;
      }

      setName('');
      setSlug('');
      setParentId('');
    });
  };

  const handleDelete = (id: string, catName: string) => {
    if (!confirm(`"${catName}" kategorisini silmek istediğinize emin misiniz?`)) {
      return;
    }

    startTransition(async () => {
      const res = await deleteCategoryAction(id);
      if (!res.success) {
        alert(res.error ?? 'Kategori silinemedi');
      }
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Category Creation Form */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 h-fit space-y-4">
        <h2 className="text-base font-semibold text-zinc-100 border-b border-zinc-800 pb-3">
          Yeni Kategori Ekle
        </h2>

        {error && (
          <div className="p-3 bg-red-950/40 border border-red-800 rounded-lg text-xs text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Kategori Adı *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Örn: Ayakkabılar"
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Slug (URL Yolu) *
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="ayakkabilar"
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 font-mono focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Üst Kategori (Opsiyonel)
            </label>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
            >
              <option value="">-- Ana Kategori (Üst Kategori Yok) --</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-2 bg-orange-600 hover:bg-orange-500 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 shadow-sm"
          >
            {isPending ? 'Ekleniyor...' : 'Kategori Oluştur'}
          </button>
        </form>
      </div>

      {/* Category Hierarchy List */}
      <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-zinc-800 bg-zinc-950/40">
          <h2 className="text-sm font-semibold text-zinc-200">
            Kategori Ağacı ({categories.length} Ana Kategori)
          </h2>
        </div>

        <div className="divide-y divide-zinc-800/60 p-4 space-y-4">
          {categories.length === 0 ? (
            <p className="text-center text-zinc-500 py-8 text-sm">
              Henüz kategori bulunmuyor.
            </p>
          ) : (
            categories.map((parent) => (
              <div key={parent.id} className="[&:not(:first-child)]:pt-3">
                <div className="flex items-center justify-between py-2 px-3 bg-zinc-950/60 rounded-lg border border-zinc-800">
                  <div className="flex items-center gap-3">
                    <span className="text-base">📁</span>
                    <div>
                      <span className="font-semibold text-zinc-100 text-sm">
                        {parent.name}
                      </span>
                      <span className="ml-2 text-xs text-zinc-500 font-mono">
                        /{parent.slug}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDelete(parent.id, parent.name)}
                    disabled={isPending}
                    className="px-2 py-0.5 text-xs text-red-400 hover:text-red-300 hover:bg-red-950/30 rounded border border-red-900/40 transition-colors"
                  >
                    Sil
                  </button>
                </div>

                {/* Subcategories */}
                {parent.children && parent.children.length > 0 && (
                  <div className="ml-6 mt-2 space-y-1.5 border-l-2 border-zinc-800 pl-4">
                    {parent.children.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-center justify-between py-1.5 px-3 bg-zinc-900 hover:bg-zinc-800/50 rounded border border-zinc-800/60 transition-colors text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-zinc-500">↳</span>
                          <span className="text-zinc-300 font-medium">{sub.name}</span>
                          <span className="text-zinc-500 font-mono">/{sub.slug}</span>
                        </div>

                        <button
                          onClick={() => handleDelete(sub.id, sub.name)}
                          disabled={isPending}
                          className="px-2 py-0.5 text-[11px] text-red-400 hover:text-red-300 hover:bg-red-950/30 rounded border border-red-900/40 transition-colors"
                        >
                          Sil
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

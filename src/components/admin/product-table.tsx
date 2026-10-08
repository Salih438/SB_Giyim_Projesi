'use client';

import type { ProductEntity } from '@/lib/repositories/interfaces/types';
import { softDeleteProductAction } from '@/lib/actions/admin.product.actions';
import Link from 'next/link';
import { useState, useTransition } from 'react';

interface ProductTableProps {
  products: ProductEntity[];
}

export function ProductTable({ products }: ProductTableProps) {
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState('');

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.category?.name.toLowerCase().includes(search.toLowerCase()),
  );

  const handleDelete = (id: string, name: string) => {
    if (!confirm(`"${name}" ürününü arşivlemek (silmek) istediğinize emin misiniz?`)) {
      return;
    }

    startTransition(async () => {
      const res = await softDeleteProductAction(id);
      if (!res.success) {
        alert(res.error ?? 'Ürün silinemedi');
      }
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row justify-between gap-4 items-start sm:items-center">
        <input
          type="text"
          placeholder="Ürün veya kategori ara..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:w-80 px-3.5 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500 transition-colors"
        />

        <Link
          href="/admin/products/new"
          className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2 shadow-sm"
        >
          <span>+</span>
          <span>Yeni Ürün Ekle</span>
        </Link>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-zinc-300">
            <thead className="bg-zinc-950/60 text-xs uppercase tracking-wider text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="px-6 py-3.5">Ürün</th>
                <th className="px-6 py-3.5">Kategori</th>
                <th className="px-6 py-3.5">Fiyat</th>
                <th className="px-6 py-3.5">Varyantlar</th>
                <th className="px-6 py-3.5 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-zinc-500">
                    Henüz ürün bulunamadı.
                  </td>
                </tr>
              ) : (
                filtered.map((product) => {
                  const formattedPrice = (product.basePrice / 100).toLocaleString('tr-TR', {
                    style: 'currency',
                    currency: 'TRY',
                  });

                  return (
                    <tr key={product.id} className="hover:bg-zinc-800/40 transition-colors">
                      <td className="px-6 py-4 font-medium text-zinc-100">
                        <div>{product.name}</div>
                        {product.description && (
                          <div className="text-xs text-zinc-500 truncate max-w-xs">
                            {product.description}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-800 text-zinc-300 border border-zinc-700">
                          {product.category?.name ?? 'Kategorisiz'}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono font-medium text-zinc-200">
                        {formattedPrice}
                      </td>
                      <td className="px-6 py-4 text-xs text-zinc-400">
                        {product.variants && product.variants.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {product.variants.map((v) => (
                              <span
                                key={v.id}
                                className="px-2 py-0.5 rounded bg-zinc-800/80 border border-zinc-700/60 text-[11px]"
                              >
                                {v.color} - {v.size} ({v.inventory?.quantity ?? 0})
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-zinc-600">Varyant yok</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <Link
                          href={`/admin/products/${product.id}/edit`}
                          className="px-2.5 py-1 text-xs font-medium text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded border border-zinc-700 transition-colors"
                        >
                          Düzenle
                        </Link>
                        <button
                          onClick={() => handleDelete(product.id, product.name)}
                          disabled={isPending}
                          className="px-2.5 py-1 text-xs font-medium text-red-400 hover:text-red-300 bg-red-950/30 hover:bg-red-900/40 rounded border border-red-800/50 transition-colors disabled:opacity-50"
                        >
                          Sil
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

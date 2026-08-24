'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { CategoryEntity, ProductEntity } from '@/lib/repositories/interfaces/types';
import {
  createProductWithVariantsAction,
  updateProductAction,
} from '@/lib/actions/admin.product.actions';

interface ProductFormProps {
  categories: CategoryEntity[];
  initialProduct?: ProductEntity;
}

interface VariantRow {
  id: string;
  color: string;
  size: string;
  sku: string;
  quantity: number;
  lowStockThreshold: number;
}

export function ProductForm({ categories, initialProduct }: ProductFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(initialProduct?.name ?? '');
  const [description, setDescription] = useState(initialProduct?.description ?? '');
  const [basePriceTL, setBasePriceTL] = useState(
    initialProduct ? (initialProduct.basePrice / 100).toString() : '',
  );
  const [categoryId, setCategoryId] = useState(initialProduct?.categoryId ?? categories[0]?.id ?? '');

  const [variants, setVariants] = useState<VariantRow[]>(
    initialProduct?.variants && initialProduct.variants.length > 0
      ? initialProduct.variants.map((v) => ({
          id: v.id,
          color: v.color,
          size: v.size,
          sku: v.sku,
          quantity: v.inventory?.quantity ?? 0,
          lowStockThreshold: v.inventory?.lowStockThreshold ?? 5,
        }))
      : [
          {
            id: 'temp-1',
            color: 'Siyah',
            size: 'M',
            sku: 'SKU-BLK-M',
            quantity: 10,
            lowStockThreshold: 5,
          },
        ],
  );

  const handleAddVariant = () => {
    setVariants((prev) => [
      ...prev,
      {
        id: `temp-${Date.now()}`,
        color: '',
        size: 'M',
        sku: '',
        quantity: 10,
        lowStockThreshold: 5,
      },
    ]);
  };

  const handleRemoveVariant = (id: string) => {
    if (variants.length <= 1) {
      alert('En az bir varyant gereklidir.');
      return;
    }
    setVariants((prev) => prev.filter((v) => v.id !== id));
  };

  const handleVariantChange = (
    id: string,
    field: keyof VariantRow,
    value: string | number,
  ) => {
    setVariants((prev) =>
      prev.map((v) => (v.id === id ? { ...v, [field]: value } : v)),
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const priceNumber = parseFloat(basePriceTL);
    if (isNaN(priceNumber) || priceNumber < 0) {
      setError('Geçerli bir fiyat giriniz');
      return;
    }

    const basePriceKurus = Math.round(priceNumber * 100);

    startTransition(async () => {
      if (initialProduct) {
        // Update product
        const res = await updateProductAction(initialProduct.id, {
          name,
          description: description || null,
          basePrice: basePriceKurus,
          categoryId,
        });

        if (!res.success) {
          setError(res.error ?? 'Ürün güncellenemedi');
          return;
        }

        router.push('/admin/products');
      } else {
        // Create product with variants
        const res = await createProductWithVariantsAction({
          name,
          description: description || null,
          basePrice: basePriceKurus,
          categoryId,
          variants: variants.map((v) => ({
            color: v.color.trim(),
            size: v.size.trim(),
            sku: v.sku.trim(),
            quantity: Number(v.quantity),
            lowStockThreshold: Number(v.lowStockThreshold),
          })),
        });

        if (!res.success) {
          setError(res.error ?? 'Ürün kaydedilemedi');
          return;
        }

        router.push('/admin/products');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-4xl">
      {error && (
        <div className="p-4 bg-red-950/40 border border-red-800 rounded-lg text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Main product fields */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-6">
        <h2 className="text-base font-semibold text-zinc-100 border-b border-zinc-800 pb-3">
          Temel Ürün Bilgileri
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Ürün Adı *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Örn: Oxford Pamuk Gömlek"
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Kategori *
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-orange-500"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.parent ? `${c.parent.name} > ` : ''}
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Fiyat (TL) *
            </label>
            <input
              type="number"
              step="0.01"
              required
              min="0"
              value={basePriceTL}
              onChange={(e) => setBasePriceTL(e.target.value)}
              placeholder="Örn: 499.90"
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-orange-500 font-mono"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Açıklama
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ürünün kumaşı, kalıbı ve detayları..."
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>
      </div>

      {/* Variants & Stock (Shown on creation) */}
      {!initialProduct && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-6">
          <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
            <div>
              <h2 className="text-base font-semibold text-zinc-100">
                Varyantlar & Stok
              </h2>
              <p className="text-xs text-zinc-400">
                Renk ve beden kombinasyonlarını belirleyin.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddVariant}
              className="px-3 py-1.5 text-xs font-medium text-orange-400 bg-orange-950/30 hover:bg-orange-900/40 border border-orange-800/60 rounded-lg transition-colors"
            >
              + Varyant Ekle
            </button>
          </div>

          <div className="space-y-3">
            {variants.map((v, index) => (
              <div
                key={v.id}
                className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end p-3.5 bg-zinc-950/60 border border-zinc-800/80 rounded-lg"
              >
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Renk #{index + 1}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Beyaz, Mavi..."
                    value={v.color}
                    onChange={(e) => handleVariantChange(v.id, 'color', e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-700 rounded text-xs text-zinc-100"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Beden</label>
                  <input
                    type="text"
                    required
                    placeholder="S, M, 32..."
                    value={v.size}
                    onChange={(e) => handleVariantChange(v.id, 'size', e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-700 rounded text-xs text-zinc-100"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">SKU Kodu</label>
                  <input
                    type="text"
                    required
                    placeholder="OXF-WHT-M"
                    value={v.sku}
                    onChange={(e) => handleVariantChange(v.id, 'sku', e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-700 rounded text-xs text-zinc-100 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Başlangıç Stok</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={v.quantity}
                    onChange={(e) =>
                      handleVariantChange(v.id, 'quantity', parseInt(e.target.value) || 0)
                    }
                    className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-700 rounded text-xs text-zinc-100 font-mono"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <label className="block text-[11px] text-zinc-400 mb-1">Kritik Eşik</label>
                    <input
                      type="number"
                      min="0"
                      value={v.lowStockThreshold}
                      onChange={(e) =>
                        handleVariantChange(
                          v.id,
                          'lowStockThreshold',
                          parseInt(e.target.value) || 5,
                        )
                      }
                      className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-700 rounded text-xs text-zinc-100 font-mono"
                    />
                  </div>
                  {variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveVariant(v.id)}
                      className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-950/40 rounded transition-colors self-end mb-0.5"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end gap-3 pt-4">
        <button
          type="button"
          onClick={() => router.push('/admin/products')}
          className="px-4 py-2 text-sm font-medium text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors"
        >
          İptal
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="px-6 py-2 bg-orange-600 hover:bg-orange-500 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 shadow-sm"
        >
          {isPending ? 'Kaydediliyor...' : initialProduct ? 'Güncelle' : 'Ürünü Oluştur'}
        </button>
      </div>
    </form>
  );
}

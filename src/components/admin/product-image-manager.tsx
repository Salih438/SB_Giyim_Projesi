'use client';

import { useState, useTransition } from 'react';
import type { ProductImageEntity, VariantEntity } from '@/lib/repositories/interfaces/types';
import {
  addProductImageAction,
  deleteProductImageAction,
  setPrimaryProductImageAction,
} from '@/lib/actions/admin.cms.actions';
import { toast } from 'sonner';

interface ProductImageManagerProps {
  productId: string;
  initialImages: ProductImageEntity[];
  variants: VariantEntity[];
}

export function ProductImageManager({
  productId,
  initialImages,
  variants,
}: ProductImageManagerProps) {
  const [images, setImages] = useState<ProductImageEntity[]>(initialImages);
  const [isPending, startTransition] = useTransition();

  const [imageUrl, setImageUrl] = useState('');
  const [altText, setAltText] = useState('');
  const [variantId, setVariantId] = useState<string>('');

  const handleAddImage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl.trim()) return;

    startTransition(async () => {
      const res = await addProductImageAction({
        productId,
        url: imageUrl.trim(),
        altText: altText.trim() || undefined,
        variantId: variantId || null,
        isPrimary: images.length === 0, // make first image primary by default
      });

      if (res.success && res.data) {
        setImages((prev) => [...prev, res.data as ProductImageEntity]);
        setImageUrl('');
        setAltText('');
        toast.success('Görsel başarıyla eklendi!');
      } else {
        toast.error(res.error ?? 'Görsel eklenemedi');
      }
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm('Bu görseli silmek istediğinize emin misiniz?')) return;

    startTransition(async () => {
      const res = await deleteProductImageAction(id, productId);
      if (res.success) {
        setImages((prev) => prev.filter((img) => img.id !== id));
        toast.success('Görsel silindi.');
      } else {
        toast.error(res.error ?? 'Görsel silinemedi');
      }
    });
  };

  const handleSetPrimary = (id: string) => {
    startTransition(async () => {
      const res = await setPrimaryProductImageAction(productId, id);
      if (res.success) {
        setImages((prev) =>
          prev.map((img) => ({
            ...img,
            isPrimary: img.id === id,
          })),
        );
        toast.success('Kapak görseli güncellendi!');
      } else {
        toast.error(res.error ?? 'Kapak görseli seçilemedi');
      }
    });
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-6">
      <div className="border-b border-zinc-800 pb-3">
        <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2">
          <span>🖼️</span>
          <span>Ürün Görselleri & Medya Galerisi</span>
        </h3>
        <p className="text-xs text-zinc-400 mt-0.5">
          Ürüne ait çoklu fotoğraf ekleyin, kapak görselini seçin ve varyantlarla eşleştirin.
        </p>
      </div>

      {/* Add New Image Form */}
      <form onSubmit={handleAddImage} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-zinc-300 mb-1">
            Görsel URL *
          </label>
          <input
            type="url"
            required
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://images.unsplash.com/photo-..."
            className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1">
            Varyant / Renk (İsteğe Bağlı)
          </label>
          <select
            value={variantId}
            onChange={(e) => setVariantId(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 focus:outline-none outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
          >
            <option value="">Tüm Varyantlar (Genel)</option>
            {variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.color} / {v.size} ({v.sku})
              </option>
            ))}
          </select>
        </div>

        <div>
          <button
            type="submit"
            disabled={isPending || !imageUrl.trim()}
            className="w-full py-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-orange-950/40"
          >
            {isPending ? 'Ekleniyor...' : '+ Görsel Ekle'}
          </button>
        </div>
      </form>

      {/* Images Grid */}
      {images.length === 0 ? (
        <div className="p-8 bg-zinc-950/60 border border-zinc-800/80 rounded-xl text-center space-y-2">
          <span className="text-3xl">📷</span>
          <p className="text-xs text-zinc-400">Bu ürüne henüz görsel eklenmedi.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
          {images.map((img) => {
            const linkedVariant = variants.find((v) => v.id === img.variantId);

            return (
              <div
                key={img.id}
                className={`relative group bg-zinc-950 rounded-2xl overflow-hidden border-2 transition-all ${
                  img.isPrimary
                    ? 'border-orange-500 shadow-lg shadow-orange-950/40'
                    : 'border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="aspect-[3/4] relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={img.altText || 'Ürün görseli'}
                    className="w-full h-full object-cover"
                  />

                  {/* Primary Badge */}
                  {img.isPrimary && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9px] font-bold bg-orange-600 text-white shadow-md">
                      ★ Kapak
                    </span>
                  )}

                  {/* Variant Tag */}
                  {linkedVariant && (
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full text-[9px] font-semibold bg-zinc-900/90 text-zinc-300 border border-zinc-700">
                      {linkedVariant.color}
                    </span>
                  )}
                </div>

                {/* Card Actions overlay */}
                <div className="p-2 bg-zinc-900 border-t border-zinc-800 flex justify-between items-center gap-1">
                  {!img.isPrimary && (
                    <button
                      type="button"
                      onClick={() => handleSetPrimary(img.id)}
                      disabled={isPending}
                      className="px-2 py-1 text-[10px] bg-zinc-800 hover:bg-orange-600 text-zinc-300 hover:text-white rounded-lg transition-colors font-medium"
                    >
                      Kapak Yap
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(img.id)}
                    disabled={isPending}
                    className="px-2 py-1 text-[10px] bg-red-950/40 hover:bg-red-600 text-red-400 hover:text-white rounded-lg transition-colors font-medium border border-red-800/40 ml-auto"
                  >
                    Sil
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

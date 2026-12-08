'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useHydrated } from '@/lib/hooks/use-hydrated';
import type { CategoryEntity, ProductEntity } from '@/lib/repositories/interfaces/types';
import {
  createProductWithVariantsAction,
  updateProductAction,
} from '@/lib/actions/admin.product.actions';
import { uploadProductImageAction } from '@/lib/actions/admin.media.actions';

interface ProductFormProps {
  categories: CategoryEntity[];
  maxUploadBytes: number;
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

interface ImageRow {
  id?: string;
  url: string;
  altText?: string | null;
  isPrimary: boolean;
  displayOrder: number;
}

export function ProductForm({ categories, initialProduct, maxUploadBytes }: ProductFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(initialProduct?.name ?? '');
  const [description, setDescription] = useState(initialProduct?.description ?? '');
  const [basePriceTL, setBasePriceTL] = useState(
    initialProduct ? (initialProduct.basePrice / 100).toString() : '',
  );
  const [categoryId, setCategoryId] = useState(initialProduct?.categoryId ?? categories[0]?.id ?? '');

  // Images state
  const [images, setImages] = useState<ImageRow[]>(
    initialProduct?.images && initialProduct.images.length > 0
      ? initialProduct.images.map((img, i) => ({
          id: img.id,
          url: img.url,
          altText: img.altText || '',
          isPrimary: img.isPrimary,
          displayOrder: img.displayOrder ?? i,
        }))
      : [],
  );

  const [isUploading, setIsUploading] = useState(false);
  const canUpload = useHydrated();
  const [manualUrl, setManualUrl] = useState('');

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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setError(null);

    try {
      for (const file of Array.from(files)) {
        if (file.size > maxUploadBytes) {
          setError(`Görsel ${maxUploadBytes / 1024 ** 2} MB yükleme sınırını aşıyor.`);
          continue;
        }
        const formData = new FormData();
        formData.append('file', file);
        const res = await uploadProductImageAction(formData);
        const url = res.url;
        if (res.success && url) {
          setImages((prev) => [
            ...prev,
            { url, altText: name || file.name, isPrimary: prev.length === 0, displayOrder: prev.length },
          ]);
        } else {
          setError(res.error ?? 'Görsel yüklenemedi.');
        }
      }
    } catch {
      console.error('[Admin media] Upload request failed');
      setError('Görsel yüklenemedi. Lütfen tekrar deneyin.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleAddManualUrl = () => {
    if (!manualUrl.trim()) return;
    setImages((prev) => [
      ...prev,
      {
        url: manualUrl.trim(),
        altText: name || 'Ürün görseli',
        isPrimary: prev.length === 0,
        displayOrder: prev.length,
      },
    ]);
    setManualUrl('');
  };


  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSetPrimaryImage = (index: number) => {
    setImages((prev) =>
      prev.map((img, i) => ({
        ...img,
        isPrimary: i === index,
      })),
    );
  };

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
        // Edit mode
        const res = await updateProductAction(initialProduct.id, {
          name,
          description,
          basePrice: basePriceKurus,
          categoryId,
          images,
        });

        if (!res.success) {
          setError(res.error ?? 'Ürün güncellenemedi');
          return;
        }

        router.push('/admin/products');
      } else {
        // Create mode
        const res = await createProductWithVariantsAction({
          name,
          description,
          basePrice: basePriceKurus,
          categoryId,
          images: images.map(({ url, altText, isPrimary, displayOrder }) => ({ url, altText, isPrimary, displayOrder })),
          variants: variants.map((v) => ({
            color: v.color,
            size: v.size,
            sku: v.sku,
            quantity: v.quantity,
            lowStockThreshold: v.lowStockThreshold,
          })),
        });

        if (!res.success) {
          setError(res.error ?? 'Ürün oluşturulamadı');
          return;
        }

        router.push('/admin/products');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-4xl">
      {error && (
        <div className="p-4 bg-red-950/40 border border-red-800 text-red-300 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* General Details */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-6">
        <h2 className="text-base font-semibold text-zinc-100 border-b border-zinc-800 pb-3">
          Genel Bilgiler
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <label htmlFor="product-name" className="block text-xs font-medium text-zinc-400 mb-1.5">
              Ürün Adı
            </label>
            <input
              id="product-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Örn: Slim Fit Pamuklu Oxford Gömlek"
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
            />
          </div>

          <div>
            <label htmlFor="product-category" className="block text-xs font-medium text-zinc-400 mb-1.5">
              Kategori
            </label>
            <select
              id="product-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="product-price" className="block text-xs font-medium text-zinc-400 mb-1.5">
              Fiyat (TL)
            </label>
            <input
              id="product-price"
              type="number"
              step="0.01"
              required
              min="0"
              value={basePriceTL}
              onChange={(e) => setBasePriceTL(e.target.value)}
              placeholder="Örn: 499.90"
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500 font-mono"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="product-description" className="block text-xs font-medium text-zinc-400 mb-1.5">
              Açıklama
            </label>
            <textarea
              id="product-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ürünün kumaşı, kalıbı ve detayları..."
              className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500"
            />
          </div>
        </div>
      </div>

      {/* Product Images Uploader Section */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-6">
        <div className="border-b border-zinc-800 pb-3">
          <h2 className="text-base font-semibold text-zinc-100">
            Ürün Görselleri
          </h2>
          <p className="text-xs text-zinc-400">
            Ürün fotoğraflarını yükleyin veya harici görsel bağlantıları ekleyin.
          </p>
        </div>

        {/* Upload Zone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="border-2 border-dashed border-zinc-700 hover:border-orange-500 rounded-xl p-6 text-center cursor-pointer transition-colors bg-zinc-950/40 relative">
            <input
              type="file"
              multiple
              aria-label="Ürün görsellerini yükle"
              accept="image/jpeg,image/png,image/webp,image/avif"
              disabled={!canUpload || isUploading}
              onChange={handleFileUpload}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
            <div className="space-y-2">
              <span className="text-3xl">📁</span>
              <div className="text-xs font-semibold text-zinc-200">
                {isUploading ? 'Görseller Yükleniyor...' : 'Görselleri Seçin veya Sürükleyin'}
              </div>
              <p className="text-[11px] text-zinc-500">
                JPEG, PNG, WebP, AVIF · En fazla {maxUploadBytes / 1024 ** 2} MB ve 4096 × 4096 px
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between p-4 bg-zinc-950/40 border border-zinc-800 rounded-xl space-y-3">
            <label htmlFor="product-image-url" className="text-xs font-medium text-zinc-400">
              Veya Harici Resim URLsi Ekleyin:
            </label>
            <div className="flex gap-2">
              <input
                id="product-image-url"
                type="url"
                value={manualUrl}
                onChange={(e) => setManualUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="min-w-0 flex-1 px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-transparent focus:ring-1 focus:ring-orange-500 font-mono"
              />
              <button
                type="button"
                onClick={handleAddManualUrl}
                className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-lg transition-colors"
              >
                Ekle
              </button>
            </div>
          </div>
        </div>

        {/* Uploaded Images Grid */}
        {images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
            {images.map((img, index) => (
              <div
                key={index}
                className={`relative group rounded-xl overflow-hidden border ${
                  img.isPrimary ? 'border-orange-500 ring-2 ring-orange-500/20' : 'border-zinc-800'
                } bg-zinc-950`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={img.altText || 'Ürün'}
                  className="w-full h-36 object-cover"
                />
                <div className="p-2 bg-zinc-900/90 flex items-center justify-between text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleSetPrimaryImage(index)}
                    className={`font-semibold ${
                      img.isPrimary ? 'text-orange-400' : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    {img.isPrimary ? '★ Kapak' : 'Kapak Yap'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(index)}
                    className="text-red-400 hover:text-red-300"
                  >
                    Sil
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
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
          disabled={!canUpload || isPending || isUploading}
          className="px-6 py-2 bg-orange-600 hover:bg-orange-500 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 shadow-sm"
        >
          {isPending ? 'Kaydediliyor...' : initialProduct ? 'Güncelle' : 'Ürünü Oluştur'}
        </button>
      </div>
    </form>
  );
}

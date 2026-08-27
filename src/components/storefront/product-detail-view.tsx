'use client';

import { useState } from 'react';
import type { ProductEntity, VariantEntity } from '@/lib/repositories/interfaces/types';
import { useCart } from './cart-provider';
import { ProductMediaGallery } from './product-media-gallery';
import Link from 'next/link';
import { toast } from 'sonner';

interface ProductDetailViewProps {
  product: ProductEntity;
}

export function ProductDetailView({ product }: ProductDetailViewProps) {
  const { addToCart, openCart } = useCart();
  const variants = product.variants ?? [];

  // Distinct colors and sizes
  const colors = Array.from(new Set(variants.map((v) => v.color).filter(Boolean)));
  const [selectedColor, setSelectedColor] = useState<string>(colors[0] ?? '');

  // Available sizes for currently selected color
  const availableSizesForColor = variants
    .filter((v) => v.color === selectedColor)
    .map((v) => v.size);

  const [selectedSize, setSelectedSize] = useState<string>(availableSizesForColor[0] ?? '');
  const [quantity, setQuantity] = useState<number>(1);
  const [isAdding, setIsAdding] = useState(false);

  // Active selected variant
  const activeVariant: VariantEntity | undefined = variants.find(
    (v) => v.color === selectedColor && v.size === selectedSize,
  );

  const availableStock = activeVariant?.inventory?.quantity ?? 0;
  const isOutOfStock = availableStock <= 0;

  const formattedPrice = (product.basePrice / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  const handleColorSelect = (color: string) => {
    setSelectedColor(color);
    const validSizes = variants.filter((v) => v.color === color).map((v) => v.size);
    if (!validSizes.includes(selectedSize)) {
      setSelectedSize(validSizes[0] ?? '');
    }
    setQuantity(1);
  };

  const handleAddToCart = async () => {
    if (!activeVariant) return;
    setIsAdding(true);

    const res = await addToCart(activeVariant.id, quantity);
    setIsAdding(false);

    if (res.success) {
      toast.success(`${product.name} (${selectedColor} / ${selectedSize}) sepete eklendi!`, {
        action: {
          label: 'Sepeti Gör',
          onClick: () => openCart(),
        },
      });
    } else {
      toast.error(res.error ?? 'Sepete eklenirken hata oluştu.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Breadcrumbs */}
      <nav className="text-xs text-neutral-500 flex items-center gap-2 uppercase tracking-widest font-semibold">
        <Link href="/" className="hover:text-neutral-950 transition-colors">
          Ana Sayfa
        </Link>
        <span>/</span>
        <Link href="/products" className="hover:text-neutral-950 transition-colors">
          Koleksiyon
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link
              href={`/category/${product.category.slug}`}
              className="hover:text-neutral-950 transition-colors"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-neutral-950 truncate max-w-xs">{product.name}</span>
      </nav>

      {/* Main PDP Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
        {/* Left: Multi-Image Media Gallery */}
        <ProductMediaGallery
          images={product.images ?? []}
          productName={product.name}
          selectedColor={selectedColor}
          variants={variants}
        />


        {/* Right: Product Details & Purchase Form */}
        <div className="space-y-8 bg-[#FBF9F6] border border-[#EAE7E1] rounded-3xl p-8 sm:p-10 shadow-xs">
          <div>
            {product.category && (
              <span className="inline-block px-3 py-1 rounded-md text-[10px] font-bold tracking-widest uppercase bg-white text-neutral-900 border border-[#EAE7E1] mb-3">
                {product.category.name}
              </span>
            )}
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-neutral-950 tracking-tight">
              {product.name}
            </h1>
            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-sans text-3xl font-bold text-neutral-950 tracking-tight">
                {formattedPrice}
              </span>
              <span className="text-xs text-neutral-500 font-medium">KDV Dahil</span>
            </div>
          </div>

          {product.description && (
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed border-t border-b border-[#EAE7E1] py-5 font-normal">
              {product.description}
            </p>
          )}

          {/* Color Selector */}
          {colors.length > 0 && (
            <div className="space-y-3">
              <label className="block text-xs font-bold text-neutral-950 uppercase tracking-wider">
                Renk: <span className="font-normal text-neutral-600">{selectedColor}</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {colors.map((color) => {
                  const isSelected = selectedColor === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => handleColorSelect(color)}
                      className={`px-4 py-2 rounded-xl text-xs font-medium transition-all ${
                        isSelected
                          ? 'bg-neutral-950 text-white font-bold shadow-xs'
                          : 'bg-white text-neutral-700 hover:text-neutral-950 border border-[#EAE7E1] hover:border-neutral-400'
                      }`}
                    >
                      {color}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size Selector */}
          {availableSizesForColor.length > 0 && (
            <div className="space-y-3">
              <label className="block text-xs font-bold text-neutral-950 uppercase tracking-wider">
                Beden: <span className="font-normal text-neutral-600">{selectedSize}</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {availableSizesForColor.map((size) => {
                  const isSelected = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => {
                        setSelectedSize(size);
                        setQuantity(1);
                      }}
                      className={`min-w-12 py-2 px-3 rounded-xl text-xs font-mono font-bold transition-all ${
                        isSelected
                          ? 'bg-neutral-950 text-white shadow-xs'
                          : 'bg-white text-neutral-700 hover:text-neutral-950 border border-[#EAE7E1] hover:border-neutral-400'
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Real-time Inventory Stock Badge & SKU */}
          <div className="flex items-center justify-between p-4 bg-white border border-[#EAE7E1] rounded-2xl">
            <div>
              <div className="text-[11px] text-neutral-500 font-mono">
                SKU: {activeVariant?.sku ?? 'N/A'}
              </div>
              <div className="text-xs font-semibold mt-1">
                {isOutOfStock ? (
                  <span className="text-red-600 flex items-center gap-1.5">
                    <span>✕</span> Bu varyantın stoğu tükenmiştir
                  </span>
                ) : availableStock <= 5 ? (
                  <span className="text-amber-700 flex items-center gap-1.5">
                    <span>⚠️</span> Kritik Stok: Yalnızca {availableStock} adet kaldı!
                  </span>
                ) : (
                  <span className="text-emerald-700 flex items-center gap-1.5">
                    <span>✓</span> Stokta Hazır ({availableStock} adet)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quantity & Add to Cart Action */}
          <div className="space-y-4 pt-2">
            <div className="flex gap-4 items-center">
              {/* Quantity Counter */}
              <div className="flex items-center border border-[#EAE7E1] rounded-xl bg-white p-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1 || isOutOfStock}
                  className="w-10 h-10 flex items-center justify-center text-neutral-600 hover:text-neutral-950 disabled:opacity-30 rounded-lg text-sm font-bold"
                >
                  -
                </button>
                <span className="w-12 text-center font-mono font-bold text-sm text-neutral-950">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (quantity >= availableStock) {
                      toast.warning(`Maksimum stok miktarına (${availableStock} adet) ulaştınız.`);
                      return;
                    }
                    setQuantity((q) => q + 1);
                  }}
                  disabled={quantity >= availableStock || isOutOfStock}
                  className="w-10 h-10 flex items-center justify-center text-neutral-600 hover:text-neutral-950 disabled:opacity-30 rounded-lg text-sm font-bold"
                >
                  +
                </button>
              </div>

              {/* Add to Cart Button */}
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={isOutOfStock || isAdding || !activeVariant}
                className="flex-1 py-4 px-6 bg-neutral-950 hover:bg-neutral-800 disabled:bg-neutral-200 text-white disabled:text-neutral-400 font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-md flex items-center justify-center gap-2 hover:scale-[1.01]"
              >
                {isAdding ? (
                  'Ekleniyor...'
                ) : isOutOfStock ? (
                  'Stokta Yok'
                ) : (
                  <>
                    <span>🛍️</span>
                    <span>Sepete Ekle</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Perks Guarantee Strip */}
          <div className="border-t border-[#EAE7E1] pt-6 grid grid-cols-2 gap-4 text-xs text-neutral-500">
            <div className="flex items-center gap-2.5">
              <span className="text-base">🚚</span>
              <span>1-3 İş Gününde Hızlı Kargo</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-base">🔄</span>
              <span>14 Gün Kolay İade & Değişim</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

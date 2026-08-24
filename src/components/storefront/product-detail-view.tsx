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
  const colors = Array.from(new Set(variants.map((v) => v.color)));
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Breadcrumbs */}
      <nav className="text-xs text-zinc-500 flex items-center gap-2">
        <Link href="/" className="hover:text-zinc-300">
          Ana Sayfa
        </Link>
        <span>/</span>
        <Link href="/products" className="hover:text-zinc-300">
          Ürünler
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link href={`/category/${product.category.slug}`} className="hover:text-zinc-300">
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-zinc-300 font-medium truncate max-w-xs">{product.name}</span>
      </nav>

      {/* Main PDP Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
        {/* Left: Multi-Image Media Gallery */}
        <ProductMediaGallery
          images={product.images ?? []}
          productName={product.name}
          selectedColor={selectedColor}
        />

        {/* Right: Product Details & Purchase Form */}
        <div className="space-y-8 bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-8 backdrop-blur-xs">
          <div>
            {product.category && (
              <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-zinc-950 text-zinc-300 border border-zinc-800 mb-3">
                {product.category.name}
              </span>
            )}
            <h1 className="text-2xl sm:text-3xl font-black text-zinc-100 tracking-tight">
              {product.name}
            </h1>
            <div className="mt-3 flex items-baseline gap-4">
              <span className="font-mono text-3xl font-bold text-orange-400">
                {formattedPrice}
              </span>
              <span className="text-xs text-zinc-500">KDV Dahil</span>
            </div>
          </div>

          {product.description && (
            <p className="text-sm text-zinc-400 leading-relaxed border-t border-b border-zinc-800 py-4">
              {product.description}
            </p>
          )}

          {/* Color Selector */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider">
              Renk: <span className="text-orange-400 font-normal">{selectedColor}</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {colors.map((color) => {
                const isSelected = selectedColor === color;
                return (
                  <button
                    key={color}
                    onClick={() => handleColorSelect(color)}
                    className={`px-4 py-2 rounded-xl text-xs font-medium transition-all ${
                      isSelected
                        ? 'bg-orange-600 text-white font-bold shadow-lg shadow-orange-950/50 border border-orange-500'
                        : 'bg-zinc-950 text-zinc-400 hover:text-white border border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    {color}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size Selector */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider">
              Beden: <span className="text-orange-400 font-normal">{selectedSize}</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {availableSizesForColor.map((size) => {
                const isSelected = selectedSize === size;
                return (
                  <button
                    key={size}
                    onClick={() => {
                      setSelectedSize(size);
                      setQuantity(1);
                    }}
                    className={`min-w-[48px] py-2 px-3 rounded-xl text-xs font-mono font-bold transition-all ${
                      isSelected
                        ? 'bg-orange-600 text-white shadow-lg shadow-orange-950/50 border border-orange-500'
                        : 'bg-zinc-950 text-zinc-300 hover:text-white border border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Real-time Inventory Stock Badge & SKU */}
          <div className="flex items-center justify-between p-4 bg-zinc-950/80 border border-zinc-800 rounded-2xl">
            <div>
              <div className="text-[11px] text-zinc-500 font-mono">
                SKU: {activeVariant?.sku ?? 'N/A'}
              </div>
              <div className="text-xs font-semibold mt-1">
                {isOutOfStock ? (
                  <span className="text-red-400 flex items-center gap-1.5">
                    <span>❌</span> Bu varyantın stoğu tükenmiştir
                  </span>
                ) : availableStock <= 5 ? (
                  <span className="text-amber-400 flex items-center gap-1.5">
                    <span>⚠️</span> Kritik Stok: Yalnızca {availableStock} adet kaldı!
                  </span>
                ) : (
                  <span className="text-emerald-400 flex items-center gap-1.5">
                    <span>✅</span> Stokta Var ({availableStock} adet hazır)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quantity & Add to Cart Action */}
          <div className="space-y-4 pt-2">
            <div className="flex gap-4 items-center">
              {/* Quantity Counter */}
              <div className="flex items-center border border-zinc-700 rounded-xl bg-zinc-950 p-1">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1 || isOutOfStock}
                  className="w-10 h-10 flex items-center justify-center text-zinc-400 hover:text-white disabled:opacity-30 rounded-lg"
                >
                  -
                </button>
                <span className="w-12 text-center font-mono font-bold text-sm text-zinc-100">
                  {quantity}
                </span>
                <button
                  onClick={() => {
                    if (quantity >= availableStock) {
                      toast.warning(`Maksimum stok miktarına (${availableStock} adet) ulaştınız.`);
                      return;
                    }
                    setQuantity((q) => q + 1);
                  }}
                  disabled={quantity >= availableStock || isOutOfStock}
                  className="w-10 h-10 flex items-center justify-center text-zinc-400 hover:text-white disabled:opacity-30 rounded-lg"
                >
                  +
                </button>
              </div>

              {/* Add to Cart Button */}
              <button
                onClick={handleAddToCart}
                disabled={isOutOfStock || isAdding || !activeVariant}
                className="flex-1 py-3.5 px-6 bg-orange-600 hover:bg-orange-500 disabled:bg-zinc-800 text-white disabled:text-zinc-500 font-bold text-sm rounded-xl transition-all shadow-lg shadow-orange-950/40 flex items-center justify-center gap-2 hover:scale-[1.01]"
              >
                {isAdding ? (
                  'Sepete Ekleniyor...'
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
          <div className="border-t border-zinc-800/80 pt-6 grid grid-cols-2 gap-4 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <span className="text-base">🚚</span>
              <span>Hızlı Kargo (1-3 İş Günü)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-base">🔄</span>
              <span>14 Gün Koşulsuz İade</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

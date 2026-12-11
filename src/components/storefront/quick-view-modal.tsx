'use client';

import { useState, useEffect } from 'react';
import type { ProductEntity, VariantEntity } from '@/lib/repositories/interfaces/types';
import { describeVariantColor } from '@/lib/catalog/variant-color';
import { useCart } from './cart-provider';
import { toast } from 'sonner';
import Link from 'next/link';
import { ProductPlaceholder } from './product-placeholder';
import { ProductDisplayImage } from './product-display-image';

interface QuickViewModalProps {
  product: ProductEntity;
  isOpen?: boolean;
  onClose: () => void;
}

export function QuickViewModal({ product, isOpen = true, onClose }: QuickViewModalProps) {
  const { addToCart, openCart } = useCart();
  const variants = product.variants ?? [];

  const colors = Array.from(new Set(variants.map((v) => v.color).filter(Boolean)));
  const [selectedColor, setSelectedColor] = useState<string>(colors[0] ?? '');

  const availableSizesForColor = variants
    .filter((v) => v.color === selectedColor)
    .map((v) => v.size);

  const [selectedSize, setSelectedSize] = useState<string>(availableSizesForColor[0] ?? '');
  const [isAdding, setIsAdding] = useState(false);

  const activeVariant: VariantEntity | undefined = variants.find(
    (v) => v.color === selectedColor && v.size === selectedSize,
  );

  const availableStock = activeVariant?.inventory?.quantity ?? 0;
  const isOutOfStock = availableStock <= 0;

  // ESC key and body scroll lock management
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const formattedPrice = (product.basePrice / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  const handleAddToCart = async () => {
    if (!activeVariant || isOutOfStock) return;
    setIsAdding(true);

    const res = await addToCart(activeVariant.id, 1);
    setIsAdding(false);

    if (res.success) {
      toast.success(`${product.name} sepete eklendi!`);
      onClose();
      openCart();
    } else {
      toast.error(res.error || 'Ürün sepete eklenemedi.');
    }
  };

  const primaryImg =
    product.images?.find((img) => {
      const variant = product.variants?.find((v) => v.id === img.variantId);
      return variant?.color === selectedColor;
    })?.url ||
    product.images?.find((img) => img.isPrimary)?.url ||
    product.images?.[0]?.url;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-view-title"
        className="relative w-full max-w-2xl bg-white border border-stone-brand rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row text-neutral-900 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-neutral-100 text-neutral-600 hover:text-neutral-950 flex items-center justify-center transition-colors border border-stone-brand"
          aria-label="Kapat"
        >
          ✕
        </button>

        {/* Product Image Stage */}
        <div className="w-full md:w-1/2 aspect-[3/4] bg-sand relative overflow-hidden flex items-center justify-center">
          {primaryImg ? (
            <ProductDisplayImage
              src={primaryImg}
              alt={product.name}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover object-center"
            />
          ) : (
            <ProductPlaceholder iconClassName="w-16 h-16 opacity-40" />
          )}
        </div>

        {/* Content */}
        <div className="w-full md:w-1/2 p-6 sm:p-8 flex flex-col justify-between space-y-6">
          <div>
            {product.category && (
              <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-400 block mb-1">
                {product.category.name}
              </span>
            )}
            <h2 id="quick-view-title" className="font-serif text-xl font-bold text-neutral-950 leading-tight">
              {product.name}
            </h2>
            <div className="text-lg font-bold text-neutral-900 mt-2 font-mono">
              {formattedPrice}
            </div>

            {product.description && (
              <p className="text-xs text-neutral-500 mt-3 line-clamp-3 leading-relaxed">
                {product.description}
              </p>
            )}

            {/* Colors */}
            {colors.length > 0 && (
              <div className="mt-5">
                <label className="block text-xs font-semibold text-neutral-700 mb-2">
                  Renk: <span className="font-bold text-neutral-950">{describeVariantColor(selectedColor).label}</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={selectedColor === c}
                      onClick={() => {
                        setSelectedColor(c);
                        const newSizes = variants.filter((v) => v.color === c).map((v) => v.size);
                        if (!newSizes.includes(selectedSize)) {
                          setSelectedSize(newSizes[0] ?? '');
                        }
                      }}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                        selectedColor === c
                          ? 'bg-neutral-950 text-white border-neutral-950 font-bold shadow-xs'
                          : 'bg-cream text-neutral-700 border-stone-brand hover:border-neutral-400'
                      }`}
                    >
                      {describeVariantColor(c).label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Sizes with Live Stock Detection */}
            {availableSizesForColor.length > 0 && (
              <div className="mt-4">
                <label className="block text-xs font-semibold text-neutral-700 mb-2">
                  Beden: <span className="font-bold text-neutral-950">{selectedSize}</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {availableSizesForColor.map((s) => {
                    const variantForSize = variants.find(
                      (v) => v.color === selectedColor && v.size === s,
                    );
                    const isSizeOutOfStock = (variantForSize?.inventory?.quantity ?? 0) <= 0;

                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSize(s)}
                        className={`min-w-11 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border relative ${
                          selectedSize === s
                            ? 'bg-neutral-950 text-white border-neutral-950 font-bold shadow-xs'
                            : isSizeOutOfStock
                            ? 'bg-neutral-100 text-neutral-400 border-neutral-200 line-through'
                            : 'bg-cream text-neutral-700 border-stone-brand hover:border-neutral-400'
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>

                {availableStock > 0 && availableStock <= 3 && (
                  <span className="text-[11px] text-amber-700 font-bold mt-2 block animate-pulse">
                    ⚠️ Son {availableStock} adet kaldı!
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="space-y-3 pt-4 border-t border-stone-brand">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isAdding || isOutOfStock || !activeVariant}
              className="w-full py-3.5 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isAdding
                ? 'Ekleniyor...'
                : isOutOfStock
                ? 'Tükendi'
                : 'Sepete Ekle'}
            </button>

            <Link
              href={`/products/${product.id}`}
              onClick={onClose}
              className="block text-center text-xs font-bold text-neutral-700 hover:text-neutral-950 underline underline-offset-4 transition-colors"
            >
              Detaylı Ürün Sayfasına Git →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

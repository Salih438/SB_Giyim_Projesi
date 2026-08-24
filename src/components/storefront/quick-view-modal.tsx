'use client';

import { useState } from 'react';
import type { ProductEntity, VariantEntity } from '@/lib/repositories/interfaces/types';
import { useCart } from './cart-provider';
import { toast } from 'sonner';
import Link from 'next/link';

interface QuickViewModalProps {
  product: ProductEntity;
  isOpen: boolean;
  onClose: () => void;
}

export function QuickViewModal({ product, isOpen, onClose }: QuickViewModalProps) {
  const { addToCart, openCart } = useCart();
  const variants = product.variants ?? [];

  const colors = Array.from(new Set(variants.map((v) => v.color)));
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

  if (!isOpen) return null;

  const formattedPrice = (product.basePrice / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  const handleAddToCart = async () => {
    if (!activeVariant) return;
    setIsAdding(true);

    const res = await addToCart(activeVariant.id, 1);
    setIsAdding(false);

    if (res.success) {
      toast.success(`${product.name} sepete eklendi!`, {
        action: {
          label: 'Sepeti Gör',
          onClick: () => {
            onClose();
            openCart();
          },
        },
      });
      onClose();
    } else {
      toast.error(res.error ?? 'Sepete eklenemedi.');
    }
  };

  const primaryImg = product.images?.find((img) => img.isPrimary)?.url || product.images?.[0]?.url;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl relative animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-white rounded-full bg-zinc-800/80 hover:bg-zinc-800"
        >
          ✕
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
          {/* Product Image Stage */}
          <div className="aspect-[3/4] bg-zinc-950 rounded-2xl overflow-hidden flex items-center justify-center border border-zinc-800">
            {primaryImg ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={primaryImg}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-7xl">👕</div>
            )}
          </div>

          {/* Details & Quick Add */}
          <div className="space-y-4">
            <div>
              <span className="text-[11px] font-semibold text-orange-400 uppercase tracking-wider">
                {product.category?.name ?? 'SB Giyim'}
              </span>
              <h2 className="text-xl font-bold text-zinc-100 mt-1">{product.name}</h2>
              <div className="font-mono text-2xl font-black text-orange-400 mt-2">
                {formattedPrice}
              </div>
            </div>

            {/* Colors */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-400">Renk: {selectedColor}</span>
              <div className="flex flex-wrap gap-1.5">
                {colors.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      setSelectedColor(c);
                      const validSizes = variants.filter((v) => v.color === c).map((v) => v.size);
                      if (!validSizes.includes(selectedSize)) {
                        setSelectedSize(validSizes[0] ?? '');
                      }
                    }}
                    className={`px-3 py-1 rounded-lg text-xs transition-colors ${
                      selectedColor === c
                        ? 'bg-orange-600 text-white font-bold'
                        : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Sizes */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-zinc-400">Beden: {selectedSize}</span>
              <div className="flex flex-wrap gap-1.5">
                {availableSizesForColor.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSelectedSize(s)}
                    className={`min-w-[36px] py-1 px-2 rounded-lg text-xs font-mono font-bold transition-colors ${
                      selectedSize === s
                        ? 'bg-orange-600 text-white'
                        : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Stock status */}
            <div className="text-xs">
              {isOutOfStock ? (
                <span className="text-red-400">❌ Stokta Yok</span>
              ) : (
                <span className="text-emerald-400">✅ Stokta Var ({availableStock} Adet)</span>
              )}
            </div>

            {/* Add to Cart & Full View Links */}
            <div className="space-y-2 pt-2">
              <button
                onClick={handleAddToCart}
                disabled={isOutOfStock || isAdding || !activeVariant}
                className="w-full py-3 bg-orange-600 hover:bg-orange-500 disabled:bg-zinc-800 text-white text-xs font-bold rounded-xl transition-all shadow-lg shadow-orange-950/40"
              >
                {isAdding ? 'Ekleniyor...' : 'Sepete Ekle'}
              </button>

              <Link
                href={`/products/${product.id}`}
                onClick={onClose}
                className="block text-center text-xs text-zinc-400 hover:text-orange-400 transition-colors py-1"
              >
                Tüm Detayları Gör →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

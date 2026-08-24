'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { ProductEntity } from '@/lib/repositories/interfaces/types';
import { QuickViewModal } from './quick-view-modal';

interface ProductCardProps {
  product: ProductEntity;
}

export function ProductCard({ product }: ProductCardProps) {
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);

  const formattedPrice = (product.basePrice / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  // Calculate total available stock across all variants
  const totalStock = product.variants?.reduce(
    (sum, v) => sum + (v.inventory?.quantity ?? 0),
    0,
  ) ?? 0;

  const isOutOfStock = totalStock <= 0;
  const isLowStock = totalStock > 0 && totalStock <= 5;

  // Extract unique colors
  const colors = Array.from(new Set(product.variants?.map((v) => v.color) ?? []));
  const sizes = Array.from(new Set(product.variants?.map((v) => v.size) ?? []));

  const productUrl = `/products/${product.id}`;

  // Find image matching selected color, primary image, or first available image
  const primaryImg =
    (selectedColor &&
      product.images?.find((img) => {
        const variant = product.variants?.find((v) => v.id === img.variantId);
        return variant?.color === selectedColor;
      })?.url) ||
    product.images?.find((img) => img.isPrimary)?.url ||
    product.images?.[0]?.url;

  return (
    <>
      <div className="group relative bg-zinc-900 border border-zinc-800/80 rounded-2xl overflow-hidden hover:border-orange-500/50 transition-all duration-300 flex flex-col shadow-sm hover:shadow-xl hover:shadow-orange-950/20">
        {/* Product Image Stage */}
        <div className="relative aspect-[4/5] bg-zinc-950 flex items-center justify-center overflow-hidden">
          <Link href={productUrl} className="w-full h-full flex items-center justify-center">
            {primaryImg ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={primaryImg}
                alt={product.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div className="text-6xl group-hover:scale-110 transition-transform duration-500 select-none">
                👕
              </div>
            )}
          </Link>

          {/* Quick View Button overlay */}
          <button
            type="button"
            onClick={() => setIsQuickViewOpen(true)}
            className="absolute bottom-3 inset-x-4 py-2 bg-zinc-950/90 hover:bg-orange-600 border border-zinc-700/80 text-white text-xs font-bold rounded-xl shadow-lg backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-all duration-200 transform translate-y-2 group-hover:translate-y-0"
          >
            ⚡ Hızlı İncele
          </button>

          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start pointer-events-none">
            {product.category && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-zinc-900/90 text-zinc-300 border border-zinc-700/80 backdrop-blur-xs">
                {product.category.name}
              </span>
            )}

            {isOutOfStock ? (
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-950/90 text-red-400 border border-red-800 backdrop-blur-xs">
                TÜKENDİ
              </span>
            ) : isLowStock ? (
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-950/90 text-amber-400 border border-amber-800 backdrop-blur-xs">
                SON {totalStock} ÜRÜN
              </span>
            ) : null}
          </div>
        </div>

        {/* Product Info */}
        <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
          <div>
            {/* Interactive Color Swatches & Size tags */}
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-1 flex-wrap">
                {colors.slice(0, 4).map((c) => {
                  const isSelected = selectedColor === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSelectedColor(isSelected ? null : c)}
                      className={`px-1.5 py-0.5 rounded text-[10px] transition-colors ${
                        isSelected
                          ? 'bg-orange-600 text-white font-bold'
                          : 'bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-700/60'
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>

              <span className="text-[10px] text-zinc-500 font-mono">
                {sizes.join(', ')}
              </span>
            </div>

            <Link href={productUrl}>
              <h3 className="text-sm font-semibold text-zinc-100 group-hover:text-orange-400 transition-colors line-clamp-1">
                {product.name}
              </h3>
            </Link>

            {product.description && (
              <p className="text-xs text-zinc-500 line-clamp-1 mt-0.5">
                {product.description}
              </p>
            )}
          </div>

          {/* Price & Action */}
          <div className="flex items-center justify-between pt-3 border-t border-zinc-800/80">
            <div className="font-mono text-base font-bold text-zinc-100">{formattedPrice}</div>
            <Link
              href={productUrl}
              className="px-3 py-1.5 bg-zinc-800 hover:bg-orange-600 text-zinc-200 hover:text-white text-xs font-semibold rounded-lg transition-colors"
            >
              İncele →
            </Link>
          </div>
        </div>
      </div>

      {/* Quick View Modal */}
      <QuickViewModal
        product={product}
        isOpen={isQuickViewOpen}
        onClose={() => setIsQuickViewOpen(false)}
      />
    </>
  );
}

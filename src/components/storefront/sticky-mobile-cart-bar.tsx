'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';

interface StickyMobileCartBarProps {
  productName: string;
  formattedPrice: string;
  primaryImage?: string;
  selectedColor?: string;
  selectedSize?: string;
  isOutOfStock: boolean;
  isAdding: boolean;
  onAddToCart: () => void;
  onOpenBackInStock: () => void;
}

export function StickyMobileCartBar({
  productName,
  formattedPrice,
  primaryImage,
  selectedColor,
  selectedSize,
  isOutOfStock,
  isAdding,
  onAddToCart,
  onOpenBackInStock,
}: StickyMobileCartBarProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Show sticky bar after scrolling past 450px
      if (window.scrollY > 450) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white/95 backdrop-blur-md border-t border-stone-brand pt-3 px-3 sm:px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-2xl animate-in slide-in-from-bottom duration-300">
      <div className="flex items-center justify-between gap-2 sm:gap-3">

        {/* Product Snapshot */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="w-10 h-12 rounded-xl bg-sand overflow-hidden flex-shrink-0 relative border border-stone-brand">
            {primaryImage ? (
              <Image
                src={primaryImage}
                alt={productName}
                fill
                sizes="40px"
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs">👔</div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h4 className="font-bold text-xs text-neutral-950 truncate max-w-[140px]">
              {productName}
            </h4>
            <div className="flex min-w-0 flex-wrap items-center gap-1 text-[11px] text-neutral-500">
              <span className="font-mono font-bold text-neutral-950">{formattedPrice}</span>
              {selectedSize && <span>• {selectedSize}</span>}
              {selectedColor && <span className="truncate">• {selectedColor}</span>}
            </div>
          </div>
        </div>

        {/* CTA Action Button */}
        <div className="shrink-0">
          {isOutOfStock ? (
            <button
              type="button"
              onClick={onOpenBackInStock}
              className="px-3 sm:px-4 py-2.5 bg-amber-900/90 hover:bg-amber-900 text-white rounded-xl text-xs font-bold whitespace-nowrap transition-colors flex items-center gap-1 shadow-xs"
            >
              <span>🔔</span>
              <span>Haber Ver</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddToCart}
              disabled={isAdding}
              className="px-3 sm:px-5 py-2.5 bg-neutral-950 hover:bg-neutral-800 disabled:bg-neutral-300 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center gap-1.5 whitespace-nowrap"
            >
              {isAdding ? (
                'Ekleniyor...'
              ) : (
                <>
                  <span>🛍️</span>
                  <span>Sepete Ekle</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import type { ProductImageEntity, VariantEntity } from '@/lib/repositories/interfaces/types';
import { ProductPlaceholder } from './product-placeholder';

interface ProductMediaGalleryProps {
  images: ProductImageEntity[];
  productName: string;
  selectedColor?: string;
  variants?: VariantEntity[];
}

export function ProductMediaGallery({
  images,
  productName,
  selectedColor,
  variants,
}: ProductMediaGalleryProps) {
  const [userSelectedId, setUserSelectedId] = useState<string | null>(null);
  const [prevColor, setPrevColor] = useState<string | undefined>(selectedColor);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const activeImages = images && images.length > 0 ? images : [];

  // Reset user selection when selectedColor changes so the color-matching image takes precedence
  if (selectedColor !== prevColor) {
    setPrevColor(selectedColor);
    setUserSelectedId(null);
  }

  // Determine active image: user click > matching variant color image > primary > first
  let currentImage = activeImages[0];

  if (userSelectedId) {
    const found = activeImages.find((img) => img.id === userSelectedId);
    if (found) currentImage = found;
  } else if (selectedColor && variants && variants.length > 0) {
    const matchingVariantIds = variants
      .filter((v) => v.color.toLowerCase() === selectedColor.toLowerCase())
      .map((v) => v.id);

    const matchingImg = activeImages.find(
      (img) => img.variantId && matchingVariantIds.includes(img.variantId),
    );

    if (matchingImg) {
      currentImage = matchingImg;
    }
  }

  const currentIndex = activeImages.findIndex((img) => img.id === currentImage?.id);
  const safeIndex = currentIndex >= 0 ? currentIndex : 0;

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextIdx = (safeIndex + 1) % activeImages.length;
    setUserSelectedId(activeImages[nextIdx]!.id);
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    const prevIdx = (safeIndex - 1 + activeImages.length) % activeImages.length;
    setUserSelectedId(activeImages[prevIdx]!.id);
  };

  // Lightbox ESC key listener and scroll lock
  useEffect(() => {
    if (!isLightboxOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsLightboxOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLightboxOpen]);

  return (
    <div className="space-y-4">
      {/* Main Showcase Stage */}
      <div className="relative aspect-[3/4] bg-sand border border-stone-brand rounded-3xl overflow-hidden shadow-xs flex items-center justify-center group">
        {currentImage?.url ? (
          <div
            className="w-full h-full relative cursor-zoom-in"
            onClick={() => setIsLightboxOpen(true)}
          >
            <Image
              src={currentImage.url}
              alt={currentImage.altText || productName}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
            />
          </div>
        ) : (
          <ProductPlaceholder iconClassName="w-24 h-24 opacity-40" />
        )}

        {/* Slide Counter Badge */}
        {activeImages.length > 1 && (
          <div className="absolute top-4 left-4 px-3 py-1 bg-black/60 backdrop-blur-xs text-white text-[11px] font-mono font-bold rounded-full pointer-events-none select-none">
            {safeIndex + 1} / {activeImages.length}
          </div>
        )}

        {/* Navigation Arrows for Quick Browsing */}
        {activeImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/80 hover:bg-white text-neutral-800 rounded-full flex items-center justify-center text-sm shadow-md backdrop-blur-xs transition-opacity opacity-0 group-hover:opacity-100 sm:opacity-70"
              aria-label="Önceki Görsel"
            >
              ←
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-white/80 hover:bg-white text-neutral-800 rounded-full flex items-center justify-center text-sm shadow-md backdrop-blur-xs transition-opacity opacity-0 group-hover:opacity-100 sm:opacity-70"
              aria-label="Sonraki Görsel"
            >
              →
            </button>
          </>
        )}

        {/* Zoom Overlay Trigger */}
        {currentImage?.url && (
          <button
            type="button"
            onClick={() => setIsLightboxOpen(true)}
            className="absolute bottom-4 right-4 w-10 h-10 bg-white/90 hover:bg-white border border-stone-brand rounded-full text-neutral-700 hover:text-neutral-950 backdrop-blur-xs transition-colors shadow-md flex items-center justify-center"
            title="Tam Ekran Görüntüle"
            aria-label="Tam Ekran Büyüt"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" />
            </svg>
          </button>
        )}

        {/* Mobile Page Dots */}
        {activeImages.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 sm:hidden bg-black/40 backdrop-blur-xs px-2.5 py-1 rounded-full pointer-events-none">
            {activeImages.map((img, idx) => (
              <div
                key={img.id || idx}
                className={`w-1.5 h-1.5 rounded-full transition-all ${
                  idx === safeIndex ? 'bg-white w-3.5' : 'bg-white/50'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Thumbnails Row */}
      {activeImages.length > 1 && (
        <div className="flex items-center gap-3 overflow-x-auto overscroll-x-contain pb-2 scrollbar-none touch-pan-x">
          {activeImages.map((img, idx) => {
            const isSelected = currentImage?.id ? img.id === currentImage.id : idx === 0;
            return (
              <button
                key={img.id || idx}
                type="button"
                onClick={() => setUserSelectedId(img.id)}
                className={`relative w-20 h-24 rounded-2xl overflow-hidden shrink-0 border transition-all active:scale-95 touch-manipulation ${
                  isSelected
                    ? 'border-neutral-950 ring-2 ring-neutral-950 scale-105 shadow-sm'
                    : 'border-stone-brand hover:border-neutral-400 opacity-70 hover:opacity-100'
                }`}
              >

                <Image
                  src={img.url}
                  alt={img.altText || `${productName} Görsel ${idx + 1}`}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {isLightboxOpen && currentImage?.url && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ürün Görseli Önizleme"
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setIsLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            aria-label="Kapat"
            className="absolute top-6 right-6 w-10 h-10 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center text-lg font-bold transition-colors"
          >
            ✕
          </button>
          <div
            className="relative w-[90vw] h-[85vh] max-w-4xl animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={currentImage.url}
              alt={currentImage.altText || productName}
              fill
              sizes="90vw"
              className="object-contain rounded-2xl shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}

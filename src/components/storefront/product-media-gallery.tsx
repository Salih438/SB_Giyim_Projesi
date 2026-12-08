'use client';

import { useState } from 'react';
import { ModalDialog } from '@/components/ui/modal-dialog';
import type { ProductImageEntity, VariantEntity } from '@/lib/repositories/interfaces/types';
import { ProductPlaceholder } from './product-placeholder';
import { ProductDisplayImage } from './product-display-image';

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
  const [selection, setSelection] = useState<{ id: string; color?: string }>();
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const activeImages = images && images.length > 0 ? images : [];

  const userSelectedId = selection?.color === selectedColor ? selection?.id : undefined;
  const selectImage = (id: string) => setSelection({ id, color: selectedColor });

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
    selectImage(activeImages[nextIdx]!.id);
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    const prevIdx = (safeIndex - 1 + activeImages.length) % activeImages.length;
    selectImage(activeImages[prevIdx]!.id);
  };

  return (
    <div className="space-y-4">
      {/* Main Showcase Stage */}
      <div className="relative aspect-[3/4] bg-sand border border-stone-brand rounded-3xl overflow-hidden shadow-xs flex items-center justify-center group">
        {currentImage?.url ? (
          <button
            type="button"
            aria-label="Ürün görselini büyüt"
            className="w-full h-full relative cursor-zoom-in"
            onClick={() => setIsLightboxOpen(true)}
          >
            <ProductDisplayImage
              src={currentImage.url}
              alt={currentImage.altText || productName}
              fill
              loading="eager"
              fetchPriority="high"
              sizes="(min-width: 1280px) 582px, (min-width: 1024px) calc((100vw - 7rem) / 2), (min-width: 640px) calc(100vw - 3rem), calc(100vw - 2rem)"
              className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
            />
          </button>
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
                onClick={() => selectImage(img.id)}
                aria-label={`Görsel ${idx + 1}`}
                aria-pressed={isSelected}
                className={`relative w-20 h-24 rounded-2xl overflow-hidden shrink-0 border transition-all active:scale-95 touch-manipulation ${
                  isSelected
                    ? 'border-neutral-950 ring-2 ring-neutral-950 scale-105 shadow-sm'
                    : 'border-stone-brand hover:border-neutral-400 opacity-70 hover:opacity-100'
                }`}
              >

                <ProductDisplayImage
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
        <ModalDialog labelId="lightbox-title" onClose={() => setIsLightboxOpen(false)} className="m-auto overflow-visible max-w-[calc(100%-2rem)] bg-transparent p-0 backdrop:bg-black/90">
          <h2 id="lightbox-title" className="sr-only">Ürün Görseli Önizleme</h2>
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            aria-label="Kapat"
            data-dialog-initial-focus
            className="absolute top-2 right-2 z-10 w-10 h-10 rounded-full bg-white/20 hover:bg-white/40 text-white flex items-center justify-center text-lg font-bold transition-colors"
          >
            ✕
          </button>
          <div
            className="relative w-[90vw] h-[85vh] max-w-4xl animate-in zoom-in-95 duration-200"
          >
            <ProductDisplayImage
              src={currentImage.url}
              alt={currentImage.altText || productName}
              fill
              sizes="90vw"
              className="object-contain rounded-2xl shadow-2xl"
            />
          </div>
        </ModalDialog>
      )}
    </div>
  );
}

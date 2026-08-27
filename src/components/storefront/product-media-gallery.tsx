'use client';

import { useState, useEffect } from 'react';
import type { ProductImageEntity, VariantEntity } from '@/lib/repositories/interfaces/types';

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
      <div className="relative aspect-[3/4] bg-[#F7F5F0] border border-[#EAE7E1] rounded-2xl overflow-hidden shadow-xs flex items-center justify-center group">
        {currentImage?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={currentImage.url}
            alt={currentImage.altText || productName}
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 cursor-zoom-in"
            onClick={() => setIsLightboxOpen(true)}
          />
        ) : (
          <div className="text-9xl select-none text-neutral-300">
            👔
          </div>
        )}

        {/* Zoom Overlay Trigger */}
        {currentImage?.url && (
          <button
            onClick={() => setIsLightboxOpen(true)}
            className="absolute bottom-4 right-4 w-10 h-10 bg-white/90 hover:bg-white border border-[#EAE7E1] rounded-full text-neutral-700 hover:text-neutral-950 backdrop-blur-xs transition-colors shadow-md flex items-center justify-center"
            title="Tam Ekran Görüntüle"
            aria-label="Tam Ekran Büyüt"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" />
            </svg>
          </button>
        )}
      </div>

      {/* Thumbnails Row */}
      {activeImages.length > 1 && (
        <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
          {activeImages.map((img, idx) => {
            const isSelected = currentImage?.id ? img.id === currentImage.id : idx === 0;
            return (
              <button
                key={img.id || idx}
                onClick={() => setUserSelectedId(img.id)}
                className={`relative w-20 h-24 rounded-xl overflow-hidden shrink-0 border transition-all ${
                  isSelected
                    ? 'border-neutral-950 ring-1 ring-neutral-950 scale-105 shadow-sm'
                    : 'border-[#EAE7E1] hover:border-neutral-400 opacity-70 hover:opacity-100'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={img.altText || `${productName} Görsel ${idx + 1}`}
                  className="w-full h-full object-cover"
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
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={currentImage.url}
            alt={currentImage.altText || productName}
            className="max-h-[90vh] max-w-[90vw] object-contain rounded-xl shadow-2xl animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

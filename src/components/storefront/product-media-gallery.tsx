'use client';

import { useState } from 'react';
import type { ProductImageEntity } from '@/lib/repositories/interfaces/types';

interface ProductMediaGalleryProps {
  images: ProductImageEntity[];
  productName: string;
  selectedColor?: string;
}

export function ProductMediaGallery({ images, productName }: ProductMediaGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const activeImages = images && images.length > 0 ? images : [];
  const currentImage = activeImages[selectedIndex] ?? activeImages[0];

  return (
    <div className="space-y-4">
      {/* Main Showcase Stage */}
      <div className="relative aspect-[4/5] bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl flex items-center justify-center group">
        {currentImage?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={currentImage.url}
            alt={currentImage.altText || productName}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 cursor-zoom-in"
            onClick={() => setIsLightboxOpen(true)}
          />
        ) : (
          <div className="text-9xl select-none animate-in zoom-in-95 duration-500">
            👕
          </div>
        )}

        {/* Zoom Overlay Trigger */}
        {currentImage?.url && (
          <button
            onClick={() => setIsLightboxOpen(true)}
            className="absolute bottom-4 right-4 p-2.5 bg-zinc-950/80 hover:bg-zinc-900 border border-zinc-800 rounded-full text-zinc-300 hover:text-white backdrop-blur-xs transition-colors shadow-lg"
            title="Tam Ekran Görüntüle"
          >
            🔍
          </button>
        )}
      </div>

      {/* Thumbnails Row */}
      {activeImages.length > 1 && (
        <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-thin">
          {activeImages.map((img, idx) => {
            const isSelected = idx === selectedIndex;
            return (
              <button
                key={img.id || idx}
                onClick={() => setSelectedIndex(idx)}
                className={`relative w-20 h-24 rounded-2xl overflow-hidden flex-shrink-0 border-2 transition-all ${
                  isSelected
                    ? 'border-orange-500 shadow-md shadow-orange-950/50 scale-105'
                    : 'border-zinc-800 hover:border-zinc-700 opacity-60 hover:opacity-100'
                }`}
              >
                {img.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={img.url}
                    alt={img.altText || `${productName} ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-zinc-950 flex items-center justify-center text-xl">
                    👕
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Lightbox / Fullscreen Modal */}
      {isLightboxOpen && currentImage?.url && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setIsLightboxOpen(false)}
        >
          <button
            onClick={() => setIsLightboxOpen(false)}
            className="absolute top-6 right-6 p-3 bg-zinc-900 border border-zinc-800 rounded-full text-white text-lg hover:bg-zinc-800"
          >
            ✕
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={currentImage.url}
            alt={currentImage.altText || productName}
            className="max-w-full max-h-[90vh] object-contain rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

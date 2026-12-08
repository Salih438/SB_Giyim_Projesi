'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { ProductEntity } from '@/lib/repositories/interfaces/types';
import { withStorefrontProductPhotos } from '@/lib/catalog/demo-catalog-image';
import { QuickViewModal } from './quick-view-modal';
import { useWishlist } from '@/lib/hooks/use-wishlist';
import { ProductDisplayImage } from './product-display-image';

const CATALOG_CARD_IMAGE_SIZES = '(min-width: 1280px) 292px, (min-width: 1024px) calc((100vw - 25rem) / 3), (min-width: 768px) calc((100vw - 6rem) / 3), calc((100vw - 3rem) / 2)';
const DEFAULT_CARD_IMAGE_SIZES = '(min-width: 1280px) 286px, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, calc((100vw - 3rem) / 2)';

/** Timestamp captured at module load — used to determine "new product" badge eligibility. */
const MODULE_LOAD_TIME = Date.now();

/** Products created within 30 days of page load are considered new. */
const NEW_PRODUCT_THRESHOLD_MS = 30 * 24 * 60 * 60 * 1000;

interface ProductCardProps {
  product: ProductEntity;
  priority?: boolean;
  catalogueGrid?: boolean;
}

export function ProductCard({ product: storedProduct, priority = false, catalogueGrid = false }: ProductCardProps) {
  const product = withStorefrontProductPhotos(storedProduct);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const { isWishlisted: checkWishlisted, toggleWishlist } = useWishlist();

  const isItemWishlisted = checkWishlisted(product.id);
  const productUrl = `/products/${product.id}`;
  const formattedPrice = (product.basePrice / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  // Calculate stock status
  const totalStock =
    product.variants?.reduce((acc, v) => acc + (v.inventory?.quantity ?? 0), 0) ?? 0;
  const isOutOfStock = Boolean(product.variants && product.variants.length > 0 && totalStock <= 0);

  // Only show "YENİ" badge for products added in the last 30 days
  const isNewProduct = Boolean(
    product.createdAt &&
      MODULE_LOAD_TIME - new Date(product.createdAt).getTime() < NEW_PRODUCT_THRESHOLD_MS,
  );

  // Extract unique colors & sizes
  const colors = Array.from(
    new Set(
      product.variants
        ?.map((v) => v.color)
        .filter((c): c is string => Boolean(c)) || [],
    ),
  );

  const sizes = Array.from(
    new Set(
      product.variants
        ?.map((v) => v.size)
        .filter((s): s is string => Boolean(s)) || [],
    ),
  );

  // Determine Primary & Secondary/Hover image based on selected color
  const colorFilteredImages = selectedColor
    ? product.images?.filter((img) => {
        const variant = product.variants?.find((v) => v.id === img.variantId);
        return variant?.color === selectedColor;
      })
    : [];

  const primaryImg =
    colorFilteredImages?.[0]?.url ||
    product.images?.find((img) => img.isPrimary)?.url ||
    product.images?.[0]?.url;

  const secondaryImg =
    colorFilteredImages?.[1]?.url ||
    product.images?.find((img) => !img.isPrimary)?.url ||
    primaryImg;

  const activeImg = isHovered && secondaryImg ? secondaryImg : primaryImg;

  return (
    <>
      <div
        className="group relative flex flex-col transition-all duration-300"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Product Image Stage (Aspect 3/4) */}
        <div className="relative aspect-[3/4] bg-sand rounded-2xl overflow-hidden mb-3 border border-stone-brand">
          <Link href={productUrl} prefetch={false} aria-label={product.name} className="w-full h-full block relative">
            <ProductDisplayImage
              src={activeImg}
              alt={product.name}
              fill
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : 'auto'}
              sizes={catalogueGrid ? CATALOG_CARD_IMAGE_SIZES : DEFAULT_CARD_IMAGE_SIZES}
              className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
              placeholderClassName="size-12 opacity-70"
            />
          </Link>

          {/* Status Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-1 z-10 pointer-events-none">
            {isOutOfStock ? (
              <span className="px-2.5 py-1 bg-neutral-900/90 text-white text-[10px] font-bold tracking-widest uppercase rounded-md shadow-xs backdrop-blur-xs">
                TÜKENDİ
              </span>
            ) : isNewProduct ? (
              <span className="px-2.5 py-1 bg-white/95 text-neutral-950 text-[10px] font-bold tracking-widest uppercase rounded-md shadow-xs border border-neutral-200 backdrop-blur-xs">
                YENİ
              </span>
            ) : null}
          </div>

          {/* Floating Wishlist Button with Enhanced Touch Target */}
          <button
            type="button"
            aria-label={isItemWishlisted ? 'Favorilerden çıkar' : 'Favorilere ekle'}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(product.id);
            }}
            className="absolute top-3 right-3 w-9 h-9 sm:w-8 sm:h-8 rounded-full bg-white/95 hover:bg-white text-neutral-700 hover:text-neutral-950 flex items-center justify-center shadow-md transition-all z-10 touch-manipulation"
          >
            <svg
              className={`w-4 h-4 transition-colors ${
                isItemWishlisted ? 'fill-neutral-900 text-neutral-900' : 'fill-none text-neutral-700'
              }`}
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
              />
            </svg>
          </button>

          {/* Quick View Button overlay sliding up smoothly */}
          <button
            type="button"
            onClick={() => setIsQuickViewOpen(true)}
            className="absolute bottom-0 inset-x-0 py-3 bg-neutral-950/90 hover:bg-neutral-900 text-white text-xs font-bold tracking-wider uppercase shadow-lg backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-3 group-hover:translate-y-0 text-center"
          >
            Hızlı İncele
          </button>
        </div>

        {/* Product Information */}
        <div className="flex flex-col space-y-1">
          {/* Category / Subtitle */}
          {product.category && (
            <span className="text-[11px] font-medium uppercase tracking-widest text-neutral-500">
              {product.category.name}
            </span>
          )}

          {/* Title */}
          <Link href={productUrl} prefetch={false} className="min-h-[2.5rem]">
            <h3 className="text-sm font-medium text-neutral-900 hover:text-neutral-600 transition-colors line-clamp-2">
              {product.name}
            </h3>
          </Link>

          {/* Formatted Price */}
          <div className="font-semibold text-sm text-neutral-950 tracking-tight">
            {formattedPrice}
          </div>

          {/* Color Dots & Size Pills */}
          <div className="flex items-center justify-between pt-1">
            {colors.length > 0 ? (
              <div className="flex items-center gap-1">
                {colors.map((c) => {
                  const isSelected = selectedColor === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Renk seç: ${c}`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedColor(isSelected ? null : c);
                      }}
                      className="p-1 -m-0.5 rounded-full flex items-center justify-center touch-manipulation group/swatch"
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-full border transition-all block ${
                          isSelected
                            ? 'border-neutral-950 ring-1 ring-neutral-950 scale-110'
                            : 'border-neutral-300 group-hover/swatch:border-neutral-600'
                        }`}
                        style={{
                          backgroundColor:
                            c.toLowerCase() === 'beyaz' || c.toLowerCase() === 'white'
                              ? '#ffffff'
                              : c.toLowerCase() === 'siyah' || c.toLowerCase() === 'black'
                              ? '#111111'
                              : c.toLowerCase() === 'lacivert' || c.toLowerCase() === 'navy'
                              ? '#1e293b'
                              : c.toLowerCase() === 'bej' || c.toLowerCase() === 'cream'
                              ? '#e6dfd5'
                              : c.toLowerCase() === 'haki' || c.toLowerCase() === 'khaki'
                              ? '#57534e'
                              : c.toLowerCase() === 'mavi' || c.toLowerCase() === 'blue'
                              ? '#3b82f6'
                              : c.toLowerCase() === 'kırmızı' || c.toLowerCase() === 'red'
                              ? '#ef4444'
                              : c.toLowerCase() === 'yeşil' || c.toLowerCase() === 'green'
                              ? '#22c55e'
                              : c.toLowerCase() === 'kahverengi' || c.toLowerCase() === 'brown'
                              ? '#92400e'
                              : c.toLowerCase() === 'gri' || c.toLowerCase() === 'grey' || c.toLowerCase() === 'gray'
                              ? '#9ca3af'
                              : '#a8a29e',
                        }}
                        title={c}
                      />
                    </button>
                  );
                })}
              </div>
            ) : (
              <span />
            )}


            {sizes.length > 0 && (
              <span className="text-[10px] text-neutral-400 font-sans tracking-wider uppercase">
                {sizes.slice(0, 4).join(' • ')}
                {sizes.length > 4 && (
                  <span className="text-neutral-300"> +{sizes.length - 4}</span>
                )}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Quick View Modal */}
      {isQuickViewOpen && (
        <QuickViewModal product={product} onClose={() => setIsQuickViewOpen(false)} />
      )}
    </>
  );
}

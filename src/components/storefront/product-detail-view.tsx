'use client';

import { useState } from 'react';
import type { ProductEntity, VariantEntity } from '@/lib/repositories/interfaces/types';
import { describeVariantColor } from '@/lib/catalog/variant-color';
import { useCart } from './cart-provider';
import { useWishlist } from '@/lib/hooks/use-wishlist';
import { ProductMediaGallery } from './product-media-gallery';
import { SizeGuideModal } from './size-guide-modal';
import { ProductInstallmentModal } from './product-installment-modal';
import { ProductSpecAccordions } from './product-spec-accordions';
import { BackInStockModal } from './back-in-stock-modal';
import { StickyMobileCartBar } from './sticky-mobile-cart-bar';
import { ProductReviews } from './product-reviews';
import { RelatedProducts } from './related-products';
import type { ProductReviewSummary } from '@/lib/services/review.service';
import Link from 'next/link';
import { toast } from 'sonner';
import { BellIcon, ShoppingBagIcon } from '@/components/ui/icons';

interface ProductDetailViewProps {
  isDemo: boolean;
  product: ProductEntity;
  reviewSummary?: ProductReviewSummary;
  userEmail?: string | null;
  relatedProducts?: ProductEntity[];
}

export function ProductDetailView({
  product,
  isDemo,
  reviewSummary,
  userEmail,
  relatedProducts = [],
}: ProductDetailViewProps) {
  const { addToCart, openCart } = useCart();
  const { isWishlisted: checkWishlisted, toggleWishlist } = useWishlist();
  const isItemWishlisted = checkWishlisted(product.id);

  // Modals State
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [isInstallmentOpen, setIsInstallmentOpen] = useState(false);
  const [isBackInStockOpen, setIsBackInStockOpen] = useState(false);

  const variants = product.variants ?? [];

  // Distinct colors and sizes
  const colors = Array.from(new Set(variants.map((v) => v.color).filter(Boolean)));
  const [selectedColor, setSelectedColor] = useState<string>(colors[0] ?? '');
  const selectedColorLabel = describeVariantColor(selectedColor).label;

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

  const installment3Monthly = (Math.round(product.basePrice / 3) / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  const primaryImage =
    product.images?.find((img) => img.isPrimary)?.url || product.images?.[0]?.url;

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
      toast.success(`${product.name} (${selectedColorLabel} / ${selectedSize}) sepete eklendi!`, {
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Breadcrumbs */}
      <nav aria-label="breadcrumb" className="text-xs text-neutral-500 uppercase tracking-widest font-semibold">
        <ol className="flex items-center gap-2 flex-wrap">
          <li className="inline-flex items-center">
            <Link href="/" className="hover:text-neutral-950 transition-colors">
              Ana Sayfa
            </Link>
          </li>
          <li aria-hidden="true" className="select-none text-neutral-300">/</li>
          <li className="inline-flex items-center">
            <Link href="/products" className="hover:text-neutral-950 transition-colors">
              Koleksiyon
            </Link>
          </li>
          {product.category && (
            <>
              <li aria-hidden="true" className="select-none text-neutral-300">/</li>
              <li className="inline-flex items-center">
                <Link
                  href={`/category/${product.category.slug}`}
                  className="hover:text-neutral-950 transition-colors"
                >
                  {product.category.name}
                </Link>
              </li>
            </>
          )}
          <li aria-hidden="true" className="select-none text-neutral-300">/</li>
          <li className="inline-flex items-center" aria-current="page">
            <span className="text-neutral-950 truncate max-w-xs">{product.name}</span>
          </li>
        </ol>
      </nav>

      {/* Main PDP Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
        {/* Left: Multi-Image Media Gallery */}
        <ProductMediaGallery
          images={product.images ?? []}
          selectedColor={selectedColor}
          productName={product.name}
          variants={variants}
        />

        {/* Right: Product Purchase & Attributes Pane */}
        <div className="space-y-6 lg:sticky lg:top-24">
          <div className="space-y-2 border-b border-stone-brand pb-6">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold tracking-widest text-neutral-400 uppercase">
                {product.category?.name ?? 'SB Collection'}
              </span>

              {/* Social Share Button */}
              <button
                type="button"
                onClick={() => {
                  if (typeof navigator !== 'undefined' && navigator.share) {
                    navigator
                      .share({
                        title: product.name,
                        url: window.location.href,
                      })
                      .catch(() => {});
                  } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
                    navigator.clipboard.writeText(window.location.href);
                    toast.success('Ürün bağlantısı panoya kopyalandı!');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-cream hover:bg-neutral-100 border border-stone-brand rounded-full text-xs font-semibold text-neutral-700 transition-colors"
                title="Ürünü Paylaş"
              >
                <span>🔗</span>
                <span>Paylaş</span>
              </button>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-neutral-950 tracking-tight">
              {product.name}
            </h1>

            {/* Price & Review Star Badge */}
            <div className="flex items-center justify-between pt-2">
              <div className="space-y-1">
                <div className="font-mono text-2xl sm:text-3xl font-bold text-neutral-950">
                  {formattedPrice}
                </div>
                {isDemo ? <p className="text-xs text-neutral-700">Demo fiyatı</p> : (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-emerald-700 font-semibold">
                    3 Taksit x {installment3Monthly}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsInstallmentOpen(true)}
                    className="text-xs text-neutral-500 hover:text-neutral-950 underline underline-offset-2 transition-colors font-medium"
                  >
                    Taksit Seçenekleri
                  </button>
                </div>
                )}
              </div>

              {reviewSummary && reviewSummary.totalReviews > 0 && (
                <div className="flex items-center gap-2 bg-cream border border-stone-brand px-3 py-1.5 rounded-full text-xs">
                  <span className="text-amber-500">★</span>
                  <span className="font-bold text-neutral-900">{reviewSummary.averageRating}</span>
                  <span className="text-neutral-400">({reviewSummary.totalReviews})</span>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          {product.description && (
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              {product.description}
            </p>
          )}

          {/* Color Swatches */}
          {colors.length > 0 && (
            <div className="space-y-3">
              <label className="block text-xs font-bold text-neutral-950 uppercase tracking-wider">
                Renk: <span className="font-normal text-neutral-600">{selectedColorLabel}</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {colors.map((color) => {
                  const isSelected = selectedColor === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleColorSelect(color)}
                      className={`px-4 py-2 rounded-xl text-xs font-medium transition-all ${
                        isSelected
                          ? 'bg-neutral-950 text-white font-bold shadow-xs'
                          : 'bg-white text-neutral-700 hover:text-neutral-950 border border-stone-brand hover:border-neutral-400'
                      }`}
                    >
                      {describeVariantColor(color).label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Size Selector with Size Guide Trigger */}
          {availableSizesForColor.length > 0 && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-neutral-950 uppercase tracking-wider">
                  Beden: <span className="font-normal text-neutral-600">{selectedSize}</span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsSizeGuideOpen(true)}
                  className="text-xs font-bold text-neutral-700 hover:text-neutral-950 underline underline-offset-4 inline-flex items-center gap-1 transition-colors"
                >
                  <span>📏</span> Beden Rehberi & Manken Ölçüsü
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {availableSizesForColor.map((size) => {
                  const isSelected = selectedSize === size;
                  const variantObj = variants.find(
                    (v) => v.color === selectedColor && v.size === size,
                  );
                  const sizeStock = variantObj?.inventory?.quantity ?? 0;
                  const isSizeEmpty = sizeStock <= 0;

                  return (
                    <button
                      key={size}
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={isSizeEmpty ? `${size}, stokta yok` : undefined}
                      onClick={() => {
                        setSelectedSize(size);
                        setQuantity(1);
                      }}
                      className={`min-w-12 py-2 px-3 rounded-xl text-xs font-mono font-bold transition-all relative ${
                        isSelected
                          ? 'bg-neutral-950 text-white shadow-xs'
                          : isSizeEmpty
                          ? 'bg-cream text-neutral-400 border border-dashed border-stone-brand hover:border-neutral-300'
                          : 'bg-white text-neutral-700 hover:text-neutral-950 border border-stone-brand hover:border-neutral-400'
                      }`}
                    >
                      <span>{size}</span>
                      {isSizeEmpty && (
                        <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-red-400" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Real-time Inventory Stock Badge & SKU */}
          <div className="flex items-center justify-between p-4 bg-white border border-stone-brand rounded-2xl">
            <div>
              <div className="text-[11px] text-neutral-500 font-mono">
                SKU: {activeVariant?.sku ?? 'N/A'}
              </div>
              <div className="text-xs font-semibold mt-1">
                {isOutOfStock ? (
                  <span className="text-red-600 flex items-center gap-1.5">
                    <span>✕</span> Bu bedenin stoğu tükenmiştir
                  </span>
                ) : availableStock <= 5 ? (
                  <span className="text-amber-700 flex items-center gap-1.5">
                    <span>⚠️</span> Kritik Stok: Yalnızca {availableStock} adet kaldı!
                  </span>
                ) : (
                  <span className="text-emerald-700 flex items-center gap-1.5">
                    <span>✓</span> Stokta Hazır ({availableStock} adet)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quantity & Add to Cart Action */}
          <div className="space-y-4 pt-2">
            <div className="flex gap-2 sm:gap-4 items-center">
              {/* Quantity Counter (only when in stock) */}
              {!isOutOfStock && (
                <div className="flex items-center border border-stone-brand rounded-xl bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="w-8 h-10 sm:w-10 flex items-center justify-center text-neutral-600 hover:text-neutral-950 disabled:opacity-30 rounded-lg text-sm font-bold"
                  >
                    -
                  </button>
                  <span className="w-8 sm:w-12 text-center font-mono font-bold text-sm text-neutral-950">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (quantity >= availableStock) {
                        toast.warning(`Maksimum stok miktarına (${availableStock} adet) ulaştınız.`);
                        return;
                      }
                      setQuantity((q) => q + 1);
                    }}
                    disabled={quantity >= availableStock}
                    className="w-8 h-10 sm:w-10 flex items-center justify-center text-neutral-600 hover:text-neutral-950 disabled:opacity-30 rounded-lg text-sm font-bold"
                  >
                    +
                  </button>
                </div>
              )}

              {/* Add to Cart or Back-in-Stock Button */}
              {isOutOfStock ? (
                <button
                  type="button"
                  onClick={() => setIsBackInStockOpen(true)}
                  className="flex-1 min-w-0 py-3 sm:py-4 px-2 sm:px-6 bg-amber-900/90 hover:bg-amber-900 text-white font-bold text-[10px] sm:text-xs uppercase tracking-wide sm:tracking-widest rounded-xl transition-all shadow-md flex items-center justify-center gap-1 sm:gap-2 hover:scale-[1.01]"
                >
                  <BellIcon className="w-4 h-4" />
                  <span>Gelince Haber Ver</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={isAdding || !activeVariant}
                  className="flex-1 min-w-0 py-3 sm:py-4 px-2 sm:px-6 bg-neutral-950 hover:bg-neutral-800 disabled:bg-neutral-200 text-white disabled:text-neutral-400 font-bold text-[10px] sm:text-xs uppercase tracking-wide sm:tracking-widest rounded-xl transition-all shadow-md flex items-center justify-center gap-1 sm:gap-2 hover:scale-[1.01]"
                >
                  {isAdding ? (
                    'Ekleniyor...'
                  ) : (
                    <>
                      <ShoppingBagIcon className="w-4 h-4" />
                      <span>Sepete Ekle</span>
                    </>
                  )}
                </button>
              )}

              {/* Wishlist Toggle Button */}
              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={isItemWishlisted ? 'Favorilerden Çıkar' : 'Favorilere Ekle'}
                className={`w-10 h-10 sm:w-14 sm:h-14 rounded-xl border flex items-center justify-center transition-all shadow-xs shrink-0 ${
                  isItemWishlisted
                    ? 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100'
                    : 'bg-white border-stone-brand text-neutral-700 hover:text-neutral-950 hover:border-neutral-400 hover:bg-cream'
                }`}
              >
                <svg
                  className="w-6 h-6 transition-transform active:scale-125"
                  fill={isItemWishlisted ? 'currentColor' : 'none'}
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
            </div>
          </div>

          {/* Garment Specifications, Fabric Care & Return Accordions */}
          <ProductSpecAccordions isDemo={isDemo} categoryName={product.category?.name} />

          {/* Perks Guarantee Strip */}
          <div className="border-t border-stone-brand pt-6 grid grid-cols-2 gap-4 text-xs text-neutral-500">
            <div className="flex items-center gap-2.5">
              <span className="text-base">🚚</span>
              <span>{isDemo ? 'Simüle edilen teslimat' : '1-3 İş Gününde Hızlı Kargo'}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-base">🔄</span>
              <span>{isDemo ? 'Demo iade senaryosu' : '14 Gün Kolay İade & Değişim'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      {reviewSummary && (
        <ProductReviews
          productId={product.id}
          initialReviews={reviewSummary.reviews}
          averageRating={reviewSummary.averageRating}
          totalReviews={reviewSummary.totalReviews}
          ratingDistribution={reviewSummary.ratingDistribution}
          userEmail={userEmail}
        />
      )}

      {/* Related Products / Cross-Sell Section */}
      <RelatedProducts products={relatedProducts} />

      {/* Size Guide Modal */}
      <SizeGuideModal
        isOpen={isSizeGuideOpen}
        onClose={() => setIsSizeGuideOpen(false)}
        categoryName={product.category?.name}
      />

      {/* Credit Card Installments Modal */}
      {!isDemo && <ProductInstallmentModal
        basePrice={product.basePrice}
        isOpen={isInstallmentOpen}
        onClose={() => setIsInstallmentOpen(false)}
      />}

      {/* Back-In-Stock Notification Modal */}
      <BackInStockModal
        productName={product.name}
        color={selectedColorLabel}
        size={selectedSize}
        isOpen={isBackInStockOpen}
        onClose={() => setIsBackInStockOpen(false)}
      />

      {/* Sticky Mobile Add-to-Cart Action Bar */}
      <StickyMobileCartBar
        productName={product.name}
        formattedPrice={formattedPrice}
        primaryImage={primaryImage}
        selectedColor={selectedColorLabel}
        selectedSize={selectedSize}
        isOutOfStock={isOutOfStock}
        isAdding={isAdding}
        onAddToCart={handleAddToCart}
        onOpenBackInStock={() => setIsBackInStockOpen(true)}
      />
    </div>
  );
}

'use client';

import { useCart } from './cart-provider';
import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect, useRef, useTransition } from 'react';
import { validateCouponAction } from '@/lib/actions/storefront.coupon.actions';
import type { CouponEntity } from '@/lib/repositories/interfaces/types';
import { ProductPlaceholder } from './product-placeholder';

const FREE_SHIPPING_THRESHOLD_KURUS = 50000; // 500.00 TL

export function CartDrawer() {
  const { isOpen, closeCart, cartSummary, updateQuantity, removeItem, isLoading } = useCart();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  // Coupon State
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponEntity | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isPendingCoupon, startCouponTransition] = useTransition();

  // ESC key listener, focus trapping, and body scroll lock
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus the drawer on open
    const previouslyFocusedElement = document.activeElement as HTMLElement | null;
    drawerRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeCart();
      }

      if (e.key === 'Tab' && drawerRef.current) {
        const focusableElements = drawerRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusableElements.length === 0) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            e.preventDefault();
            lastElement?.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement?.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previouslyFocusedElement?.focus();
    };
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  const items = cartSummary?.cart.items ?? [];
  const subtotalKurus = cartSummary?.subtotal ?? 0;
  const subtotalTL = (subtotalKurus / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  const discountedSubtotal = Math.max(0, subtotalKurus - discountAmount);
  const shippingKurus = discountedSubtotal >= FREE_SHIPPING_THRESHOLD_KURUS || discountedSubtotal === 0 ? 0 : 3990;
  const finalTotalKurus = discountedSubtotal + (items.length > 0 ? shippingKurus : 0);

  const freeShippingProgress = Math.min(
    100,
    Math.round((subtotalKurus / FREE_SHIPPING_THRESHOLD_KURUS) * 100),
  );
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_KURUS - subtotalKurus);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setCouponError(null);

    startCouponTransition(async () => {
      const res = await validateCouponAction({
        code: couponCode.trim(),
        subtotalAmount: subtotalKurus,
      });

      if (!res.valid) {
        setCouponError(res.error ?? 'Geçersiz kupon kodu');
        setAppliedCoupon(null);
        setDiscountAmount(0);
      } else {
        setAppliedCoupon(res.coupon ?? null);
        setDiscountAmount(res.discountAmount);
        setCouponError(null);
      }
    });
  };

  const changeItem = async (action: () => ReturnType<typeof removeItem>) => {
    setErrorMessage(null);
    const result = await action();
    if (!result.success) setErrorMessage(result.error ?? 'Sepet güncellenemedi.');
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setCouponCode('');
    setCouponError(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Alışveriş Sepeti"
    >
      {/* Backdrop */}
      <div
        onClick={closeCart}
        className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10">
        <div
          ref={drawerRef}
          tabIndex={-1}
          className="w-screen max-w-md bg-white border-l border-stone-brand shadow-2xl flex flex-col h-full animate-in slide-in-from-right duration-300 outline-none"
        >
          {/* Header */}
          <div className="p-5 sm:p-6 border-b border-stone-brand flex items-center justify-between bg-cream sticky top-0 z-10">
            <div className="flex items-center gap-3">
              <span className="text-xl">🛍️</span>
              <div>
                <h3 className="font-serif text-lg font-bold text-neutral-950">Alışveriş Sepetim</h3>
                <p className="text-[11px] text-neutral-500 font-medium">{items.length} ürün eklendi</p>
              </div>
            </div>
            <button
              onClick={closeCart}
              className="w-9 h-9 rounded-full bg-white border border-stone-brand text-neutral-600 hover:text-neutral-950 flex items-center justify-center transition-colors text-sm shadow-2xs touch-manipulation"
              aria-label="Sepeti Kapat"
            >
              ✕
            </button>
          </div>

          {/* Free Shipping Progress Bar */}
          <div className="px-5 sm:px-6 py-3 bg-cream border-b border-stone-brand space-y-1.5 shrink-0">
            <div className="flex justify-between text-[11px] font-medium text-neutral-600">
              {remainingForFreeShipping > 0 ? (
                <span>
                  Ücretsiz kargo için{' '}
                  <strong className="text-neutral-950">
                    {(remainingForFreeShipping / 100).toLocaleString('tr-TR', {
                      style: 'currency',
                      currency: 'TRY',
                    })}
                  </strong>{' '}
                  daha ekleyin
                </span>
              ) : (
                <span className="text-emerald-700 font-bold">
                  ✨ Tebrikler! Ücretsiz kargo kazandınız.
                </span>
              )}
              <span className="font-mono font-bold text-neutral-800">%{freeShippingProgress}</span>
            </div>
            <div className="w-full h-1.5 bg-stone-brand rounded-full overflow-hidden">
              <div
                className="h-full bg-neutral-900 transition-all duration-500 rounded-full"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="m-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex justify-between items-center shrink-0">
              <span role="alert">{errorMessage}</span>
              <button
                type="button"
                aria-label="Sepet hatasını kapat"
                onClick={() => setErrorMessage(null)}
                className="text-red-700 font-bold ml-2"
              >
                ✕
              </button>
            </div>
          )}

          {/* Items List with Touch Momentum & Containment */}
          <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4 divide-y divide-[#F0EBE1]">

            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-3 py-16">
                <span className="text-5xl opacity-40">🛍️</span>
                <p className="text-sm font-semibold text-neutral-700">Sepetinizde ürün bulunmuyor</p>
                <p className="text-xs text-neutral-400 max-w-xs">
                  Yeni sezon parçalarını keşfetmek için alışverişe başlayın.
                </p>
                <button
                  onClick={closeCart}
                  className="mt-4 px-6 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-sm"
                >
                  Koleksiyonu İncele
                </button>
              </div>
            ) : (
              items.map((item) => {
                const variant = item.variant;
                const product = variant?.product;
                const unitPrice = product?.basePrice ?? 0;
                const totalItemPriceTL = ((unitPrice * item.quantity) / 100).toLocaleString(
                  'tr-TR',
                  {
                    style: 'currency',
                    currency: 'TRY',
                  },
                );

                const itemImg =
                  product?.images?.find((img) => img.variantId === variant?.id)?.url ||
                  product?.images?.[0]?.url;

                return (
                  <div key={item.id} className="not-first:pt-4 flex gap-4">
                    {/* Item Image */}
                    <div className="w-20 h-24 bg-sand border border-stone-brand rounded-xl overflow-hidden shrink-0 flex items-center justify-center">
                      {itemImg ? (
                        <Image
                          src={itemImg}
                          alt={product?.name || 'Ürün'}
                          width={80}
                          height={96}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ProductPlaceholder iconClassName="w-6 h-6 opacity-40" />
                      )}
                    </div>

                    {/* Details */}
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <h4 className="text-xs font-bold text-neutral-900 line-clamp-1">
                            {product?.name}
                          </h4>
                          <button
                            disabled={isLoading}
                            onClick={() => void changeItem(() => removeItem(item.id))}
                            className="text-neutral-400 hover:text-red-600 text-xs transition-colors p-2 -mr-1 -mt-1 flex items-center justify-center min-w-8 min-h-8"
                            title="Ürünü Sil"
                            aria-label="Ürünü Sepetten Çıkar"
                          >
                            ✕
                          </button>
                        </div>

                        <p className="text-[11px] text-neutral-500 mt-0.5">
                          {variant?.color?.split('|')[0]} / {variant?.size}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        {/* Quantity Counter with Enhanced Mobile Touch Hitboxes */}
                        <div className="flex items-center border border-stone-brand rounded-lg bg-white overflow-hidden shadow-2xs">
                          <button
                            type="button"
                            disabled={isLoading}
                            onClick={() => void changeItem(() => updateQuantity(item.id, item.quantity - 1))}
                            className="w-8 h-8 sm:w-7 sm:h-7 flex items-center justify-center text-neutral-600 hover:text-neutral-950 hover:bg-cream font-bold text-sm sm:text-xs transition-colors"
                            aria-label="Miktarı Azalt"
                          >
                            -
                          </button>
                          <span className="w-8 sm:w-7 text-center text-xs font-mono font-bold text-neutral-900">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={isLoading}
                            onClick={() => void changeItem(() => updateQuantity(item.id, item.quantity + 1))}
                            className="w-8 h-8 sm:w-7 sm:h-7 flex items-center justify-center text-neutral-600 hover:text-neutral-950 hover:bg-cream font-bold text-sm sm:text-xs transition-colors"
                            aria-label="Miktarı Artır"
                          >
                            +
                          </button>
                        </div>

                        {/* Price */}
                        <span className="font-mono font-bold text-xs text-neutral-950">
                          {totalItemPriceTL}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer / Summary with Coupon Input & Safe-Area Padding */}
          {items.length > 0 && (
            <div className="p-4 sm:p-6 bg-cream border-t border-stone-brand space-y-3 sm:space-y-4 shrink-0 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-lg">
              {/* Coupon Form */}
              <div className="space-y-2">
                {!appliedCoupon ? (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      aria-label="Sepet kupon kodu"
                      aria-invalid={Boolean(couponError)}
                      aria-describedby={couponError ? 'cart-drawer-coupon-error' : undefined}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="İndirim Kodu / Kupon"
                      className="flex-1 px-3 py-2 bg-white border border-stone-brand rounded-xl text-base sm:text-xs uppercase font-mono text-neutral-900 placeholder-neutral-400 outline-none focus:ring-1 focus:ring-neutral-900"
                    />
                    <button
                      type="submit"
                      disabled={isPendingCoupon || !couponCode.trim()}
                      className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold uppercase rounded-xl transition-colors disabled:opacity-50 active:scale-95"
                    >
                      {isPendingCoupon ? '...' : 'Uygula'}
                    </button>
                  </form>
                ) : (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-emerald-700 font-bold">✓ {appliedCoupon.code}</span>
                      <span className="text-emerald-600 text-[11px]">
                        (-{(discountAmount / 100).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })})
                      </span>
                    </div>
                    <button
                      onClick={handleRemoveCoupon}
                      className="text-red-500 hover:text-red-700 font-bold text-xs ml-2"
                    >
                      Kaldır
                    </button>
                  </div>
                )}
                {couponError && (
                  <p id="cart-drawer-coupon-error" role="alert" className="text-[11px] text-red-600 font-medium">{couponError}</p>
                )}
              </div>

              <div className="space-y-1.5 border-t border-stone-brand pt-3">
                <div className="flex justify-between text-xs text-neutral-500">
                  <span>Ara Toplam</span>
                  <span className="font-mono text-neutral-800">{subtotalTL}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-xs text-emerald-700 font-semibold">
                    <span>Kupon İndirimi</span>
                    <span className="font-mono">
                      -{(discountAmount / 100).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-xs text-neutral-500">
                  <span>Kargo</span>
                  <span className="font-mono text-neutral-800">
                    {shippingKurus === 0 ? (
                      <span className="text-emerald-700 font-semibold">ÜCRETSİZ</span>
                    ) : (
                      '39,90 TL'
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-neutral-950 pt-2 border-t border-stone-brand">
                  <span>Genel Toplam</span>
                  <span className="font-mono">
                    {(finalTotalKurus / 100).toLocaleString('tr-TR', {
                      style: 'currency',
                      currency: 'TRY',
                    })}
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="block w-full py-3.5 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs uppercase tracking-wider text-center rounded-xl transition-all shadow-md active:scale-98"
                >
                  Siparişi Tamamla →
                </Link>
                <Link
                  href="/cart"
                  onClick={closeCart}
                  className="block w-full py-2.5 bg-white hover:bg-sand border border-stone-brand text-neutral-800 font-semibold text-xs text-center rounded-xl transition-colors active:scale-98"
                >
                  Sepet Detayını Görüntüle
                </Link>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

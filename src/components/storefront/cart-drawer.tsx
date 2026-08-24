'use client';

import { useCart } from './cart-provider';
import Link from 'next/link';
import { useState } from 'react';

const FREE_SHIPPING_THRESHOLD_KURUS = 50000; // 500.00 TL

export function CartDrawer() {
  const { isOpen, closeCart, cartSummary, updateQuantity, removeItem } = useCart();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const items = cartSummary?.cart.items ?? [];
  const subtotalKurus = cartSummary?.subtotal ?? 0;
  const subtotalTL = (subtotalKurus / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_KURUS - subtotalKurus);
  const freeShippingProgress = Math.min(
    100,
    Math.round((subtotalKurus / FREE_SHIPPING_THRESHOLD_KURUS) * 100),
  );

  const handleQtyChange = async (itemId: string, newQty: number) => {
    setErrorMessage(null);
    const res = await updateQuantity(itemId, newQty);
    if (!res.success && res.error) {
      setErrorMessage(res.error);
    }
  };

  const handleRemove = async (itemId: string) => {
    setErrorMessage(null);
    const res = await removeItem(itemId);
    if (!res.success && res.error) {
      setErrorMessage(res.error);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={closeCart}
        className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-zinc-900 border-l border-zinc-800 text-zinc-100 flex flex-col shadow-2xl animate-in slide-in-from-right duration-300">
          {/* Header */}
          <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xl">🛍️</span>
              <h2 className="text-lg font-bold text-zinc-100">Alışveriş Sepetim</h2>
              <span className="text-xs px-2 py-0.5 rounded-full bg-orange-600/20 text-orange-400 font-mono border border-orange-500/30">
                {cartSummary?.itemCount ?? 0}
              </span>
            </div>
            <button
              onClick={closeCart}
              className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 rounded-lg transition-colors"
            >
              ✕
            </button>
          </div>

          {/* Free Shipping Progress */}
          <div className="px-6 py-3 bg-zinc-950/60 border-b border-zinc-800/80">
            <div className="flex justify-between text-xs mb-1.5">
              {remainingForFreeShipping > 0 ? (
                <span>
                  Ücretsiz kargo için{' '}
                  <strong className="text-orange-400 font-mono">
                    {(remainingForFreeShipping / 100).toLocaleString('tr-TR', {
                      style: 'currency',
                      currency: 'TRY',
                    })}
                  </strong>{' '}
                  kaldı!
                </span>
              ) : (
                <span className="text-emerald-400 font-semibold flex items-center gap-1">
                  <span>🎉</span> Tebrikler! Ücretsiz Kargo Kazandınız.
                </span>
              )}
              <span className="font-mono text-zinc-500">{freeShippingProgress}%</span>
            </div>
            <div className="w-full h-1.5 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-500 rounded-full"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>

          {errorMessage && (
            <div className="mx-6 mt-4 p-3 bg-red-950/50 border border-red-800 rounded-lg text-xs text-red-300">
              {errorMessage}
            </div>
          )}

          {/* Items List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {items.length === 0 ? (
              <div className="text-center py-16 space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-zinc-800 flex items-center justify-center text-2xl">
                  🛒
                </div>
                <div>
                  <p className="text-base font-semibold text-zinc-200">Sepetiniz Boş</p>
                  <p className="text-xs text-zinc-500 mt-1">
                    En yeni kıyafet koleksiyonlarımızı keşfetmeye hemen başlayın.
                  </p>
                </div>
                <Link
                  href="/products"
                  onClick={closeCart}
                  className="inline-block px-5 py-2.5 bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm"
                >
                  Alışverişe Başla
                </Link>
              </div>
            ) : (
              items.map((item) => {
                const product = item.variant?.product;
                const price = ((product?.basePrice ?? 0) / 100).toLocaleString('tr-TR', {
                  style: 'currency',
                  currency: 'TRY',
                });

                return (
                  <div
                    key={item.id}
                    className="flex gap-4 p-3.5 bg-zinc-950/60 border border-zinc-800 rounded-xl"
                  >
                    {/* Placeholder Thumbnail */}
                    <div className="w-20 h-24 bg-zinc-800 rounded-lg flex-shrink-0 flex items-center justify-center text-zinc-600 font-bold text-xs border border-zinc-700/50">
                      👕
                    </div>

                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <h4 className="text-sm font-semibold text-zinc-100 line-clamp-1">
                            {product?.name ?? 'Ürün'}
                          </h4>
                          <button
                            onClick={() => handleRemove(item.id)}
                            className="text-xs text-zinc-500 hover:text-red-400 transition-colors"
                          >
                            Sil
                          </button>
                        </div>

                        <div className="text-xs text-zinc-400 mt-1">
                          Renk: <span className="text-zinc-200">{item.variant?.color}</span> | Beden:{' '}
                          <span className="text-zinc-200 font-semibold">{item.variant?.size}</span>
                        </div>
                      </div>

                      <div className="flex justify-between items-center mt-2 pt-2 border-t border-zinc-800/60">
                        <div className="flex items-center border border-zinc-700 rounded-lg bg-zinc-900">
                          <button
                            onClick={() => handleQtyChange(item.id, item.quantity - 1)}
                            className="px-2.5 py-1 text-xs text-zinc-400 hover:text-white transition-colors"
                          >
                            -
                          </button>
                          <span className="px-2 py-1 text-xs font-mono font-semibold text-zinc-100">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => handleQtyChange(item.id, item.quantity + 1)}
                            className="px-2.5 py-1 text-xs text-zinc-400 hover:text-white transition-colors"
                          >
                            +
                          </button>
                        </div>

                        <div className="font-mono text-sm font-bold text-orange-400">{price}</div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer & Checkout */}
          {items.length > 0 && (
            <div className="p-6 border-t border-zinc-800 bg-zinc-950/80 space-y-4">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-zinc-400">
                  <span>Ara Toplam</span>
                  <span className="font-mono font-medium text-zinc-200">{subtotalTL}</span>
                </div>
                <div className="flex justify-between text-xs text-zinc-400">
                  <span>Kargo</span>
                  <span className="font-mono text-zinc-200">
                    {subtotalKurus >= FREE_SHIPPING_THRESHOLD_KURUS ? (
                      <span className="text-emerald-400 font-semibold">ÜCRETSİZ</span>
                    ) : (
                      '39.90 TL'
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-zinc-100 pt-2 border-t border-zinc-800">
                  <span>Toplam</span>
                  <span className="font-mono text-orange-400">{subtotalTL}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/cart"
                  onClick={closeCart}
                  className="py-2.5 text-center bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-lg transition-colors border border-zinc-700"
                >
                  Sepete Git
                </Link>
                <Link
                  href="/cart"
                  onClick={closeCart}
                  className="py-2.5 text-center bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold rounded-lg transition-colors shadow-md shadow-orange-950/50"
                >
                  Siparişi Tamamla
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

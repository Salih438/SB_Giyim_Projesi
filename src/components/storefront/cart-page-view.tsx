'use client';

import { useCart } from './cart-provider';
import Link from 'next/link';
import { useState } from 'react';

const FREE_SHIPPING_THRESHOLD_KURUS = 50000; // 500 TL

export function CartPageView({ userEmail }: { userEmail?: string }) {
  const { cartSummary, updateQuantity, removeItem } = useCart();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const items = cartSummary?.cart.items ?? [];
  const subtotalKurus = cartSummary?.subtotal ?? 0;
  const subtotalTL = (subtotalKurus / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  const shippingCostKurus = subtotalKurus >= FREE_SHIPPING_THRESHOLD_KURUS ? 0 : 3990;
  const shippingCostTL = (shippingCostKurus / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  const totalKurus = subtotalKurus + shippingCostKurus;
  const totalTL = (totalKurus / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_KURUS - subtotalKurus);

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

  if (items.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center space-y-6">
        <div className="w-24 h-24 mx-auto rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-4xl shadow-xl">
          🛒
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-black text-zinc-100">Alışveriş Sepetiniz Boş</h1>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            Sepetinizde henüz ürün bulunmuyor. Yeni sezon kıyafet ve giyim koleksiyonlarımızı keşfetmeye hemen başlayın.
          </p>
        </div>
        <Link
          href="/products"
          className="inline-block px-8 py-3.5 bg-orange-600 hover:bg-orange-500 text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-orange-950/50"
        >
          Koleksiyonları İncele →
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-black text-zinc-100 tracking-tight">Alışveriş Sepeti</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Sepetinizde <span className="font-mono font-semibold text-zinc-200">{cartSummary?.itemCount}</span> adet ürün bulunuyor.
        </p>
      </div>

      {errorMessage && (
        <div className="p-4 bg-red-950/50 border border-red-800 rounded-xl text-xs text-red-300">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Cart Items List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Free Shipping Alert */}
          <div className="p-4 bg-zinc-900/90 border border-zinc-800 rounded-2xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span>🚚</span>
              <span>
                {remainingForFreeShipping > 0 ? (
                  <>
                    Ücretsiz kargo fırsatına son{' '}
                    <strong className="text-orange-400 font-mono">
                      {(remainingForFreeShipping / 100).toLocaleString('tr-TR', {
                        style: 'currency',
                        currency: 'TRY',
                      })}
                    </strong>
                  </>
                ) : (
                  <strong className="text-emerald-400">Ücretsiz kargo kazandınız!</strong>
                )}
              </span>
            </div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl divide-y divide-zinc-800/80 overflow-hidden shadow-sm">
            {items.map((item) => {
              const product = item.variant?.product;
              const formattedItemPrice = (
                ((product?.basePrice ?? 0) * item.quantity) /
                100
              ).toLocaleString('tr-TR', {
                style: 'currency',
                currency: 'TRY',
              });

              return (
                <div key={item.id} className="p-6 flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between">
                  <div className="flex gap-4 items-center">
                    <div className="w-20 h-24 bg-zinc-950 rounded-xl flex items-center justify-center text-2xl border border-zinc-800 flex-shrink-0">
                      👕
                    </div>
                    <div>
                      <Link
                        href={`/products/${product?.id}`}
                        className="text-base font-bold text-zinc-100 hover:text-orange-400 transition-colors"
                      >
                        {product?.name ?? 'Ürün'}
                      </Link>
                      <div className="text-xs text-zinc-400 mt-1">
                        Renk: <span className="text-zinc-200 font-medium">{item.variant?.color}</span> | Beden:{' '}
                        <span className="text-zinc-200 font-mono font-bold">{item.variant?.size}</span>
                      </div>
                      <div className="text-xs text-zinc-500 font-mono mt-0.5">
                        Birim Fiyat: {((product?.basePrice ?? 0) / 100).toLocaleString('tr-TR', {
                          style: 'currency',
                          currency: 'TRY',
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto">
                    {/* Quantity Selector */}
                    <div className="flex items-center border border-zinc-700 rounded-xl bg-zinc-950 p-1">
                      <button
                        onClick={() => handleQtyChange(item.id, item.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-white rounded-lg"
                      >
                        -
                      </button>
                      <span className="w-10 text-center font-mono font-bold text-sm text-zinc-100">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => handleQtyChange(item.id, item.quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-white rounded-lg"
                      >
                        +
                      </button>
                    </div>

                    <div className="font-mono text-base font-bold text-orange-400 w-28 text-right">
                      {formattedItemPrice}
                    </div>

                    <button
                      onClick={() => handleRemove(item.id)}
                      className="p-2 text-zinc-500 hover:text-red-400 transition-colors"
                      title="Ürünü Sil"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-6 shadow-sm">
          <h2 className="text-base font-bold text-zinc-100 border-b border-zinc-800 pb-3">
            Sipariş Özeti
          </h2>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between text-zinc-400">
              <span>Ara Toplam</span>
              <span className="font-mono text-zinc-200">{subtotalTL}</span>
            </div>

            <div className="flex justify-between text-zinc-400">
              <span>Kargo Tutarı</span>
              <span className="font-mono text-zinc-200">
                {shippingCostKurus === 0 ? (
                  <span className="text-emerald-400 font-semibold">ÜCRETSİZ</span>
                ) : (
                  shippingCostTL
                )}
              </span>
            </div>

            <div className="border-t border-zinc-800 pt-3 flex justify-between text-base font-black text-zinc-100">
              <span>Genel Toplam</span>
              <span className="font-mono text-orange-400">{totalTL}</span>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            {userEmail ? (
              <Link
                href="/checkout"
                className="w-full py-3.5 bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs rounded-xl transition-colors shadow-lg shadow-orange-950/50 block text-center uppercase tracking-wider"
              >
                Ödemeye Geç →
              </Link>
            ) : (
              <Link
                href="/login?redirect=/cart"
                className="w-full py-3.5 bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs rounded-xl transition-colors shadow-lg shadow-orange-950/50 block text-center uppercase tracking-wider"
              >
                Giriş Yaparak Tamamla →
              </Link>
            )}

            <Link
              href="/products"
              className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium text-xs rounded-xl transition-colors block text-center"
            >
              ← Alışverişe Devam Et
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

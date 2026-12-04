'use client';

import { useCart } from './cart-provider';
import Link from 'next/link';
import { useState } from 'react';
import { ProductPlaceholder } from './product-placeholder';

const FREE_SHIPPING_THRESHOLD_KURUS = 50000; // 500 TL

export function CartPageView() {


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
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center space-y-6">
        <div className="w-20 h-20 mx-auto rounded-full bg-sand border border-stone-brand flex items-center justify-center text-3xl shadow-xs">
          🛍️
        </div>
        <div className="space-y-2">
          <h1 className="font-serif text-3xl font-bold text-neutral-950">Alışveriş Sepetiniz Boş</h1>
          <p className="text-xs text-neutral-500 max-w-sm mx-auto">
            Sepetinizde henüz ürün bulunmuyor. Yeni sezon koleksiyonlarımızı keşfetmeye hemen başlayın.
          </p>
        </div>
        <Link
          href="/products"
          className="inline-block px-8 py-3.5 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-md"
        >
          Koleksiyonu İncele →
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 text-neutral-900">
      {/* Header */}
      <div className="border-b border-stone-brand pb-6 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-neutral-950">Alışveriş Sepeti</h1>
          <p className="text-xs text-neutral-500 mt-1">
            Sepetinizde <span className="font-bold text-neutral-900">{cartSummary?.itemCount ?? 0}</span> adet ürün var.
          </p>
        </div>

        {remainingForFreeShipping > 0 ? (
          <div className="text-xs text-neutral-600 bg-cream border border-stone-brand px-4 py-2 rounded-xl">
            Ücretsiz kargo için{' '}
            <strong className="text-neutral-950">
              {(remainingForFreeShipping / 100).toLocaleString('tr-TR', {
                style: 'currency',
                currency: 'TRY',
              })}
            </strong>{' '}
            daha ekleyin.
          </div>
        ) : (
          <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-xl font-bold">
            ✓ Ücretsiz Kargo Kazandınız!
          </div>
        )}
      </div>

      {/* Error Message */}
      {errorMessage && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700 flex justify-between items-center">
          <span>{errorMessage}</span>
          <button type="button" aria-label="Hata mesajını kapat" onClick={() => setErrorMessage(null)} className="font-bold text-red-700">✕</button>
        </div>
      )}

      {/* Cart Grid: Items + Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
        {/* Items List */}
        <div className="lg:col-span-2 space-y-4 divide-y divide-stone-brand">
          {items.map((item) => {
            const variant = item.variant;
            const product = variant?.product;
            const itemImg =
              product?.images?.find((img) => img.variantId === variant?.id)?.url ||
              product?.images?.[0]?.url;

            const unitPrice = product?.basePrice ?? 0;
            const unitPriceTL = (unitPrice / 100).toLocaleString('tr-TR', {
              style: 'currency',
              currency: 'TRY',
            });
            const totalItemPriceTL = ((unitPrice * item.quantity) / 100).toLocaleString(
              'tr-TR',
              {
                style: 'currency',
                currency: 'TRY',
              },
            );


            return (
              <div key={item.id} className="not-first:pt-6 flex gap-6">
                {/* Product Image */}
                <div className="w-24 h-32 bg-sand border border-stone-brand rounded-2xl overflow-hidden shrink-0 flex items-center justify-center">
                  {itemImg ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={itemImg}
                      alt={product?.name || 'Ürün'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ProductPlaceholder iconClassName="w-8 h-8 opacity-40" />
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        {product?.category && (
                          <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 block mb-0.5">
                            {product.category.name}
                          </span>
                        )}
                        <Link
                          href={`/products/${product?.id}`}
                          className="font-bold text-sm text-neutral-900 hover:text-neutral-600 transition-colors"
                        >
                          {product?.name}
                        </Link>
                      </div>

                      <button
                        onClick={() => handleRemove(item.id)}
                        className="text-neutral-400 hover:text-red-600 text-xs transition-colors p-1"
                        title="Ürünü Sepetten Kaldır"
                      >
                        ✕ Sil
                      </button>
                    </div>

                    <p className="text-xs text-neutral-500 mt-1">
                      Renk: <strong className="text-neutral-900">{variant?.color?.split('|')[0]}</strong> • Beden: <strong className="text-neutral-900">{variant?.size}</strong>
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-4">
                    {/* Quantity Selector */}
                    <div className="flex items-center border border-stone-brand rounded-xl bg-cream">
                      <button
                        type="button"
                        onClick={() => handleQtyChange(item.id, item.quantity - 1)}
                        aria-label="Miktarı azalt"
                        className="w-8 h-8 flex items-center justify-center text-xs font-bold text-neutral-600 hover:text-neutral-950"
                      >
                        -
                      </button>
                      <span className="w-8 text-center font-mono font-bold text-xs text-neutral-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQtyChange(item.id, item.quantity + 1)}
                        aria-label="Miktarı artır"
                        className="w-8 h-8 flex items-center justify-center text-xs font-bold text-neutral-600 hover:text-neutral-950"
                      >
                        +
                      </button>
                    </div>

                    <div className="text-right">
                      <div className="font-bold text-sm text-neutral-950">{totalItemPriceTL}</div>
                      {item.quantity > 1 && (
                        <div className="text-[10px] text-neutral-400 font-mono">
                          ({unitPriceTL} / adet)
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Order Summary Sidebar */}
        <div className="bg-cream border border-stone-brand rounded-3xl p-8 space-y-6 shadow-xs">
          <h2 className="text-sm font-bold uppercase tracking-widest text-neutral-950 border-b border-stone-brand pb-4">
            Sipariş Özeti
          </h2>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between text-neutral-600">
              <span>Ara Toplam</span>
              <span className="font-mono text-neutral-900">{subtotalTL}</span>
            </div>
            <div className="flex justify-between text-neutral-600">
              <span>Tahmini Kargo</span>
              <span className="font-mono text-neutral-900">
                {shippingCostKurus === 0 ? (
                  <span className="text-emerald-700 font-bold">ÜCRETSİZ</span>
                ) : (
                  shippingCostTL
                )}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-neutral-950 pt-4 border-t border-stone-brand">
              <span>Toplam</span>
              <span className="font-mono">{totalTL}</span>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <Link
              href="/checkout"
              className="block w-full py-4 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs uppercase tracking-widest text-center rounded-xl transition-all shadow-md"
            >
              Ödemeye Geç →
            </Link>

            <Link
              href="/products"
              className="block w-full py-3 bg-white hover:bg-sand border border-stone-brand text-neutral-800 font-semibold text-xs uppercase tracking-wider text-center rounded-xl transition-colors"
            >
              Alışverişe Devam Et
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

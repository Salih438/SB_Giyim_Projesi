'use client';

import { useState, useTransition } from 'react';
import type { CartSummary } from '@/lib/services/cart.service';
import { createCheckoutSessionAction } from '@/lib/actions/storefront.checkout.actions';

interface CheckoutFormProps {
  cartSummary: CartSummary;
  userEmail: string;
}

export function CheckoutForm({ cartSummary, userEmail }: CheckoutFormProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [deliveryMethod, setDeliveryMethod] = useState<'standard' | 'express'>('standard');
  const [formData, setFormData] = useState({
    fullName: '',
    addressLine: '',
    city: '',
    district: '',
    postalCode: '',
    phone: '',
  });

  const items = cartSummary.cart.items ?? [];
  const subtotalKurus = cartSummary.subtotal;

  const isFreeShipping = subtotalKurus >= 50000;
  const shippingKurus = deliveryMethod === 'express' ? 5990 : isFreeShipping ? 0 : 3990;
  const totalKurus = subtotalKurus + shippingKurus;

  const formattedSubtotal = (subtotalKurus / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  const formattedShipping = (shippingKurus / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  const formattedTotal = (totalKurus / 100).toLocaleString('tr-TR', {
    style: 'currency',
    currency: 'TRY',
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await createCheckoutSessionAction({
        shippingAddress: formData,
        deliveryMethod,
      });

      if (!res.success) {
        setError(res.error ?? 'Ödeme başlatılamadı');
        return;
      }

      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Column: Delivery & Shipping Address Forms */}
      <div className="lg:col-span-7 space-y-6">
        {error && (
          <div className="p-4 bg-red-950/50 border border-red-800 rounded-2xl text-xs text-red-300">
            {error}
          </div>
        )}

        {/* Contact Info Card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
            <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2">
              <span>👤</span>
              <span>1. İletişim Bilgileri</span>
            </h2>
            <span className="text-xs text-zinc-500 font-mono">{userEmail}</span>
          </div>
          <div className="text-xs text-zinc-400">
            Sipariş onayınız ve kargo takip bilgileriniz <strong className="text-zinc-200">{userEmail}</strong> adresine gönderilecektir.
          </div>
        </div>

        {/* Shipping Address Card */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 space-y-4">
          <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2 border-b border-zinc-800/80 pb-3">
            <span>📍</span>
            <span>2. Teslimat Adresi</span>
          </h2>

          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Ad Soyad *
              </label>
              <input
                type="text"
                name="fullName"
                required
                value={formData.fullName}
                onChange={handleInputChange}
                placeholder="Ahmet Yılmaz"
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Şehir *
                </label>
                <input
                  type="text"
                  name="city"
                  required
                  value={formData.city}
                  onChange={handleInputChange}
                  placeholder="İstanbul"
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  İlçe *
                </label>
                <input
                  type="text"
                  name="district"
                  required
                  value={formData.district}
                  onChange={handleInputChange}
                  placeholder="Kadıköy"
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Açık Adres (Cadde, Sokak, No, Daire) *
              </label>
              <input
                type="text"
                name="addressLine"
                required
                value={formData.addressLine}
                onChange={handleInputChange}
                placeholder="Moda Cad. No: 12 Daire: 4"
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Posta Kodu *
                </label>
                <input
                  type="text"
                  name="postalCode"
                  required
                  value={formData.postalCode}
                  onChange={handleInputChange}
                  placeholder="34710"
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-orange-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  Telefon Numarası *
                </label>
                <input
                  type="tel"
                  name="phone"
                  required
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="0555 123 45 67"
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-orange-500 font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Delivery Method Selection */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 space-y-4">
          <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2 border-b border-zinc-800/80 pb-3">
            <span>🚚</span>
            <span>3. Kargo & Teslimat Seçeneği</span>
          </h2>

          <div className="space-y-3">
            <label
              className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-all ${
                deliveryMethod === 'standard'
                  ? 'bg-orange-600/10 border-orange-500/50 text-white'
                  : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="radio"
                  name="delivery"
                  value="standard"
                  checked={deliveryMethod === 'standard'}
                  onChange={() => setDeliveryMethod('standard')}
                  className="text-orange-600 focus:ring-orange-500"
                />
                <div>
                  <div className="font-semibold text-xs text-zinc-200">Standart Teslimat (2-3 İş Günü)</div>
                  <div className="text-[11px] text-zinc-500">Yurtiçi Kargo güvencesiyle</div>
                </div>
              </div>
              <div className="font-mono text-xs font-bold text-zinc-200">
                {isFreeShipping ? <span className="text-emerald-400">ÜCRETSİZ</span> : '39.90 TL'}
              </div>
            </label>

            <label
              className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition-all ${
                deliveryMethod === 'express'
                  ? 'bg-orange-600/10 border-orange-500/50 text-white'
                  : 'bg-zinc-950/60 border-zinc-800 text-zinc-400 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center gap-3">
                <input
                  type="radio"
                  name="delivery"
                  value="express"
                  checked={deliveryMethod === 'express'}
                  onChange={() => setDeliveryMethod('express')}
                  className="text-orange-600 focus:ring-orange-500"
                />
                <div>
                  <div className="font-semibold text-xs text-zinc-200">Hızlı / Express Kargo (24 Saat)</div>
                  <div className="text-[11px] text-zinc-500">Öncelikli hazırlık ve aynı gün kargo</div>
                </div>
              </div>
              <div className="font-mono text-xs font-bold text-zinc-200">59.90 TL</div>
            </label>
          </div>
        </div>
      </div>

      {/* Right Column: Order Summary & Pay CTA */}
      <div className="lg:col-span-5 bg-zinc-900 border border-zinc-800 rounded-3xl p-6 space-y-6 shadow-xl sticky top-24">
        <h2 className="text-base font-bold text-zinc-100 border-b border-zinc-800 pb-3 flex items-center justify-between">
          <span>Sipariş Özeti</span>
          <span className="text-xs text-zinc-500 font-mono font-normal">
            {items.length} Çeşit Ürün
          </span>
        </h2>

        {/* Item Breakdown */}
        <div className="max-h-60 overflow-y-auto space-y-3 pr-1">
          {items.map((item) => {
            const product = item.variant?.product;
            const itemPrice = (
              ((product?.basePrice ?? 0) * item.quantity) /
              100
            ).toLocaleString('tr-TR', {
              style: 'currency',
              currency: 'TRY',
            });

            return (
              <div key={item.id} className="flex justify-between items-center text-xs py-2 bg-zinc-950/40 px-3 rounded-xl border border-zinc-800/40">
                <div className="flex items-center gap-2.5 truncate max-w-[200px]">
                  <span className="text-base">👕</span>
                  <div className="truncate">
                    <div className="font-semibold text-zinc-200 truncate">{product?.name ?? 'Ürün'}</div>
                    <div className="text-[11px] text-zinc-500">
                      {item.variant?.color} / {item.variant?.size} × {item.quantity}
                    </div>
                  </div>
                </div>
                <div className="font-mono font-bold text-zinc-200">{itemPrice}</div>
              </div>
            );
          })}
        </div>

        {/* Price Breakdown */}
        <div className="space-y-2.5 text-xs border-t border-zinc-800 pt-4">
          <div className="flex justify-between text-zinc-400">
            <span>Ara Toplam</span>
            <span className="font-mono text-zinc-200">{formattedSubtotal}</span>
          </div>

          <div className="flex justify-between text-zinc-400">
            <span>Kargo Tutarı</span>
            <span className="font-mono text-zinc-200">
              {shippingKurus === 0 ? <span className="text-emerald-400 font-bold">ÜCRETSİZ</span> : formattedShipping}
            </span>
          </div>

          <div className="flex justify-between text-zinc-400">
            <span>KDV (%10 Dahil)</span>
            <span className="font-mono text-zinc-400">
              {((totalKurus * 0.1) / 100).toLocaleString('tr-TR', {
                style: 'currency',
                currency: 'TRY',
              })}
            </span>
          </div>

          <div className="border-t border-zinc-800 pt-3 flex justify-between text-lg font-black text-zinc-100">
            <span>Ödenecek Tutar</span>
            <span className="font-mono text-orange-400">{formattedTotal}</span>
          </div>
        </div>

        {/* Pay Button */}
        <div className="space-y-3 pt-2">
          <button
            type="submit"
            disabled={isPending}
            className="w-full py-4 bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs rounded-xl transition-all shadow-lg shadow-orange-950/50 uppercase tracking-wider flex items-center justify-center gap-2 hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100"
          >
            {isPending ? (
              'Ödeme Sayfasına Yönlendiriliyorsunuz...'
            ) : (
              <>
                <span>🔒</span>
                <span>Güvenli Ödemeye Geç ({formattedTotal})</span>
              </>
            )}
          </button>

          <p className="text-[11px] text-center text-zinc-500">
            256-Bit SSL şifreleme ve 3D Secure ile güvenli ödeme.
          </p>
        </div>
      </div>
    </form>
  );
}

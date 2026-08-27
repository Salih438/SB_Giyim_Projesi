'use client';

import { useState, useTransition } from 'react';
import type { CartSummary } from '@/lib/services/cart.service';
import { createCheckoutSessionAction } from '@/lib/actions/storefront.checkout.actions';
import { shippingAddressSchema } from '@/lib/validations/order.validation';

interface CheckoutFormProps {
  cartSummary: CartSummary;
  userEmail: string;
}

export function CheckoutForm({ cartSummary, userEmail }: CheckoutFormProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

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
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    // Client-side Zod validation
    const parsed = shippingAddressSchema.safeParse(formData);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const fieldName = issue.path[0] as string;
        if (fieldName && !errors[fieldName]) {
          errors[fieldName] = issue.message;
        }
      });
      setFieldErrors(errors);
      return;
    }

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
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-10">
      {/* Left: Shipping Details & Delivery Option */}
      <div className="lg:col-span-2 space-y-8">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700">
            {error}
          </div>
        )}

        {/* Contact Email Pill */}
        <div className="bg-[#FBF9F6] border border-[#EAE7E1] rounded-2xl p-6">
          <label className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-2">
            İletişim & Fatura E-Postası
          </label>
          <input
            type="email"
            value={userEmail}
            disabled
            className="w-full px-4 py-2.5 bg-white border border-[#EAE7E1] rounded-xl text-xs text-neutral-500 cursor-not-allowed"
          />
        </div>

        {/* Delivery Address Form */}
        <div className="bg-[#FBF9F6] border border-[#EAE7E1] rounded-3xl p-6 sm:p-8 space-y-6">
          <h2 className="text-base font-bold text-neutral-950 tracking-tight">
            1. Teslimat Adresi Bilgileri
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="fullName" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Ad Soyad
              </label>
              <input
                id="fullName"
                type="text"
                name="fullName"
                required
                value={formData.fullName}
                onChange={handleInputChange}
                placeholder="Adınız ve Soyadınız"
                className={`w-full px-4 py-2.5 bg-white border rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none transition-colors ${
                  fieldErrors['fullName']
                    ? 'border-red-400 focus:border-red-500 bg-red-50/20'
                    : 'border-[#EAE7E1] focus:border-neutral-900'
                }`}
              />
              {fieldErrors['fullName'] && (
                <span className="text-[11px] text-red-600 font-medium block mt-1">
                  {fieldErrors['fullName']}
                </span>
              )}
            </div>

            <div>
              <label htmlFor="phone" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Telefon Numarası
              </label>
              <input
                id="phone"
                type="tel"
                name="phone"
                required
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="05XX XXX XX XX"
                className={`w-full px-4 py-2.5 bg-white border rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none transition-colors ${
                  fieldErrors['phone']
                    ? 'border-red-400 focus:border-red-500 bg-red-50/20'
                    : 'border-[#EAE7E1] focus:border-neutral-900'
                }`}
              />
              {fieldErrors['phone'] && (
                <span className="text-[11px] text-red-600 font-medium block mt-1">
                  {fieldErrors['phone']}
                </span>
              )}
            </div>

            <div>
              <label htmlFor="city" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Şehir / İl
              </label>
              <input
                id="city"
                type="text"
                name="city"
                required
                value={formData.city}
                onChange={handleInputChange}
                placeholder="İstanbul, Ankara vb."
                className={`w-full px-4 py-2.5 bg-white border rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none transition-colors ${
                  fieldErrors['city']
                    ? 'border-red-400 focus:border-red-500 bg-red-50/20'
                    : 'border-[#EAE7E1] focus:border-neutral-900'
                }`}
              />
              {fieldErrors['city'] && (
                <span className="text-[11px] text-red-600 font-medium block mt-1">
                  {fieldErrors['city']}
                </span>
              )}
            </div>

            <div>
              <label htmlFor="district" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                İlçe
              </label>
              <input
                id="district"
                type="text"
                name="district"
                required
                value={formData.district}
                onChange={handleInputChange}
                placeholder="Kadıköy, Beşiktaş vb."
                className={`w-full px-4 py-2.5 bg-white border rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none transition-colors ${
                  fieldErrors['district']
                    ? 'border-red-400 focus:border-red-500 bg-red-50/20'
                    : 'border-[#EAE7E1] focus:border-neutral-900'
                }`}
              />
              {fieldErrors['district'] && (
                <span className="text-[11px] text-red-600 font-medium block mt-1">
                  {fieldErrors['district']}
                </span>
              )}
            </div>

            <div>
              <label htmlFor="postalCode" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Posta Kodu
              </label>
              <input
                id="postalCode"
                type="text"
                name="postalCode"
                required
                value={formData.postalCode}
                onChange={handleInputChange}
                placeholder="34000"
                className={`w-full px-4 py-2.5 bg-white border rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none transition-colors ${
                  fieldErrors['postalCode']
                    ? 'border-red-400 focus:border-red-500 bg-red-50/20'
                    : 'border-[#EAE7E1] focus:border-neutral-900'
                }`}
              />
              {fieldErrors['postalCode'] && (
                <span className="text-[11px] text-red-600 font-medium block mt-1">
                  {fieldErrors['postalCode']}
                </span>
              )}
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="addressLine" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Açık Adres (Cadde, Mahalle, Sokak, Bina No)
              </label>
              <input
                id="addressLine"
                type="text"
                name="addressLine"
                required
                value={formData.addressLine}
                onChange={handleInputChange}
                placeholder="Mahalle, cadde ve kapı numaranızı eksiksiz giriniz"
                className={`w-full px-4 py-2.5 bg-white border rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none transition-colors ${
                  fieldErrors['addressLine']
                    ? 'border-red-400 focus:border-red-500 bg-red-50/20'
                    : 'border-[#EAE7E1] focus:border-neutral-900'
                }`}
              />
              {fieldErrors['addressLine'] && (
                <span className="text-[11px] text-red-600 font-medium block mt-1">
                  {fieldErrors['addressLine']}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Delivery Method Selector */}
        <div className="bg-[#FBF9F6] border border-[#EAE7E1] rounded-3xl p-6 sm:p-8 space-y-4">
          <h2 className="text-base font-bold text-neutral-950 tracking-tight">
            2. Teslimat Yöntemi
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label
              className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start justify-between ${
                deliveryMethod === 'standard'
                  ? 'border-neutral-950 bg-white shadow-xs'
                  : 'border-[#EAE7E1] bg-white/60 hover:border-neutral-400'
              }`}
            >
              <div className="flex gap-3">
                <input
                  type="radio"
                  name="deliveryMethod"
                  value="standard"
                  checked={deliveryMethod === 'standard'}
                  onChange={() => setDeliveryMethod('standard')}
                  className="mt-0.5 accent-neutral-950"
                />
                <div>
                  <span className="text-xs font-bold text-neutral-900 block">Standart Kargo</span>
                  <span className="text-[11px] text-neutral-500 block mt-0.5">2-4 İş Günü</span>
                </div>
              </div>
              <span className="text-xs font-bold text-neutral-900">
                {isFreeShipping ? 'ÜCRETSİZ' : '39,90 TL'}
              </span>
            </label>

            <label
              className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start justify-between ${
                deliveryMethod === 'express'
                  ? 'border-neutral-950 bg-white shadow-xs'
                  : 'border-[#EAE7E1] bg-white/60 hover:border-neutral-400'
              }`}
            >
              <div className="flex gap-3">
                <input
                  type="radio"
                  name="deliveryMethod"
                  value="express"
                  checked={deliveryMethod === 'express'}
                  onChange={() => setDeliveryMethod('express')}
                  className="mt-0.5 accent-neutral-950"
                />
                <div>
                  <span className="text-xs font-bold text-neutral-900 block">Express / Hızlı Kargo</span>
                  <span className="text-[11px] text-neutral-500 block mt-0.5">24 Saatte Kargoda</span>
                </div>
              </div>
              <span className="text-xs font-bold text-neutral-900">59,90 TL</span>
            </label>
          </div>
        </div>
      </div>

      {/* Right: Order Summary */}
      <div className="space-y-6">
        <div className="bg-[#FBF9F6] border border-[#EAE7E1] rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-950 border-b border-[#EAE7E1] pb-4">
            Sipariş Özeti ({items.length} Ürün)
          </h2>

          <div className="max-h-60 overflow-y-auto divide-y divide-[#F0EBE1] pr-1 space-y-3">
            {items.map((item) => (
              <div key={item.id} className="pt-3 first:pt-0 flex items-center justify-between text-xs">
                <div>
                  <h4 className="font-bold text-neutral-900 line-clamp-1">{item.variant?.product?.name}</h4>
                  <span className="text-[11px] text-neutral-500">
                    {item.variant?.color} / {item.variant?.size} × {item.quantity}
                  </span>
                </div>
                <span className="font-mono font-bold text-neutral-950 shrink-0">
                  {(((item.variant?.product?.basePrice ?? 0) * item.quantity) / 100).toLocaleString('tr-TR', {
                    style: 'currency',
                    currency: 'TRY',
                  })}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-[#EAE7E1] pt-4 text-xs">
            <div className="flex justify-between text-neutral-600">
              <span>Ara Toplam</span>
              <span className="font-mono text-neutral-900">{formattedSubtotal}</span>
            </div>
            <div className="flex justify-between text-neutral-600">
              <span>Kargo</span>
              <span className="font-mono text-neutral-900">{formattedShipping}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-neutral-950 pt-3 border-t border-[#EAE7E1]">
              <span>Toplam Tutar</span>
              <span className="font-mono">{formattedTotal}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-4 bg-neutral-950 hover:bg-neutral-800 disabled:bg-neutral-300 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
          >
            {isPending ? 'Ödeme Sayfası Açılıyor...' : 'Güvenli Ödemeye İlerle →'}
          </button>
        </div>
      </div>
    </form>
  );
}

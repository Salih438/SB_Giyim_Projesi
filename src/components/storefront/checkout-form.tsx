'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import type { CartSummary } from '@/lib/services/cart.service';
import type { AddressEntity, CouponEntity } from '@/lib/repositories/interfaces/types';
import { createCheckoutSessionAction } from '@/lib/actions/storefront.checkout.actions';
import { validateCouponAction } from '@/lib/actions/storefront.coupon.actions';
import { shippingAddressSchema, type ShippingAddressInput } from '@/lib/validations/order.validation';
import Link from 'next/link';
import { TruckIcon, BoltIcon } from '@/components/ui/icons';

interface CheckoutFormProps {
  cartSummary: CartSummary;
  userEmail: string;
  savedAddresses?: AddressEntity[];
  documentsAvailable: boolean;
  retryDraft?: {
    address: ShippingAddressInput | null;
    deliveryMethod: 'standard' | 'express';
    couponCode: string;
    coupon: CouponEntity | null;
    discountAmount: number;
    couponError: string | null;
  } | null;
}

export function CheckoutForm({ cartSummary, userEmail, savedAddresses = [], documentsAvailable, retryDraft }: CheckoutFormProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const checkoutKey = useRef<string | null>(null);
  const errorMessage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (error) errorMessage.current?.focus();
  }, [error]);

  const [deliveryMethod, setDeliveryMethod] = useState<'standard' | 'express'>(retryDraft?.deliveryMethod ?? 'standard');
  const [acceptAgreements, setAcceptAgreements] = useState(false);

  // Coupon State
  const [couponCode, setCouponCode] = useState(retryDraft?.couponCode ?? '');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponEntity | null>(retryDraft?.coupon ?? null);
  const [discountAmount, setDiscountAmount] = useState(retryDraft?.discountAmount ?? 0);
  const [couponError, setCouponError] = useState(retryDraft?.couponError ?? null);
  const [isPendingCoupon, startCouponTransition] = useTransition();

  // Find default address if available
  const defaultAddress = savedAddresses.find((a) => a.isDefault) || savedAddresses[0];

  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    retryDraft?.address ? 'custom' : defaultAddress?.id ?? 'custom',
  );

  const [formData, setFormData] = useState(retryDraft?.address ?? {
    fullName: defaultAddress ? defaultAddress.fullName : '',
    addressLine: defaultAddress ? defaultAddress.fullAddress : '',
    city: defaultAddress ? defaultAddress.city : '',
    district: defaultAddress ? defaultAddress.district : '',
    postalCode: defaultAddress?.postalCode || '',
    phone: defaultAddress ? defaultAddress.phone : '',
  });

  // When selected saved address changes, update form data
  const handleSelectSavedAddress = (addressId: string) => {
    setSelectedAddressId(addressId);
    if (addressId === 'custom') {
      setFormData({
        fullName: '',
        addressLine: '',
        city: '',
        district: '',
        postalCode: '',
        phone: '',
      });
    } else {
      const addr = savedAddresses.find((a) => a.id === addressId);
      if (addr) {
        setFormData({
          fullName: addr.fullName,
          addressLine: addr.fullAddress,
          city: addr.city,
          district: addr.district,
          postalCode: addr.postalCode || '',
          phone: addr.phone,
        });
      }
    }
  };

  const items = cartSummary.cart.items ?? [];
  const subtotalKurus = cartSummary.subtotal;

  const discountedSubtotal = Math.max(0, subtotalKurus - discountAmount);
  const isFreeShipping = discountedSubtotal >= 50000;
  const shippingKurus = deliveryMethod === 'express' ? 5990 : isFreeShipping ? 0 : 3990;
  const totalKurus = discountedSubtotal + shippingKurus;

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

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setCouponCode('');
    setCouponError(null);
  };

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

    if (!documentsAvailable) {
      setError('Onay belgeleri şu anda açılamıyor. Lütfen daha sonra tekrar deneyin.');
      return;
    }

    if (!acceptAgreements) {
      setError('Lütfen devam etmek için Ön Bilgilendirme ve Mesafeli Satış Sözleşmesini onaylayınız.');
      return;
    }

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
      const first = Object.keys(errors)[0];
      if (first) document.getElementById(first)?.focus();
      return;
    }

    startTransition(async () => {
      checkoutKey.current ??= crypto.randomUUID();
      const res = await createCheckoutSessionAction({
        checkoutKey: checkoutKey.current,
        shippingAddress: parsed.data,
        deliveryMethod,
        couponCode: appliedCoupon?.code,
        acceptAgreements,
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
    <form onSubmit={handleSubmit} className="grid min-w-0 grid-cols-1 lg:grid-cols-3 gap-10">
      {/* Left: Shipping Details & Delivery Option */}
      <div className="lg:col-span-2 space-y-8">
        {error && (
          <div ref={errorMessage} tabIndex={-1} role="alert" className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700">
            {error}
          </div>
        )}

        <p className="rounded-xl border border-stone-brand p-4 text-sm">Demo siparişi. Kart bilgisi alınmaz ve ücret çekilmez.</p>
        {/* Contact Email Pill */}
        <div className="bg-cream border border-stone-brand rounded-2xl p-6">
          <label htmlFor="checkout-email" className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-2">
            İletişim & Fatura E-Postası
          </label>
          <input
            id="checkout-email"
            type="email"
            value={userEmail}
            disabled
            className="w-full px-4 py-2.5 bg-white border border-stone-brand rounded-xl text-xs text-neutral-500 cursor-not-allowed"
          />
        </div>

        {/* Saved Addresses Quick Selection */}
        {savedAddresses.length > 0 && (
          <div className="bg-cream border border-stone-brand rounded-3xl p-6 sm:p-8 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-base font-bold text-neutral-950 tracking-tight">
                Kayıtlı Adreslerinizden Seçin
              </h2>
              <Link
                href="/account/addresses"
                target="_blank"
                className="text-[11px] font-bold text-neutral-700 hover:text-neutral-950 underline"
              >
                Adresleri Düzenle ↗
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {savedAddresses.map((addr) => (
                <label
                  key={addr.id}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${
                    selectedAddressId === addr.id
                      ? 'border-neutral-950 bg-white ring-1 ring-neutral-950 shadow-xs'
                      : 'border-stone-brand bg-white/60 hover:border-neutral-400'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="savedAddressSelect"
                        value={addr.id}
                        checked={selectedAddressId === addr.id}
                        onChange={() => handleSelectSavedAddress(addr.id)}
                        className="accent-neutral-950"
                      />
                      <span className="font-bold text-xs text-neutral-900">{addr.title}</span>
                    </div>
                    {addr.isDefault && (
                      <span className="text-[9px] font-bold bg-neutral-900 text-white px-1.5 py-0.5 rounded">
                        Varsayılan
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-neutral-600 mt-2 space-y-0.5 pl-5">
                    <div className="font-semibold text-neutral-800">{addr.fullName}</div>
                    <div className="line-clamp-2">{addr.fullAddress}</div>
                    <div className="text-neutral-400">{addr.district} / {addr.city}</div>
                  </div>
                </label>
              ))}

              <label
                className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-center gap-3 ${
                  selectedAddressId === 'custom'
                    ? 'border-neutral-950 bg-white ring-1 ring-neutral-950'
                    : 'border-stone-brand bg-white/60 hover:border-neutral-400'
                }`}
              >
                <input
                  type="radio"
                  name="savedAddressSelect"
                  value="custom"
                  checked={selectedAddressId === 'custom'}
                  onChange={() => handleSelectSavedAddress('custom')}
                  className="accent-neutral-950"
                />
                <span className="text-xs font-bold text-neutral-900">+ Yeni Farklı Bir Adres Gir</span>
              </label>
            </div>
          </div>
        )}

        {/* Delivery Address Form */}
        <div className="bg-cream border border-stone-brand rounded-3xl p-6 sm:p-8 space-y-6">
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
                className={`w-full px-4 py-2.5 bg-white border rounded-xl text-base sm:text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none transition-colors ${
                  fieldErrors['fullName']
                    ? 'border-red-400 focus:ring-1 focus:ring-red-500 bg-red-50/20'
                    : 'border-stone-brand focus:ring-1 focus:ring-neutral-900'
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
                placeholder="05XXXXXXXXX"
                className={`w-full px-4 py-2.5 bg-white border rounded-xl text-base sm:text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none transition-colors ${
                  fieldErrors['phone']
                    ? 'border-red-400 focus:ring-1 focus:ring-red-500 bg-red-50/20'
                    : 'border-stone-brand focus:ring-1 focus:ring-neutral-900'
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
                placeholder="Örn: İstanbul"
                className={`w-full px-4 py-2.5 bg-white border rounded-xl text-base sm:text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none transition-colors ${
                  fieldErrors['city']
                    ? 'border-red-400 focus:ring-1 focus:ring-red-500 bg-red-50/20'
                    : 'border-stone-brand focus:ring-1 focus:ring-neutral-900'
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
                placeholder="Örn: Kadıköy"
                className={`w-full px-4 py-2.5 bg-white border rounded-xl text-base sm:text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none transition-colors ${
                  fieldErrors['district']
                    ? 'border-red-400 focus:ring-1 focus:ring-red-500 bg-red-50/20'
                    : 'border-stone-brand focus:ring-1 focus:ring-neutral-900'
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
                placeholder="34710"
                className={`w-full px-4 py-2.5 bg-white border rounded-xl text-base sm:text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none transition-colors ${
                  fieldErrors['postalCode']
                    ? 'border-red-400 focus:ring-1 focus:ring-red-500 bg-red-50/20'
                    : 'border-stone-brand focus:ring-1 focus:ring-neutral-900'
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
                Açık Adres (Cadde, Mahalle, Bina No, Daire)
              </label>
              <input
                id="addressLine"
                type="text"
                name="addressLine"
                required
                value={formData.addressLine}
                onChange={handleInputChange}
                placeholder="Örn: Bağdat Cad. No:123 Daire:4"
                className={`w-full px-4 py-2.5 bg-white border rounded-xl text-base sm:text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none transition-colors ${
                  fieldErrors['addressLine']
                    ? 'border-red-400 focus:ring-1 focus:ring-red-500 bg-red-50/20'
                    : 'border-stone-brand focus:ring-1 focus:ring-neutral-900'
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

        {/* Delivery Method */}
        <div className="bg-cream border border-stone-brand rounded-3xl p-6 sm:p-8 space-y-4">
          <h2 className="text-base font-bold text-neutral-950 tracking-tight">
            2. Teslimat Yöntemi
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label
              className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between gap-3 ${
                deliveryMethod === 'standard'
                  ? 'border-neutral-950 bg-white ring-2 ring-neutral-950 shadow-sm'
                  : 'border-stone-brand bg-white/60 hover:border-neutral-300'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="deliveryMethod"
                    value="standard"
                    checked={deliveryMethod === 'standard'}
                    onChange={() => setDeliveryMethod('standard')}
                    className="accent-neutral-950"
                  />
                  <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center text-neutral-700 shrink-0">
                    <TruckIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-neutral-900 block">Standart Kargo</span>
                    <span className="text-[11px] text-neutral-500 block">2-4 İş Günü</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`text-xs font-bold block ${isFreeShipping ? 'text-emerald-700' : 'text-neutral-900'}`}>
                    {isFreeShipping ? 'ÜCRETSİZ' : '39,90 TL'}
                  </span>
                  {isFreeShipping && (
                    <span className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wider block">
                      500 TL Üzeri
                    </span>
                  )}
                </div>
              </div>
              <p className="text-[11px] text-neutral-500 pl-7">
                Bu teslimat seçimi simülasyondur. Fiziksel gönderim yapılmaz.
              </p>
            </label>

            <label
              className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between gap-3 ${
                deliveryMethod === 'express'
                  ? 'border-neutral-950 bg-white ring-2 ring-neutral-950 shadow-sm'
                  : 'border-stone-brand bg-white/60 hover:border-neutral-300'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="deliveryMethod"
                    value="express"
                    checked={deliveryMethod === 'express'}
                    onChange={() => setDeliveryMethod('express')}
                    className="accent-neutral-950"
                  />
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-700 shrink-0">
                    <BoltIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-neutral-900">Ekspres Kargo</span>
                      <span className="px-1.5 py-0.5 bg-amber-100 text-amber-900 rounded text-[9px] font-bold tracking-wider uppercase">
                        Hızlı
                      </span>
                    </div>
                    <span className="text-[11px] text-neutral-500 block">Demo teslimat seçeneği</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-neutral-900 block">59,90 TL</span>
                  <span className="text-[10px] text-neutral-400 block">Demo bedeli</span>
                </div>
              </div>
              <p className="text-[11px] text-neutral-500 pl-7">
                Ekspres teslimat bedeli demo siparişine yansır.
              </p>
            </label>
          </div>
        </div>
      </div>

      {/* Right: Order Summary, Coupon & Legal Agreement Checkbox */}
      <div className="space-y-6">
        <div className="bg-cream border border-stone-brand rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-widest text-neutral-950 border-b border-stone-brand pb-4">
            Sipariş Özeti ({items.length} Ürün)
          </h2>

          <div className="max-h-60 overflow-y-auto divide-y divide-[#F0EBE1] pr-1 space-y-3">
            {items.map((item) => (
              <div key={item.id} className="not-first:pt-3 flex items-center justify-between text-xs">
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

          {/* Coupon Code Section */}
          <div className="border-t border-stone-brand pt-4 space-y-2">
            {!appliedCoupon ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  aria-label="İndirim kodu / kupon"
                  aria-invalid={Boolean(couponError)}
                  aria-describedby={couponError ? "checkout-coupon-error" : undefined}
                  placeholder="İndirim Kodu / Kupon"
                  className="min-w-0 flex-1 px-3 py-2 bg-white border border-stone-brand rounded-xl text-base sm:text-xs uppercase font-mono text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />

                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={isPendingCoupon || !couponCode.trim()}
                  className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold uppercase rounded-xl transition-colors disabled:opacity-50"
                >
                  {isPendingCoupon ? '...' : 'Uygula'}
                </button>
              </div>
            ) : (
              <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-emerald-700 font-bold">✓ {appliedCoupon.code}</span>
                  <span className="text-emerald-600 text-[11px]">
                    (-{(discountAmount / 100).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  className="text-red-500 hover:text-red-700 font-bold text-xs ml-2"
                >
                  Kaldır
                </button>
              </div>
            )}
            {couponError && (
              <p id="checkout-coupon-error" role="alert" className="text-[11px] text-red-600 font-medium">{couponError}</p>
            )}
          </div>

          <div className="space-y-2 border-t border-stone-brand pt-4 text-xs">
            <div className="flex justify-between text-neutral-600">
              <span>Ara Toplam</span>
              <span className="font-mono text-neutral-900">{formattedSubtotal}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-xs text-emerald-700 font-semibold">
                <span>Kupon İndirimi</span>
                <span className="font-mono">
                  -{(discountAmount / 100).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' })}
                </span>
              </div>
            )}
            <div className="flex justify-between text-neutral-600">
              <span>Kargo</span>
              <span className="font-mono text-neutral-900">{formattedShipping}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-neutral-950 pt-3 border-t border-stone-brand">
              <span>Toplam Tutar</span>
              <span className="font-mono">{formattedTotal}</span>
            </div>
          </div>

          {/* Legal Compliance Checkbox */}
          <div className="border-t border-stone-brand pt-4 space-y-2">
            <div className="flex items-start gap-2.5">
              <input
                type="checkbox"
                id="acceptAgreements"
                checked={acceptAgreements}
                disabled={!documentsAvailable}
                onChange={(e) => setAcceptAgreements(e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-stone-brand text-neutral-900 focus:ring-0 cursor-pointer"
              />
              <label htmlFor="acceptAgreements" className="text-[11px] text-neutral-600 leading-tight cursor-pointer">
                <Link
                  href="/pages/on-bilgilendirme-formu"
                  target="_blank"
                  className="font-bold text-neutral-900 underline"
                >
                  Ön Bilgilendirme Formu
                </Link>
                 belgesini ve{' '}
                <Link
                  href="/pages/mesafeli-satis-sozlesmesi"
                  target="_blank"
                  className="font-bold text-neutral-900 underline"
                >
                  Demo Mesafeli Satış Koşulları
                </Link>
                 belgesini okudum ve demo siparişini onaylıyorum.
              </label>
            </div>
          </div>

          {!documentsAvailable && (
            <p role="alert" className="text-xs text-red-700">
              Onay belgeleri şu anda açılamıyor. Belgeler erişilebilir olana kadar sipariş başlatılamaz.
            </p>
          )}
          <button
            type="submit"
            disabled={isPending || !documentsAvailable || !acceptAgreements}
            className="w-full py-4 bg-neutral-950 hover:bg-neutral-800 disabled:bg-neutral-300 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
          >
            {isPending ? 'Demo ödeme açılıyor…' : 'Demo ödemeye geç'}
          </button>
        </div>
      </div>
    </form>
  );
}

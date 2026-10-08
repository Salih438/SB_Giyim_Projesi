'use client';

import { useState, useTransition } from 'react';
import { customerUpdateProfileAction } from '@/lib/actions/storefront.auth.actions';

interface AccountProfileFormProps {
  email: string;
  initialFullName?: string;
  initialPhone?: string;
  initialBirthDate?: string;
  initialGender?: string;
  initialTopSize?: string;
  initialBottomSize?: string;
  initialShoeSize?: string;
  initialConsentEmail?: boolean;
  initialConsentSms?: boolean;
}

const TOP_SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];
const BOTTOM_SIZES = ['28', '30', '32', '34', '36', '38', '40'];
const SHOE_SIZES = ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45'];

export function AccountProfileForm({
  email,
  initialFullName = '',
  initialPhone = '',
  initialBirthDate = '',
  initialGender = 'UNSPECIFIED',
  initialTopSize = '',
  initialBottomSize = '',
  initialShoeSize = '',
  initialConsentEmail = false,
  initialConsentSms = false,
}: AccountProfileFormProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [topSize, setTopSize] = useState(initialTopSize);
  const [bottomSize, setBottomSize] = useState(initialBottomSize);
  const [shoeSize, setShoeSize] = useState(initialShoeSize);
  const [gender, setGender] = useState(initialGender);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const formData = new FormData(e.currentTarget);
    formData.set('topSize', topSize);
    formData.set('bottomSize', bottomSize);
    formData.set('shoeSize', shoeSize);
    formData.set('gender', gender);

    startTransition(async () => {
      const res = await customerUpdateProfileAction(formData);
      if (!res.success) {
        setError(res.error ?? 'Profil bilgileri güncellenemedi.');
      } else {
        setSuccess(res.message ?? 'Profil bilgileriniz güncellendi.');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700 font-medium">
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 font-medium">
          {success}
        </div>
      )}

      {/* Section 1: Kişisel Bilgiler */}
      <div className="bg-cream border border-stone-brand rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-neutral-950 font-serif">Kişisel Bilgiler</h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            İletişim ve teslimat bilgilerinizi buradan yönetin.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="profile-email"
              className="block text-xs font-semibold text-neutral-700 mb-1.5"
            >
              E-posta Adresi (Değiştirilemez)
            </label>
            <input
              id="profile-email"
              type="email"
              disabled
              value={email}
              className="w-full px-4 py-2.5 bg-neutral-100 border border-stone-brand rounded-xl text-base sm:text-xs text-neutral-500 cursor-not-allowed"
            />
          </div>

          <div>
            <label
              htmlFor="profile-fullname"
              className="block text-xs font-semibold text-neutral-700 mb-1.5"
            >
              Ad Soyad
            </label>
            <input
              id="profile-fullname"
              type="text"
              name="fullName"
              defaultValue={initialFullName}
              placeholder="Adınız Soyadınız"
              className="w-full px-4 py-2.5 bg-white border border-stone-brand rounded-xl text-base sm:text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900 transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="profile-phone"
              className="block text-xs font-semibold text-neutral-700 mb-1.5"
            >
              Telefon Numarası
            </label>
            <input
              id="profile-phone"
              type="tel"
              name="phone"
              defaultValue={initialPhone}
              placeholder="05XX XXX XX XX"
              className="w-full px-4 py-2.5 bg-white border border-stone-brand rounded-xl text-base sm:text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900 transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="profile-birthdate"
              className="block text-xs font-semibold text-neutral-700 mb-1.5"
            >
              Doğum Tarihi (Özel Doğum Günü İndirimi İçin)
            </label>
            <input
              id="profile-birthdate"
              type="date"
              name="birthDate"
              defaultValue={initialBirthDate}
              className="w-full px-4 py-2.5 bg-white border border-stone-brand rounded-xl text-base sm:text-xs text-neutral-900 focus:outline-none outline-none focus:ring-1 focus:ring-neutral-900 transition-colors"
            />
          </div>

        </div>
      </div>

      {/* Section 2: Fashion & Sizing Preferences */}
      <div className="bg-cream border border-stone-brand rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-neutral-950 font-serif">Beden & Stil Tercihleri</h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Bedenlerinizi kaydedin; filtrelemelerde ve ürün sayfalarında size özel beden önerileri sunalım.
          </p>
        </div>

        {/* Style / Gender Preference */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider">
            İlgi Alanı / Koleksiyon Tercihi
          </label>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'MALE', label: 'Erkek Koleksiyonu' },
              { id: 'FEMALE', label: 'Kadın Koleksiyonu' },
              { id: 'UNSPECIFIED', label: 'Tüm Koleksiyonlar' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setGender(opt.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  gender === opt.id
                    ? 'bg-neutral-950 text-white border-neutral-950 shadow-xs'
                    : 'bg-white text-neutral-700 border-stone-brand hover:border-neutral-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Top Size Preference */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider">
            Üst Giyim Bedeni (Gömlek, Ceket, T-Shirt)
          </label>
          <div className="flex flex-wrap gap-2">
            {TOP_SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setTopSize(topSize === sz ? '' : sz)}
                className={`w-12 h-10 rounded-xl text-xs font-bold border transition-all flex items-center justify-center ${
                  topSize === sz
                    ? 'bg-neutral-950 text-white border-neutral-950 shadow-xs'
                    : 'bg-white text-neutral-700 border-stone-brand hover:border-neutral-400'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Size Preference */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider">
            Pantolon / Alt Giyim Bedeni (Bel Ölçüsü)
          </label>
          <div className="flex flex-wrap gap-2">
            {BOTTOM_SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setBottomSize(bottomSize === sz ? '' : sz)}
                className={`w-12 h-10 rounded-xl text-xs font-bold border transition-all flex items-center justify-center ${
                  bottomSize === sz
                    ? 'bg-neutral-950 text-white border-neutral-950 shadow-xs'
                    : 'bg-white text-neutral-700 border-stone-brand hover:border-neutral-400'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        {/* Shoe Size Preference */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider">
            Ayakkabı Numarası
          </label>
          <div className="flex flex-wrap gap-2">
            {SHOE_SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setShoeSize(shoeSize === sz ? '' : sz)}
                className={`w-12 h-10 rounded-xl text-xs font-bold border transition-all flex items-center justify-center ${
                  shoeSize === sz
                    ? 'bg-neutral-950 text-white border-neutral-950 shadow-xs'
                    : 'bg-white text-neutral-700 border-stone-brand hover:border-neutral-400'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Section 3: Commercial Communication Consents (ETK / İYS) */}
      <div className="bg-cream border border-stone-brand rounded-3xl p-6 sm:p-8 space-y-4 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-neutral-950 font-serif">İletişim İzinleri (ETK / İYS)</h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Kampanyalar, özel koleksiyon lansmanları ve indirim bildirimleri için izinlerinizi yönetin.
          </p>
        </div>

        <div className="space-y-3 pt-2">
          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              name="consentEmail"
              defaultChecked={initialConsentEmail}
              className="mt-0.5 w-4 h-4 rounded text-neutral-950 focus:ring-neutral-900 cursor-pointer accent-neutral-950"
            />
            <div>
              <span className="text-xs font-bold text-neutral-900 block">E-Posta ile Bilgilendirme</span>
              <span className="text-[11px] text-neutral-500 block">
                Yeni sezon ürünleri, özel üye indirimleri ve davetiyeler hakkında e-posta almak istiyorum.
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              name="consentSms"
              defaultChecked={initialConsentSms}
              className="mt-0.5 w-4 h-4 rounded text-neutral-950 focus:ring-neutral-900 cursor-pointer accent-neutral-950"
            />
            <div>
              <span className="text-xs font-bold text-neutral-900 block">SMS ile Bilgilendirme</span>
              <span className="text-[11px] text-neutral-500 block">
                Hızlı indirim kuponları ve anlık kargo bildirimlerini SMS ile almak istiyorum.
              </span>
            </div>
          </label>
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="px-8 py-3.5 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-md hover:scale-[1.01] disabled:opacity-50"
        >
          {isPending ? 'Kaydediliyor...' : 'Tercihleri Kaydet'}
        </button>
      </div>
    </form>
  );
}

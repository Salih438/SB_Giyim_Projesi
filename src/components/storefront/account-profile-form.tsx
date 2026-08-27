'use client';

import { useState, useTransition } from 'react';
import { customerUpdateProfileAction } from '@/lib/actions/storefront.auth.actions';

interface AccountProfileFormProps {
  initialFullName?: string;
  initialPhone?: string;
  email: string;
}

export function AccountProfileForm({
  initialFullName = '',
  initialPhone = '',
  email,
}: AccountProfileFormProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const formData = new FormData(e.currentTarget);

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
    <div className="bg-[#FBF9F6] border border-[#EAE7E1] rounded-3xl p-6 sm:p-8 space-y-6">
      <div>
        <h2 className="text-base font-bold text-neutral-950">Kişisel Bilgiler</h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Adınız ve iletişim bilgilerinizi buradan güncelleyebilirsiniz.
        </p>
      </div>

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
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
            className="w-full px-4 py-2.5 bg-neutral-100 border border-[#EAE7E1] rounded-xl text-xs text-neutral-500 cursor-not-allowed"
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
            className="w-full px-4 py-2.5 bg-white border border-[#EAE7E1] rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-neutral-900 transition-colors"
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
            className="w-full px-4 py-2.5 bg-white border border-[#EAE7E1] rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-neutral-900 transition-colors"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="px-6 py-3 bg-neutral-950 hover:bg-neutral-800 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors shadow-sm disabled:opacity-50"
        >
          {isPending ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
        </button>
      </form>
    </div>
  );
}

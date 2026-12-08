'use client';

import { useHydrated } from '@/lib/hooks/use-hydrated';

import { useState, useTransition } from 'react';
import { customerRegisterAction } from '@/lib/actions/storefront.auth.actions';
import Link from 'next/link';
import { PasswordInput } from '@/components/storefront/auth/password-input';

export default function CustomerRegisterPage() {
  const hydrated = useHydrated();
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [requireVerification, setRequireVerification] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setActionError(null);
    setSuccessMessage(null);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await customerRegisterAction(formData);
      if (res && !res.success) {
        setActionError(res.error ?? 'Kayıt sırasında bir hata oluştu');
      } else if (res && res.success) {
        setSuccessMessage(res.message ?? 'Kayıt başarılı!');
        if (res.requireVerification) {
          setRequireVerification(true);
        }
      }
    });
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md bg-cream border border-stone-brand rounded-3xl p-8 sm:p-10 shadow-xs space-y-6">
        <div className="text-center space-y-2">
          <span className="font-serif text-xl font-black tracking-[0.2em] text-neutral-950 uppercase block">
            SB GİYİM
          </span>
          <h1 className="font-serif text-2xl font-bold text-neutral-950 tracking-tight">Yeni Üyelik Oluştur</h1>
          <p className="text-xs text-neutral-500">
            Ayrıcalıklı alışveriş ve sipariş takibi için hesabınızı oluşturun.
          </p>
        </div>

        {actionError && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
            {actionError}
          </div>
        )}

        {successMessage && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 space-y-2">
            <p className="font-bold">{successMessage}</p>
            {requireVerification && (
              <p className="text-emerald-700 text-[11px]">
                E-postanızdaki onay bağlantısına tıkladıktan sonra hesabınıza giriş yapabilirsiniz.
              </p>
            )}
          </div>
        )}

        {!requireVerification && (
          <form method="post" onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="register-email"
                className="block text-xs font-semibold text-neutral-700 mb-1.5"
              >
                E-posta Adresi
              </label>
              <input
                id="register-email"
                type="email"
                name="email"
                required
                placeholder="ornek@domain.com"
                className="w-full px-4 py-2.5 bg-white border border-stone-brand rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="register-password"
                className="block text-xs font-semibold text-neutral-700 mb-1.5"
              >
                Şifre (En az 6 karakter)
              </label>
              <PasswordInput
                id="register-password"
                name="password"
                required
                placeholder="••••••••"
              />
            </div>

            <div>
              <label
                htmlFor="register-confirm-password"
                className="block text-xs font-semibold text-neutral-700 mb-1.5"
              >
                Şifre Tekrarı
              </label>
              <PasswordInput
                id="register-confirm-password"
                name="confirmPassword"
                required
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={!hydrated || isPending}
              className="w-full py-3.5 bg-neutral-950 hover:bg-neutral-800 disabled:bg-neutral-300 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-md mt-2"
            >
              {isPending ? 'Hesap Oluşturuluyor...' : 'Üye Ol'}
            </button>
          </form>
        )}

        <div className="border-t border-stone-brand pt-6 text-center text-xs text-neutral-500">
          Zaten üye misiniz?{' '}
          <Link
            href="/login"
            className="text-neutral-950 font-bold underline underline-offset-2 hover:text-neutral-600 transition-colors"
          >
            Giriş Yapın
          </Link>
        </div>
      </div>
    </div>
  );
}

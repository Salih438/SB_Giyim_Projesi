'use client';

import { useState, useTransition } from 'react';
import { useSearchParams } from 'next/navigation';
import { customerLoginAction } from '@/lib/actions/storefront.auth.actions';
import Link from 'next/link';

export default function CustomerLoginPage() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') ?? '/account/orders';
  const urlError = searchParams.get('error');
  const urlMessage = searchParams.get('message');

  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);

  const displayError = actionError || urlError;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setActionError(null);

    const formData = new FormData(e.currentTarget);
    formData.set('redirectTo', redirectTo);

    startTransition(async () => {
      const res = await customerLoginAction(formData);
      if (res && !res.success) {
        setActionError(res.error ?? 'Giriş yapılamadı');
      }
    });
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md bg-[#FBF9F6] border border-[#EAE7E1] rounded-3xl p-8 sm:p-10 shadow-xs space-y-6">
        <div className="text-center space-y-2">
          <span className="font-serif text-xl font-black tracking-[0.2em] text-neutral-950 uppercase block">
            SB GİYİM
          </span>
          <h1 className="font-serif text-2xl font-bold text-neutral-950 tracking-tight">Üye Girişi</h1>
          <p className="text-xs text-neutral-500">
            Siparişlerinizi takip etmek ve güvenli alışveriş yapmak için giriş yapın.
          </p>
        </div>

        {urlMessage && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800">
            {urlMessage}
          </div>
        )}

        {displayError && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
            {displayError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-semibold text-neutral-700 mb-1.5"
            >
              E-posta Adresi
            </label>
            <input
              id="login-email"
              type="email"
              name="email"
              required
              placeholder="ornek@domain.com"
              className="w-full px-4 py-2.5 bg-white border border-[#EAE7E1] rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-neutral-900 transition-colors"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-neutral-700"
              >
                Şifre
              </label>
              <Link
                href="/forgot-password"
                className="text-[11px] font-semibold text-neutral-500 hover:text-neutral-950 underline underline-offset-2 transition-colors"
              >
                Şifremi Unuttum
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              name="password"
              required
              placeholder="••••••••"
              className="w-full px-4 py-2.5 bg-white border border-[#EAE7E1] rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-neutral-900 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-3.5 bg-neutral-950 hover:bg-neutral-800 disabled:bg-neutral-300 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-md mt-2"
          >
            {isPending ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
          </button>
        </form>

        <div className="border-t border-[#EAE7E1] pt-6 text-center text-xs text-neutral-500">
          Henüz üye değil misiniz?{' '}
          <Link
            href="/register"
            className="text-neutral-950 font-bold underline underline-offset-2 hover:text-neutral-600 transition-colors"
          >
            Hemen Üye Olun
          </Link>
        </div>
      </div>
    </div>
  );
}

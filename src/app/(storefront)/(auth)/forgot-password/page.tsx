'use client';

import { useHydrated } from '@/lib/hooks/use-hydrated';

import { useState, useTransition } from 'react';
import { customerForgotPasswordAction } from '@/lib/actions/storefront.auth.actions';
import Link from 'next/link';

export default function CustomerForgotPasswordPage() {
  const hydrated = useHydrated();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await customerForgotPasswordAction(formData);
      if (!res.success) {
        setError(res.error ?? 'Bir hata oluştu');
      } else {
        setMessage(res.message ?? 'Şifre sıfırlama bağlantısı gönderildi.');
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
          <h1 className="font-serif text-2xl font-bold text-neutral-950 tracking-tight">Şifremi Unuttum</h1>
          <p className="text-xs text-neutral-500">
            E-posta adresinizi girin, şifre yenileme bağlantısını iletelim.
          </p>
        </div>

        {error && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 leading-relaxed">
            {message}
          </div>
        )}

        <form method="post" onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="forgot-email"
              className="block text-xs font-semibold text-neutral-700 mb-1.5"
            >
              Kayıtlı E-posta Adresi
            </label>
            <input
              id="forgot-email"
              type="email"
              name="email"
              required
              placeholder="ornek@domain.com"
              className="w-full px-4 py-2.5 bg-white border border-stone-brand rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={!hydrated || isPending}
            className="w-full py-3.5 bg-neutral-950 hover:bg-neutral-800 disabled:bg-neutral-300 text-white font-bold text-xs uppercase tracking-widest rounded-xl transition-all shadow-md mt-2"
          >
            {isPending ? 'Gönderiliyor...' : 'Sıfırlama Bağlantısı Gönder'}
          </button>
        </form>

        <div className="border-t border-stone-brand pt-6 text-center text-xs text-neutral-500">
          Giriş sayfasına dönmek için{' '}
          <Link
            href="/login"
            className="text-neutral-950 font-bold underline underline-offset-2 hover:text-neutral-600 transition-colors"
          >
            Giriş Yap
          </Link>
        </div>
      </div>
    </div>
  );
}

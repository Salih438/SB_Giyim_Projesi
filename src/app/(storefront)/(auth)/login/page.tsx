'use client';

import { useState, useTransition } from 'react';
import { useSearchParams } from 'next/navigation';
import { customerLoginAction } from '@/lib/actions/storefront.auth.actions';
import Link from 'next/link';

export default function CustomerLoginPage() {
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') ?? '/account/orders';

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData(e.currentTarget);
    formData.set('redirectTo', redirectTo);

    startTransition(async () => {
      const res = await customerLoginAction(formData);
      if (res && !res.success) {
        setError(res.error ?? 'Giriş yapılamadı');
      }
    });
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-3xl p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <span className="text-2xl font-black bg-gradient-to-r from-amber-400 via-orange-400 to-orange-500 bg-clip-text text-transparent">
            SB GIYIM
          </span>
          <h1 className="text-2xl font-black text-zinc-100 tracking-tight">Üye Girişi</h1>
          <p className="text-xs text-zinc-400">
            Siparişlerinizi takip etmek ve hızlı alışveriş yapmak için giriş yapın.
          </p>
        </div>

        {error && (
          <div className="p-3.5 bg-red-950/50 border border-red-800 rounded-xl text-xs text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
              E-posta Adresi
            </label>
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder="ornek@email.com"
              className="w-full px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-orange-500 transition-colors"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs font-semibold text-zinc-300">Şifre</label>
            </div>
            <input
              type="password"
              name="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-orange-500 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-3 bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs rounded-xl transition-colors shadow-lg shadow-orange-950/50 uppercase tracking-wider disabled:opacity-50"
          >
            {isPending ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
          </button>
        </form>

        <div className="text-center pt-4 border-t border-zinc-800/80">
          <p className="text-xs text-zinc-400">
            Henüz bir hesabınız yok mu?{' '}
            <Link href="/register" className="text-orange-400 hover:text-orange-300 font-semibold">
              Hemen Kaydolun
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

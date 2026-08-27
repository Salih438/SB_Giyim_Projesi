'use client';

import { useState, useTransition } from 'react';
import { customerUpdatePasswordAction } from '@/lib/actions/storefront.auth.actions';
import Link from 'next/link';

export default function CustomerResetPasswordPage() {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await customerUpdatePasswordAction(formData);
      if (!res.success) {
        setError(res.error ?? 'Şifre güncellenemedi');
      } else {
        setMessage(res.message ?? 'Şifreniz başarıyla güncellendi.');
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
          <h1 className="font-serif text-2xl font-bold text-neutral-950 tracking-tight">Yeni Şifre Belirle</h1>
          <p className="text-xs text-neutral-500">
            Hesabınız için güçlü ve yeni bir şifre tanımlayın.
          </p>
        </div>

        {error && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 space-y-3">
            <p className="font-bold">{message}</p>
            <Link
              href="/login"
              className="inline-block px-4 py-2 bg-neutral-950 text-white rounded-xl text-xs font-bold uppercase tracking-wider"
            >
              Giriş Yap →
            </Link>
          </div>
        )}

        {!message && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="reset-password"
                className="block text-xs font-semibold text-neutral-700 mb-1.5"
              >
                Yeni Şifre (En az 6 karakter)
              </label>
              <input
                id="reset-password"
                type="password"
                name="password"
                required
                placeholder="••••••••"
                className="w-full px-4 py-2.5 bg-white border border-[#EAE7E1] rounded-xl text-xs text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-neutral-900 transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="reset-confirm-password"
                className="block text-xs font-semibold text-neutral-700 mb-1.5"
              >
                Yeni Şifre Tekrarı
              </label>
              <input
                id="reset-confirm-password"
                type="password"
                name="confirmPassword"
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
              {isPending ? 'Güncelleniyor...' : 'Şifreyi Güncelle'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

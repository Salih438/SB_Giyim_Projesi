'use client';

import { useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { adminLoginAction } from '@/lib/actions/admin.auth.actions';

export default function AdminLoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get('redirect') ?? '/admin';

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await adminLoginAction(formData);

      if (!res.success) {
        setError(res.error ?? 'Giriş yapılamadı.');
        return;
      }

      router.push(redirectPath);
      router.refresh();
    });
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-orange-600/10 border border-orange-500/30 text-orange-400 text-xl font-bold">
            SB
          </div>
          <h1 className="text-2xl font-bold text-zinc-100 tracking-tight">
            Yönetici Girişi
          </h1>
          <p className="text-xs text-zinc-400">
            SB Giyim yönetim paneline erişmek için yetkili hesabınızla giriş yapın.
          </p>
        </div>

        {error && (
          <div className="p-3.5 bg-red-950/50 border border-red-800 rounded-lg text-xs text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              E-posta Adresi
            </label>
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder="admin@sbgiyim.com"
              className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-orange-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Şifre
            </label>
            <input
              type="password"
              name="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-orange-500 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-2.5 px-4 bg-orange-600 hover:bg-orange-500 text-white font-medium text-sm rounded-lg transition-colors disabled:opacity-50 shadow-md shadow-orange-950/40"
          >
            {isPending ? 'Doğrulanıyor...' : 'Giriş Yap'}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-zinc-800/80">
          <p className="text-[11px] text-zinc-500">
            Bu alan yalnızca yetkili yöneticiler içindir. Tüm erişim denemeleri denetlenmektedir.
          </p>
        </div>
      </div>
    </div>
  );
}

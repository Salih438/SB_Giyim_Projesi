'use client';

import { adminSignOutAction } from '@/lib/actions/admin.auth.actions';
import { useTransition } from 'react';

interface AdminHeaderProps {
  email?: string;
}

export function AdminHeader({ email }: AdminHeaderProps) {
  const [isPending, startTransition] = useTransition();

  return (
    <header className="h-16 bg-zinc-900/80 backdrop-blur border-b border-zinc-800 px-8 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-4">
        <h1 className="text-sm font-medium text-zinc-400">Yönetim Paneli</h1>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-orange-600/20 border border-orange-500/40 flex items-center justify-center text-orange-400 text-xs font-bold">
            {email ? email.charAt(0).toUpperCase() : 'A'}
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-medium text-zinc-200">{email ?? 'Admin'}</p>
            <p className="text-[10px] text-zinc-500 font-mono">YÖNETİCİ</p>
          </div>
        </div>

        <button
          onClick={() => {
            startTransition(async () => {
              await adminSignOutAction();
            });
          }}
          disabled={isPending}
          className="px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg transition-colors disabled:opacity-50"
        >
          {isPending ? 'Çıkış yapılıyor...' : 'Çıkış Yap'}
        </button>
      </div>
    </header>
  );
}

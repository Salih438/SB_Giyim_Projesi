import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { AccountProfileForm } from '@/components/storefront/account-profile-form';

export const dynamic = 'force-dynamic';

export default async function CustomerProfilePage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirect=/account/profile');
  }

  const fullName = (user.user_metadata?.['full_name'] as string) || '';
  const phone = (user.user_metadata?.['phone'] as string) || '';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 text-neutral-900">
      <div className="flex items-center justify-between border-b border-[#EAE7E1] pb-6">
        <div>
          <h1 className="font-serif text-3xl font-bold text-neutral-950 tracking-tight">Profil Bilgilerim</h1>
          <p className="text-xs text-neutral-500 mt-1">
            İletişim ve teslimat bilgilerinizi güncelleyin.
          </p>
        </div>

        <Link
          href="/account"
          className="px-4 py-2 bg-white hover:bg-[#F7F5F0] text-neutral-800 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors border border-[#EAE7E1]"
        >
          ← Hesabıma Dön
        </Link>
      </div>

      <AccountProfileForm
        email={user.email ?? ''}
        initialFullName={fullName}
        initialPhone={phone}
      />
    </div>
  );
}

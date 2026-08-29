import { createSupabaseServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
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
  const birthDate = (user.user_metadata?.['birth_date'] as string) || '';
  const gender = (user.user_metadata?.['gender'] as string) || 'UNSPECIFIED';
  const topSize = (user.user_metadata?.['top_size'] as string) || '';
  const bottomSize = (user.user_metadata?.['bottom_size'] as string) || '';
  const shoeSize = (user.user_metadata?.['shoe_size'] as string) || '';
  const consentEmail = Boolean(user.user_metadata?.['consent_email']);
  const consentSms = Boolean(user.user_metadata?.['consent_sms']);

  return (
    <div className="space-y-6 text-neutral-900">
      <div>
        <h2 className="font-serif text-2xl font-bold text-neutral-950 tracking-tight">
          Profil & Beden Tercihlerim
        </h2>
        <p className="text-xs text-neutral-500 mt-1">
          Kişisel bilgilerinizi, stil ve beden ölçülerinizi yönetin.
        </p>
      </div>

      <AccountProfileForm
        email={user.email ?? ''}
        initialFullName={fullName}
        initialPhone={phone}
        initialBirthDate={birthDate}
        initialGender={gender}
        initialTopSize={topSize}
        initialBottomSize={bottomSize}
        initialShoeSize={shoeSize}
        initialConsentEmail={consentEmail}
        initialConsentSms={consentSms}
      />
    </div>
  );
}


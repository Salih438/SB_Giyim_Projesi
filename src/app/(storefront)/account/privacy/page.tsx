import { createSupabaseServerClient } from '@/lib/supabase/server';
import { PrivacyManager } from '@/components/storefront/privacy-manager';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function CustomerPrivacyPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirect=/account/privacy');
  }

  return (
    <div className="space-y-6 text-neutral-900">
      <div>
        <h2 className="font-serif text-2xl font-bold text-neutral-950 tracking-tight">
          Gizlilik ve KVKK Veri Yönetimi
        </h2>
        <p className="text-xs text-neutral-500 mt-1">
          Kişisel verilerinizin kullanımını denetleyin, tek tıkla JSON olarak dışa aktarın veya hesabınızı güvenle kapatın.
        </p>
      </div>

      <PrivacyManager />
    </div>
  );
}

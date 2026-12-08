import { requireAccountUser } from '@/lib/services/customer-account.server';
import { PrivacyManager } from '@/components/storefront/privacy-manager';

export const dynamic = 'force-dynamic';

export default async function CustomerPrivacyPage() {
  await requireAccountUser('/account/privacy');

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

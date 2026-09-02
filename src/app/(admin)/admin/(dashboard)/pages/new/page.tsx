import { PageForm } from '../page-form';

export const dynamic = 'force-dynamic';

export default function AdminNewPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-zinc-100 tracking-tight">Yeni Özel Sayfa Oluştur</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Hakkımızda, teslimat veya yasal bilgilendirme sayfaları ekleyin.
        </p>
      </div>

      <PageForm />
    </div>
  );
}

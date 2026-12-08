import Link from 'next/link';
import { getAccountOrderPage, requireAccountUser } from '@/lib/services/customer-account.server';
import { CustomerOrdersView } from '@/components/storefront/account/customer-orders-view';

export const dynamic = 'force-dynamic';

export default async function CustomerOrdersPage({ searchParams }: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const [user, { page: requestedPage }] = await Promise.all([requireAccountUser('/account/orders'), searchParams]);
  const { orders, total, page, totalPages } = await getAccountOrderPage(user.id, requestedPage);

  return (
    <div className="space-y-6 text-neutral-900">
      <div>
        <h2 className="font-serif text-2xl font-bold text-neutral-950 tracking-tight">
          Sipariş Geçmişim ({total})
        </h2>
        <p className="text-xs text-neutral-500 mt-1">
          Geçmiş siparişlerinizi inceleyin, faturanızı yazdırın veya kargo durumunu takip edin.
        </p>
      </div>

      <CustomerOrdersView orders={orders} />
      {totalPages > 1 && (
        <nav aria-label="Sipariş sayfaları" className="flex flex-wrap items-center justify-center gap-4 text-sm">
          {page > 1 && <Link className="rounded-md px-3 py-2 underline focus-visible:outline-2" href={`/account/orders?page=${page - 1}`}>Önceki sayfa</Link>}
          <span aria-label={`Sayfa ${page}, toplam ${totalPages} sayfa`}>{page} / {totalPages}</span>
          {page < totalPages && <Link className="rounded-md px-3 py-2 underline focus-visible:outline-2" href={`/account/orders?page=${page + 1}`}>Sonraki sayfa</Link>}
        </nav>
      )}
    </div>
  );
}

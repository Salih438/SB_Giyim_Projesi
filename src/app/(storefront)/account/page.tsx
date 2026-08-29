import { createSupabaseServerClient } from '@/lib/supabase/server';
import { prisma } from '@/lib/db';
import { PrismaOrderRepository } from '@/lib/repositories/prisma/order.prisma.repository';
import { PrismaCartRepository } from '@/lib/repositories/prisma/cart.prisma.repository';
import { PrismaProfileRepository } from '@/lib/repositories/prisma/profile.prisma.repository';
import { PrismaTransactionManager } from '@/lib/repositories/prisma/transaction.prisma.manager';
import { OrderService } from '@/lib/services/order.service';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { AccountPasswordForm } from '@/components/storefront/account-password-form';

export const dynamic = 'force-dynamic';

export default async function CustomerAccountPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?redirect=/account');
  }

  const orderRepo = new PrismaOrderRepository(prisma);
  const cartRepo = new PrismaCartRepository(prisma);
  const txManager = new PrismaTransactionManager(prisma);
  const profileRepo = new PrismaProfileRepository(prisma);

  const orderService = new OrderService(orderRepo, cartRepo, txManager);

  const [orders, profile] = await Promise.all([
    orderService.listByUser(user.id),
    profileRepo.getById(user.id),
  ]);

  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString('tr-TR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Bilinmiyor';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 text-neutral-900">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#EAE7E1] pb-6">
        <div>
          <h1 className="font-serif text-3xl font-bold text-neutral-950 tracking-tight">Hesabım</h1>
          <p className="text-xs text-neutral-500 mt-1">
            Profil bilgilerinizi, güvenlik ayarlarınızı ve siparişlerinizi yönetin.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/account/profile"
            className="px-4 py-2.5 bg-white hover:bg-[#F7F5F0] text-neutral-900 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors border border-[#EAE7E1]"
          >
            ✏️ Profil Bilgilerim
          </Link>
          <Link
            href="/account/addresses"
            className="px-4 py-2.5 bg-white hover:bg-[#F7F5F0] text-neutral-900 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors border border-[#EAE7E1]"
          >
            📍 Adreslerim
          </Link>
          <Link
            href="/account/orders"
            className="px-4 py-2.5 bg-white hover:bg-[#F7F5F0] text-neutral-900 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors border border-[#EAE7E1]"
          >
            📦 Siparişlerim ({orders.length})
          </Link>
          <Link
            href="/account/privacy"
            className="px-4 py-2.5 bg-white hover:bg-[#F7F5F0] text-neutral-900 text-xs font-bold uppercase tracking-wider rounded-xl transition-colors border border-[#EAE7E1]"
          >
            🛡️ Gizlilik & KVKK
          </Link>


          {profile?.role === 'ADMIN' && (
            <Link
              href="/admin"
              className="px-4 py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-colors shadow-xs"
            >
              ⚡ Admin Paneli
            </Link>
          )}
        </div>
      </div>

      {/* Account Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-[#FBF9F6] border border-[#EAE7E1] rounded-3xl p-6 space-y-2 shadow-xs">
          <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block">
            E-posta Adresi
          </span>
          <p className="text-sm font-bold text-neutral-950 truncate">{user.email}</p>
          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
            ✓ Doğrulanmış
          </span>
        </div>

        <div className="bg-[#FBF9F6] border border-[#EAE7E1] rounded-3xl p-6 space-y-2 shadow-xs">
          <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block">
            Hesap Türü
          </span>
          <p className="text-sm font-bold text-neutral-950">
            {profile?.role === 'ADMIN' ? '👑 Yönetici (Admin)' : 'Müşteri (Bireysel)'}
          </p>
          <span className="text-[11px] text-neutral-500 block">Üyelik Tarihi: {memberSince}</span>
        </div>

        <div className="bg-[#FBF9F6] border border-[#EAE7E1] rounded-3xl p-6 space-y-2 shadow-xs">
          <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block">
            Toplam Sipariş
          </span>
          <p className="text-2xl font-bold text-neutral-950">{orders.length}</p>
          <Link
            href="/account/orders"
            className="text-xs font-bold text-neutral-900 underline underline-offset-2 hover:text-neutral-600 block pt-1"
          >
            Geçmiş Siparişleri İncele →
          </Link>
        </div>
      </div>

      {/* Password Management */}
      <AccountPasswordForm />
    </div>
  );
}

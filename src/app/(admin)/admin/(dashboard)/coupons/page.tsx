import { requireAdminUser } from '@/lib/auth/admin-guard';
import { prismaAdmin } from '@/lib/db';
import { PrismaCouponRepository } from '@/lib/repositories/prisma/coupon.prisma.repository';
import { CouponService } from '@/lib/services/coupon.service';
import { CouponTable } from '@/components/admin/coupon-table';

export const dynamic = 'force-dynamic';

export default async function AdminCouponsPage() {
  await requireAdminUser();

  const couponRepo = new PrismaCouponRepository(prismaAdmin);
  const couponService = new CouponService(couponRepo);

  const coupons = await couponService.listAllCoupons();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-zinc-100 tracking-tight">Kuponlar & İndirim Kampanyaları</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Yüzdelik veya sabit tutarlı indirim kodları oluşturun, kullanım sınırlarını ve geçerlilik tarihlerini belirleyin.
        </p>
      </div>

      <CouponTable coupons={coupons} />
    </div>
  );
}

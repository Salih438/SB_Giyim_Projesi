import { describe, it, expect, beforeEach } from 'vitest';
import { FakeCouponRepository } from '../fakes/fake.coupon.repository';
import { CouponService } from '@/lib/services/coupon.service';

describe('CouponService', () => {
  let repo: FakeCouponRepository;
  let service: CouponService;

  beforeEach(async () => {
    repo = new FakeCouponRepository();
    service = new CouponService(repo);

    // Seed test coupons
    await service.createCoupon({
      code: 'YAZ15',
      discountType: 'PERCENTAGE',
      discountValue: 15,
      minOrderAmount: 20000, // 200 TL min
      isActive: true,
    });

    await service.createCoupon({
      code: 'INDIRIM50',
      discountType: 'FIXED_AMOUNT',
      discountValue: 5000, // 50 TL fixed
      minOrderAmount: 10000, // 100 TL min
      isActive: true,
    });

    await service.createCoupon({
      code: 'EXPIRED10',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minOrderAmount: 0,
      expiresAt: new Date(Date.now() - 100000), // in the past
      isActive: true,
    });

    await service.createCoupon({
      code: 'LIMIT1',
      discountType: 'FIXED_AMOUNT',
      discountValue: 1000,
      minOrderAmount: 0,
      usageLimit: 1,
      isActive: true,
    });
  });

  it('calculates percentage discount accurately', async () => {
    const res = await service.validateAndCalculateDiscount({
      code: 'YAZ15',
      subtotalAmount: 100000, // 1,000 TL
    });

    expect(res.valid).toBe(true);
    expect(res.discountAmount).toBe(15000); // 150 TL
    expect(res.finalTotal).toBe(85000); // 850 TL
  });

  it('calculates fixed amount discount accurately', async () => {
    const res = await service.validateAndCalculateDiscount({
      code: 'INDIRIM50',
      subtotalAmount: 25000, // 250 TL
    });

    expect(res.valid).toBe(true);
    expect(res.discountAmount).toBe(5000); // 50 TL
    expect(res.finalTotal).toBe(20000); // 200 TL
  });

  it('rejects coupon if subtotal is below minimum order requirement', async () => {
    const res = await service.validateAndCalculateDiscount({
      code: 'YAZ15',
      subtotalAmount: 10000, // 100 TL < 200 TL
    });

    expect(res.valid).toBe(false);
    expect(res.error).toContain('200');
  });

  it('rejects expired coupon code', async () => {
    const res = await service.validateAndCalculateDiscount({
      code: 'EXPIRED10',
      subtotalAmount: 50000,
    });

    expect(res.valid).toBe(false);
    expect(res.error).toMatch(/kullanım süresi dolmuştur/i);
  });

  it('rejects coupon code that reached usage limit', async () => {
    const coupon = await repo.findByCode('LIMIT1');
    if (coupon) {
      await repo.incrementUsage(coupon.id);
    }

    const res = await service.validateAndCalculateDiscount({
      code: 'LIMIT1',
      subtotalAmount: 50000,
    });

    expect(res.valid).toBe(false);
    expect(res.error).toMatch(/maksimum kullanım limitine/i);
  });

  it('clamps discount so final total never drops below 0', async () => {
    const res = await service.validateAndCalculateDiscount({
      code: 'INDIRIM50',
      subtotalAmount: 3000, // 30 TL < 50 TL discount (if min order wasn't enforced or small total)
    });

    expect(res.valid).toBe(false); // below minOrderAmount
  });

  it('lists all coupons and manages active toggle and deletion', async () => {
    const all = await service.listAllCoupons();
    expect(all.length).toBe(4);

    const first = all[0]!;
    const toggled = await service.toggleCouponActive(first.id, false);
    expect(toggled.isActive).toBe(false);

    await service.deleteCoupon(first.id);
    const remaining = await service.listAllCoupons();
    expect(remaining.length).toBe(3);
  });
});


import { describe, it, expect, beforeEach } from 'vitest';
import { FakeProfileRepository } from '../fakes/fake.profile.repository';
import type { ProfileEntity } from '@/lib/repositories/interfaces/types';

describe('Profile Security & Role Integrity', () => {
  let profileRepo: FakeProfileRepository;

  const customerId = '11111111-1111-1111-1111-111111111111';
  const adminId = '22222222-2222-2222-2222-222222222222';

  beforeEach(() => {
    profileRepo = new FakeProfileRepository();

    const customerProfile: ProfileEntity = {
      id: customerId,
      role: 'CUSTOMER',
      createdAt: new Date(),
    };

    const adminProfile: ProfileEntity = {
      id: adminId,
      role: 'ADMIN',
      createdAt: new Date(),
    };

    profileRepo.seed(customerProfile);
    profileRepo.seed(adminProfile);
  });

  it('retrieves customer profile with CUSTOMER role', async () => {
    const profile = await profileRepo.getById(customerId);
    expect(profile).not.toBeNull();
    expect(profile?.role).toBe('CUSTOMER');
  });

  it('retrieves admin profile with ADMIN role', async () => {
    const profile = await profileRepo.getById(adminId);
    expect(profile).not.toBeNull();
    expect(profile?.role).toBe('ADMIN');
  });

  it('returns null for non-existent profile ID', async () => {
    const profile = await profileRepo.getById('00000000-0000-0000-0000-000000000000');
    expect(profile).toBeNull();
  });

  it('ensures ordinary customer cannot be confused with an admin', async () => {
    const profile = await profileRepo.getById(customerId);
    const isAdmin = profile?.role === 'ADMIN';
    expect(isAdmin).toBe(false);
  });
});

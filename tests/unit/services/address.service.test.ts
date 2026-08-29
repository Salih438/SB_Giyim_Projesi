import { describe, it, expect, beforeEach } from 'vitest';
import { FakeAddressRepository } from '../fakes/fake.address.repository';
import { AddressService, AddressNotFoundError } from '@/lib/services/address.service';
import { UnauthorizedOrderAccessError } from '@/lib/errors';

describe('AddressService', () => {
  let repo: FakeAddressRepository;
  let service: AddressService;
  const userA = 'a0000000-0000-0000-0000-000000000001';
  const userB = 'b0000000-0000-0000-0000-000000000002';

  beforeEach(() => {
    repo = new FakeAddressRepository();
    service = new AddressService(repo);
  });

  it('creates an address with validation and returns entity', async () => {
    const addr = await service.createAddress(userA, {
      title: 'Ev',
      fullName: 'Ahmet Yılmaz',
      phone: '05551234567',
      city: 'İstanbul',
      district: 'Kadıköy',
      fullAddress: 'Moda Cad. No: 12 Daire: 4',
      postalCode: '34710',
      isDefault: true,
    });

    expect(addr.id).toBeDefined();
    expect(addr.userId).toBe(userA);
    expect(addr.title).toBe('Ev');
    expect(addr.isDefault).toBe(true);
  });

  it('lists user addresses with default address prioritized', async () => {
    await service.createAddress(userA, {
      title: 'İş',
      fullName: 'Ahmet Yılmaz',
      phone: '05551234567',
      city: 'İstanbul',
      district: 'Levent',
      fullAddress: 'Büyükdere Cad. No: 100',
      isDefault: false,
    });

    await service.createAddress(userA, {
      title: 'Ev',
      fullName: 'Ahmet Yılmaz',
      phone: '05551234567',
      city: 'İstanbul',
      district: 'Kadıköy',
      fullAddress: 'Moda Cad. No: 12',
      isDefault: true,
    });

    const list = await service.listUserAddresses(userA);
    expect(list.length).toBe(2);
    expect(list[0]?.isDefault).toBe(true);
    expect(list[0]?.title).toBe('Ev');
  });

  it('prevents cross-user address modification (IDOR)', async () => {
    const addrA = await service.createAddress(userA, {
      title: 'Ev',
      fullName: 'Ahmet Yılmaz',
      phone: '05551234567',
      city: 'İstanbul',
      district: 'Kadıköy',
      fullAddress: 'Moda Cad. No: 12',
      isDefault: true,
    });

    await expect(
      service.updateAddress(userB, {
        id: addrA.id,
        title: 'Hacked Address',
      }),
    ).rejects.toThrow(UnauthorizedOrderAccessError);
  });

  it('prevents cross-user address deletion (IDOR)', async () => {
    const addrA = await service.createAddress(userA, {
      title: 'Ev',
      fullName: 'Ahmet Yılmaz',
      phone: '05551234567',
      city: 'İstanbul',
      district: 'Kadıköy',
      fullAddress: 'Moda Cad. No: 12',
      isDefault: true,
    });

    await expect(service.deleteAddress(userB, addrA.id)).rejects.toThrow(
      UnauthorizedOrderAccessError,
    );

    // User A can safely delete
    await service.deleteAddress(userA, addrA.id);
    const list = await service.listUserAddresses(userA);
    expect(list.length).toBe(0);
  });

  it('throws AddressNotFoundError for non-existent address ID', async () => {
    await expect(
      service.updateAddress(userA, {
        id: 'non-existent-id',
        title: 'New Title',
      }),
    ).rejects.toThrow(AddressNotFoundError);
  });
});

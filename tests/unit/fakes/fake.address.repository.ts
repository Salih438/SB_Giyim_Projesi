import type {
  IAddressRepository,
  CreateAddressData,
  UpdateAddressData,
} from '@/lib/repositories/interfaces/address.repository.interface';
import type { AddressEntity } from '@/lib/repositories/interfaces/types';

export class FakeAddressRepository implements IAddressRepository {
  public addresses: AddressEntity[] = [];

  async create(data: CreateAddressData): Promise<AddressEntity> {
    if (data.isDefault) {
      this.addresses.forEach((a) => {
        if (a.userId === data.userId) a.isDefault = false;
      });
    }

    const addr: AddressEntity = {
      id: `addr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId: data.userId,
      title: data.title,
      fullName: data.fullName,
      phone: data.phone,
      city: data.city,
      district: data.district,
      fullAddress: data.fullAddress,
      postalCode: data.postalCode ?? null,
      isDefault: data.isDefault ?? false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.addresses.push(addr);
    return addr;
  }

  async getById(id: string): Promise<AddressEntity | null> {
    return this.addresses.find((a) => a.id === id) || null;
  }

  async listByUser(userId: string): Promise<AddressEntity[]> {
    return this.addresses
      .filter((a) => a.userId === userId)
      .sort((a, b) => (b.isDefault ? 1 : 0) - (a.isDefault ? 1 : 0));
  }

  async update(id: string, data: UpdateAddressData): Promise<AddressEntity> {
    const idx = this.addresses.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Address not found');

    if (data.isDefault) {
      const existing = this.addresses[idx]!;
      this.addresses.forEach((a) => {
        if (a.userId === existing.userId) a.isDefault = false;
      });
    }

    this.addresses[idx] = {
      ...this.addresses[idx]!,
      ...data,
      updatedAt: new Date(),
    };

    return this.addresses[idx]!;
  }

  async delete(id: string): Promise<void> {
    this.addresses = this.addresses.filter((a) => a.id !== id);
  }

  async deleteByUser(userId: string): Promise<void> {
    this.addresses = this.addresses.filter((a) => a.userId !== userId);
  }

  async setDefault(id: string, userId: string): Promise<void> {
    this.addresses.forEach((a) => {
      if (a.userId === userId) a.isDefault = a.id === id;
    });
  }
}

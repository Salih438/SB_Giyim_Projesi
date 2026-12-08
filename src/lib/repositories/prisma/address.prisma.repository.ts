import { BasePrismaRepository, type PrismaClientOrTx } from './base.prisma.repository';
import type {
  IAddressRepository,
  ICustomerAddressReader,
  CreateAddressData,
  UpdateAddressData,
} from '../interfaces/address.repository.interface';
import type { AddressEntity } from '../interfaces/types';

const preferredAddressOrder = [{ isDefault: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }] as const;

export class PrismaAddressRepository extends BasePrismaRepository implements IAddressRepository, ICustomerAddressReader {
  constructor(db: PrismaClientOrTx) {
    super(db);
  }

  async create(data: CreateAddressData): Promise<AddressEntity> {
    // If this is set as default, unset existing default addresses for this user
    if (data.isDefault) {
      await (this.db as unknown as { address: { updateMany: (args: unknown) => Promise<unknown> } }).address.updateMany({
        where: { userId: data.userId },
        data: { isDefault: false },
      });
    }

    const created = await (this.db as unknown as {
      address: { create: (args: { data: unknown }) => Promise<AddressEntity> };
    }).address.create({
      data: {
        userId: data.userId,
        title: data.title,
        fullName: data.fullName,
        phone: data.phone,
        city: data.city,
        district: data.district,
        fullAddress: data.fullAddress,
        postalCode: data.postalCode ?? null,
        isDefault: data.isDefault ?? false,
      },
    });

    return created;
  }

  async getById(id: string): Promise<AddressEntity | null> {
    const address = await (this.db as unknown as {
      address: { findUnique: (args: { where: { id: string } }) => Promise<AddressEntity | null> };
    }).address.findUnique({
      where: { id },
    });

    return address;
  }

  async listByUser(userId: string): Promise<AddressEntity[]> {
    return this.db.address.findMany({
      where: { userId },
      orderBy: [...preferredAddressOrder],
    });
  }

  /** Counts the addresses that belong to a single customer. */
  countByUser(userId: string): Promise<number> {
    return this.db.address.count({ where: { userId } });
  }

  /** Picks the default address, falling back to the most recently saved address. */
  getPreferredByUser(userId: string): Promise<AddressEntity | null> {
    return this.db.address.findFirst({ where: { userId }, orderBy: [...preferredAddressOrder] });
  }

  async update(id: string, data: UpdateAddressData): Promise<AddressEntity> {
    if (data.isDefault) {
      const existing = await this.getById(id);
      if (existing) {
        await (this.db as unknown as { address: { updateMany: (args: unknown) => Promise<unknown> } }).address.updateMany({
          where: { userId: existing.userId },
          data: { isDefault: false },
        });
      }
    }

    const updated = await (this.db as unknown as {
      address: { update: (args: { where: { id: string }; data: unknown }) => Promise<AddressEntity> };
    }).address.update({
      where: { id },
      data,
    });

    return updated;
  }

  async delete(id: string): Promise<void> {
    await (this.db as unknown as { address: { delete: (args: { where: { id: string } }) => Promise<unknown> } }).address.delete({
      where: { id },
    });
  }

  async deleteByUser(userId: string): Promise<void> {
    await (this.db as unknown as { address: { deleteMany: (args: { where: { userId: string } }) => Promise<unknown> } }).address.deleteMany({
      where: { userId },
    });
  }

  async setDefault(id: string, userId: string): Promise<void> {
    await (this.db as unknown as { address: { updateMany: (args: unknown) => Promise<unknown> } }).address.updateMany({
      where: { userId },
      data: { isDefault: false },
    });

    await (this.db as unknown as { address: { update: (args: unknown) => Promise<unknown> } }).address.update({
      where: { id },
      data: { isDefault: true },
    });
  }
}

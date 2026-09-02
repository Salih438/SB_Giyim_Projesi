import type { IAddressRepository } from '../repositories/interfaces/address.repository.interface';
import type { AddressEntity } from '../repositories/interfaces/types';
import {
  createAddressSchema,
  updateAddressSchema,
  type CreateAddressInput,
  type UpdateAddressInput,
} from '../validations/address.validation';
import { validate } from '../validations';
import { UnauthorizedOrderAccessError } from '../errors';

export class AddressNotFoundError extends Error {
  constructor(addressId: string) {
    super(`Address with ID '${addressId}' not found.`);
    this.name = 'AddressNotFoundError';
  }
}

/**
 * Address Business Logic Service
 * Manages customer saved delivery addresses with ownership authorization.
 */
export class AddressService {
  constructor(private readonly addressRepo: IAddressRepository) {}

  /**
   * Creates a new saved address for an authenticated user.
   */
  async createAddress(userId: string, input: CreateAddressInput): Promise<AddressEntity> {
    const validated = validate(createAddressSchema, input);

    return this.addressRepo.create({
      userId,
      ...validated,
    });
  }

  /**
   * Lists all saved addresses for an authenticated user.
   */
  async listUserAddresses(userId: string): Promise<AddressEntity[]> {
    return this.addressRepo.listByUser(userId);
  }

  /**
   * Updates an existing address, verifying caller ownership.
   */
  async updateAddress(
    userId: string,
    input: UpdateAddressInput,
  ): Promise<AddressEntity> {
    const validated = validate(updateAddressSchema, input);
    const existing = await this.addressRepo.getById(validated.id);

    if (!existing) {
      throw new AddressNotFoundError(validated.id);
    }

    if (existing.userId !== userId) {
      throw new UnauthorizedOrderAccessError(validated.id);
    }

    return this.addressRepo.update(validated.id, validated);
  }

  /**
   * Deletes a saved address, verifying caller ownership.
   */
  async deleteAddress(userId: string, addressId: string): Promise<void> {
    const existing = await this.addressRepo.getById(addressId);

    if (!existing) {
      throw new AddressNotFoundError(addressId);
    }

    if (existing.userId !== userId) {
      throw new UnauthorizedOrderAccessError(addressId);
    }

    await this.addressRepo.delete(addressId);
  }

  /**
   * Sets an address as the default delivery address.
   */
  async setDefaultAddress(userId: string, addressId: string): Promise<void> {
    const existing = await this.addressRepo.getById(addressId);

    if (!existing) {
      throw new AddressNotFoundError(addressId);
    }

    if (existing.userId !== userId) {
      throw new UnauthorizedOrderAccessError(addressId);
    }

    await this.addressRepo.setDefault(addressId, userId);
  }

  /**
   * Deletes all saved addresses for a user (e.g. for GDPR/KVKK erasure).
   */
  async deleteUserAddresses(userId: string): Promise<void> {
    await this.addressRepo.deleteByUser(userId);
  }
}

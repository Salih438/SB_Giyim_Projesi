import type { AddressEntity } from './types';

export interface CreateAddressData {
  userId: string;
  title: string;
  fullName: string;
  phone: string;
  city: string;
  district: string;
  fullAddress: string;
  postalCode?: string | null;
  isDefault?: boolean;
}

export interface UpdateAddressData {
  title?: string;
  fullName?: string;
  phone?: string;
  city?: string;
  district?: string;
  fullAddress?: string;
  postalCode?: string | null;
  isDefault?: boolean;
}

export interface ICustomerAddressReader {
  countByUser(userId: string): Promise<number>;
  getPreferredByUser(userId: string): Promise<AddressEntity | null>;
}

export interface IAddressRepository {
  create(data: CreateAddressData): Promise<AddressEntity>;
  getById(id: string): Promise<AddressEntity | null>;
  listByUser(userId: string): Promise<AddressEntity[]>;
  update(id: string, data: UpdateAddressData): Promise<AddressEntity>;
  delete(id: string): Promise<void>;
  deleteByUser(userId: string): Promise<void>;
  setDefault(id: string, userId: string): Promise<void>;
}

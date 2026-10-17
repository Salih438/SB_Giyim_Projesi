'use server';

import { safeActionErrorMessage } from '../security/action-error';

import { createSupabaseServerClient } from '../supabase/server';
import { prismaAdmin } from '../db';
import { PrismaAddressRepository } from '../repositories/prisma/address.prisma.repository';
import { AddressService } from '../services/address.service';
import { revalidatePath } from 'next/cache';
import type { CreateAddressInput, UpdateAddressInput } from '../validations/address.validation';

export async function createAddressAction(
  data: CreateAddressInput,
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: 'Oturum açmanız gerekmektedir.' };
    }

    const addressRepo = new PrismaAddressRepository(prismaAdmin);
    const addressService = new AddressService(addressRepo);

    const created = await addressService.createAddress(user.id, data);

    revalidatePath('/account/addresses');
    revalidatePath('/checkout');

    return { success: true, data: created };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Adres kaydedilemedi.');
    return { success: false, error: message };
  }
}

export async function updateAddressAction(
  data: UpdateAddressInput,
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: 'Oturum açmanız gerekmektedir.' };
    }

    const addressRepo = new PrismaAddressRepository(prismaAdmin);
    const addressService = new AddressService(addressRepo);

    const updated = await addressService.updateAddress(user.id, data);

    revalidatePath('/account/addresses');
    revalidatePath('/checkout');

    return { success: true, data: updated };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Adres güncellenemedi.');
    return { success: false, error: message };
  }
}

export async function deleteAddressAction(
  addressId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: 'Oturum açmanız gerekmektedir.' };
    }

    const addressRepo = new PrismaAddressRepository(prismaAdmin);
    const addressService = new AddressService(addressRepo);

    await addressService.deleteAddress(user.id, addressId);

    revalidatePath('/account/addresses');
    revalidatePath('/checkout');

    return { success: true };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Adres silinemedi.');
    return { success: false, error: message };
  }
}

export async function setDefaultAddressAction(
  addressId: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: 'Oturum açmanız gerekmektedir.' };
    }

    const addressRepo = new PrismaAddressRepository(prismaAdmin);
    const addressService = new AddressService(addressRepo);

    await addressService.setDefaultAddress(user.id, addressId);

    revalidatePath('/account/addresses');
    revalidatePath('/checkout');

    return { success: true };
  } catch (error: unknown) {
    const message = safeActionErrorMessage(error, 'Varsayılan adres ayarlanamadı.');
    return { success: false, error: message };
  }
}

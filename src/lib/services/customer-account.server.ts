import { cache } from 'react';
import { redirect } from 'next/navigation';
import { prismaAdmin } from '../db';
import { PrismaAddressRepository } from '../repositories/prisma/address.prisma.repository';
import { PrismaOrderRepository } from '../repositories/prisma/order.prisma.repository';
import { PrismaProfileRepository } from '../repositories/prisma/profile.prisma.repository';
import { getStorefrontUser } from '../supabase/storefront-user';
import { CustomerAccountService } from './customer-account.service';

const account = new CustomerAccountService(
  new PrismaOrderRepository(prismaAdmin),
  new PrismaAddressRepository(prismaAdmin),
);
const profiles = new PrismaProfileRepository(prismaAdmin);

/** Reuses the verified user across account layouts and pages in one render. */
export async function requireAccountUser(path: string) {
  const user = await getStorefrontUser();
  if (!user) redirect(`/login?redirect=${path}`);
  return user;
}

/** Shares a profile lookup within the current render. */
export const getStorefrontProfile = cache((userId: string) => profiles.getById(userId));

/** Shares the header and history order count within the current render. */
export const getAccountOrderCount = cache((userId: string) => account.countOrders(userId));

/** Counts the authenticated customer's saved addresses. */
export const getAccountAddressCount = (userId: string) => account.countAddresses(userId);

/** Loads the authenticated customer's account summary. */
export const getAccountSummary = (userId: string) => account.getSummary(userId);

/** Loads a single page of the authenticated customer's order history. */
export async function getAccountOrderPage(userId: string, requestedPage: unknown) {
  const total = await getAccountOrderCount(userId);
  return { total, ...(await account.getOrderPage(userId, requestedPage, total)) };
}

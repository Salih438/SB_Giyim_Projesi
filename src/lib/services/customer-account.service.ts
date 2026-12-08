import { z } from 'zod';
import type { ICustomerAddressReader } from '../repositories/interfaces/address.repository.interface';
import type { ICustomerOrderReader } from '../repositories/interfaces/order.repository.interface';

const RECENT_ORDER_COUNT = 2;
const ORDER_PAGE_SIZE = 10;
const orderPage = z.string().regex(/^[1-9]\d{0,8}$/).transform(Number).catch(1);

/** Reads the counts and limited lists shown in a customer's account. */
export class CustomerAccountService {
  constructor(
    private readonly orders: ICustomerOrderReader,
    private readonly addresses: ICustomerAddressReader,
  ) {}

  /** Counts the customer's orders without fetching their contents. */
  countOrders(userId: string) {
    return this.orders.countByUser(userId);
  }

  /** Counts the customer's saved delivery addresses. */
  countAddresses(userId: string) {
    return this.addresses.countByUser(userId);
  }

  /** Loads the summary without reading the full order or address history. */
  async getSummary(userId: string) {
    const [recentOrders, defaultAddress] = await Promise.all([
      this.orders.listByUser(userId, { take: RECENT_ORDER_COUNT }),
      this.addresses.getPreferredByUser(userId),
    ]);
    return { recentOrders, defaultAddress };
  }

  /** Returns one page of the customer's orders, bounded by the actual count. */
  async getOrderPage(userId: string, requestedPage: unknown, total: number) {
    const totalPages = Math.max(1, Math.ceil(total / ORDER_PAGE_SIZE));
    const page = Math.min(orderPage.parse(requestedPage), totalPages);
    const orders = total === 0 ? [] : await this.orders.listByUser(userId, {
      skip: (page - 1) * ORDER_PAGE_SIZE,
      take: ORDER_PAGE_SIZE,
    });
    return { orders, page, totalPages };
  }
}

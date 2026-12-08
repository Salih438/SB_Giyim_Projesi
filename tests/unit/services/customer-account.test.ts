import { describe, expect, it, vi } from 'vitest';
import { CustomerAccountService } from '@/lib/services/customer-account.service';

const CUSTOMER = 'account-owner';

function fixture() {
  const orders = { countByUser: vi.fn().mockResolvedValue(12), listByUser: vi.fn().mockResolvedValue([]) };
  const addresses = { countByUser: vi.fn().mockResolvedValue(3), getPreferredByUser: vi.fn().mockResolvedValue(null) };
  return { orders, addresses, account: new CustomerAccountService(orders, addresses) };
}

describe('CustomerAccountService', () => {
  it('counts the owner’s records and fetches at most two orders and one address for the summary', async () => {
    const { account, orders, addresses } = fixture();
    await expect(account.countOrders(CUSTOMER)).resolves.toBe(12);
    await expect(account.countAddresses(CUSTOMER)).resolves.toBe(3);
    await account.getSummary(CUSTOMER);
    expect(orders.countByUser).toHaveBeenCalledWith(CUSTOMER);
    expect(addresses.countByUser).toHaveBeenCalledWith(CUSTOMER);
    expect(orders.listByUser).toHaveBeenCalledWith(CUSTOMER, { take: 2 });
    expect(addresses.getPreferredByUser).toHaveBeenCalledWith(CUSTOMER);
  });

  it('bounds history offsets and handles duplicate page parameters', async () => {
    const { account, orders } = fixture();
    await expect(account.getOrderPage(CUSTOMER, '400', 12)).resolves.toMatchObject({ page: 2, totalPages: 2 });
    expect(orders.listByUser).toHaveBeenLastCalledWith(CUSTOMER, { take: 10, skip: 10 });
    await expect(account.getOrderPage(CUSTOMER, ['1', '2'], 12)).resolves.toMatchObject({ page: 1, totalPages: 2 });
    expect(orders.listByUser).toHaveBeenLastCalledWith(CUSTOMER, { take: 10, skip: 0 });
  });

  it('skips the history query when there are no orders', async () => {
    const { account, orders } = fixture();
    await expect(account.getOrderPage(CUSTOMER, '1', 0)).resolves.toEqual({ orders: [], page: 1, totalPages: 1 });
    expect(orders.listByUser).not.toHaveBeenCalled();
  });
});

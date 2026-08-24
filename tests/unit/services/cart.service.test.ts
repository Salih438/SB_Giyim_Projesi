import { describe, it, expect, beforeEach } from 'vitest';
import { CartService } from '@/lib/services/cart.service';
import { FakeCartRepository } from '../fakes/fake.cart.repository';
import { FakeVariantRepository } from '../fakes/fake.variant.repository';
import { CartNotFoundError, VariantNotFoundError, ValidationError } from '@/lib/errors';
import type { CartEntity } from '@/lib/repositories/interfaces/types';

describe('CartService', () => {
  let cartRepo: FakeCartRepository;
  let variantRepo: FakeVariantRepository;
  let service: CartService;

  beforeEach(() => {
    cartRepo = new FakeCartRepository();
    variantRepo = new FakeVariantRepository();
    service = new CartService(cartRepo, variantRepo);
  });

  describe('getOrCreateCart', () => {
    it('creates or retrieves cart for authenticated user', async () => {
      const userId = '123e4567-e89b-12d3-a456-426614174000';
      const cart = await service.getOrCreateCart({ userId });

      expect(cart.id).toBe(`cart_user_${userId}`);
      expect(cart.userId).toBe(userId);
    });

    it('creates or retrieves cart for guest session', async () => {
      const sessionId = 'sess_xyz123';
      const cart = await service.getOrCreateCart({ sessionId });

      expect(cart.id).toBe(`cart_session_${sessionId}`);
      expect(cart.sessionId).toBe(sessionId);
    });

    it('throws ValidationError if neither userId nor sessionId is provided', async () => {
      await expect(service.getOrCreateCart({})).rejects.toThrow(ValidationError);
    });
  });

  describe('addItem', () => {
    it('successfully adds a line item to an existing cart', async () => {
      const userId = '123e4567-e89b-12d3-a456-426614174000';
      const cart = await service.getOrCreateCart({ userId });
      const variant = await variantRepo.create({ productId: 'p1', color: 'Black', size: 'M', sku: 'SKU_BLK_M' });

      const item = await service.addItem(cart.id, variant.id, 2);
      expect(item.cartId).toBe(cart.id);
      expect(item.variantId).toBe(variant.id);
      expect(item.quantity).toBe(2);
    });

    it('throws VariantNotFoundError when variant does not exist', async () => {
      const userId = '123e4567-e89b-12d3-a456-426614174000';
      const cart = await service.getOrCreateCart({ userId });

      await expect(service.addItem(cart.id, 'invalid_var', 1)).rejects.toThrow(
        VariantNotFoundError,
      );
    });

    it('throws CartNotFoundError when cart does not exist', async () => {
      const variant = await variantRepo.create({ productId: 'p1', color: 'Black', size: 'M', sku: 'SKU_BLK_M' });

      await expect(service.addItem('invalid_cart', variant.id, 1)).rejects.toThrow(
        CartNotFoundError,
      );
    });
  });

  describe('updateQuantity', () => {
    it('updates item quantity when quantity > 0', async () => {
      const userId = '123e4567-e89b-12d3-a456-426614174000';
      const cart = await service.getOrCreateCart({ userId });
      const variant = await variantRepo.create({ productId: 'p1', color: 'Black', size: 'M', sku: 'SKU_BLK_M' });
      const item = await service.addItem(cart.id, variant.id, 1);

      const updated = await service.updateQuantity(item.id, 4);
      expect(updated?.quantity).toBe(4);
    });

    it('removes item when quantity is updated to 0', async () => {
      const userId = '123e4567-e89b-12d3-a456-426614174000';
      const cart = await service.getOrCreateCart({ userId });
      const variant = await variantRepo.create({ productId: 'p1', color: 'Black', size: 'M', sku: 'SKU_BLK_M' });
      const item = await service.addItem(cart.id, variant.id, 1);

      const result = await service.updateQuantity(item.id, 0);
      expect(result).toBeNull();
      expect(cartRepo.cartItems).toHaveLength(0);
    });
  });

  describe('mergeCarts()', () => {
    it('merges guest cart into user cart and clamps combined quantity against available stock', async () => {
      const userCart = await service.getOrCreateCart({ userId: '123e4567-e89b-12d3-a456-426614174000' });
      const guestCart = await service.getOrCreateCart({ sessionId: 'session_guest' });

      const v1 = await variantRepo.create({ productId: 'p1', color: 'Black', size: 'M', sku: 'SKU_1' });
      const v2 = await variantRepo.create({ productId: 'p2', color: 'White', size: 'L', sku: 'SKU_2' });

      // User already has 2 of v1
      await service.addItem(userCart.id, v1.id, 2);

      // Guest cart has 3 of v1 and 1 of v2
      await service.addItem(guestCart.id, v1.id, 3);
      await service.addItem(guestCart.id, v2.id, 1);

      // Stock limits: v1 max stock is 4 (combined 2+3=5 -> clamped to 4), v2 stock is 10
      const stockMap: Record<string, number> = {
        [v1.id]: 4,
        [v2.id]: 10,
      };

      const merged = await service.mergeCarts(
        guestCart.id,
        userCart.id,
        async (varId) => stockMap[varId] ?? 0,
      );

      expect(merged.items).toHaveLength(2);

      const mergedV1 = merged.items?.find((i) => i.variantId === v1.id);
      const mergedV2 = merged.items?.find((i) => i.variantId === v2.id);

      expect(mergedV1?.quantity).toBe(4); // Clamped from 5 to 4
      expect(mergedV2?.quantity).toBe(1); // Added new item with 1

      // Guest cart was cleared
      const remainingGuestItems = await cartRepo.getItems(guestCart.id);
      expect(remainingGuestItems).toHaveLength(0);
    });
  });

  describe('calculateTotal', () => {
    it('correctly calculates total for cart items based on product basePrice', () => {
      const mockCart: CartEntity = {
        id: 'cart_1',
        userId: 'u1',
        sessionId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        items: [
          {
            id: 'ci_1',
            cartId: 'cart_1',
            variantId: 'v1',
            quantity: 2,
            variant: {
              id: 'v1',
              productId: 'p1',
              color: 'Red',
              size: 'S',
              sku: 'SKU1',
              product: {
                id: 'p1',
                name: 'Dress',
                description: null,
                basePrice: 50000, // 500 TL
                categoryId: 'cat1',
                createdAt: new Date(),
                updatedAt: new Date(),
                deletedAt: null,
              },
            },
          },
          {
            id: 'ci_2',
            cartId: 'cart_1',
            variantId: 'v2',
            quantity: 1,
            variant: {
              id: 'v2',
              productId: 'p2',
              color: 'Blue',
              size: 'M',
              sku: 'SKU2',
              product: {
                id: 'p2',
                name: 'Shirt',
                description: null,
                basePrice: 25000, // 250 TL
                categoryId: 'cat1',
                createdAt: new Date(),
                updatedAt: new Date(),
                deletedAt: null,
              },
            },
          },
        ],
      };

      const total = service.calculateTotal(mockCart);
      expect(total).toBe(125000); // 2 * 50000 + 1 * 25000 = 125000 kuruş (1250 TL)
    });

    it('returns 0 when cart is empty', () => {
      const emptyCart: CartEntity = {
        id: 'cart_empty',
        userId: 'u1',
        sessionId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        items: [],
      };

      expect(service.calculateTotal(emptyCart)).toBe(0);
    });
  });
});

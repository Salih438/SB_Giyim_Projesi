'use client';

import React, { createContext, useCallback, useContext, useState, useTransition } from 'react';
import type { CartSummary } from '@/lib/services/cart.service';
import {
  addToCartAction,
  getCartSummaryAction,
  removeCartItemAction,
  updateCartItemQuantityAction,
} from '@/lib/actions/storefront.cart.actions';

interface CartContextType {
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  cartSummary: CartSummary | null;
  itemCount: number;
  subtotal: number;
  isLoading: boolean;
  addToCart: (variantId: string, quantity?: number) => Promise<{ success: boolean; error?: string }>;
  updateQuantity: (cartItemId: string, quantity: number) => Promise<{ success: boolean; error?: string }>;
  removeItem: (cartItemId: string) => Promise<{ success: boolean; error?: string }>;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({
  children,
  initialSummary,
}: {
  children: React.ReactNode;
  initialSummary?: CartSummary | null;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [cartSummary, setCartSummary] = useState<CartSummary | null>(initialSummary ?? null);
  const [isPending, startTransition] = useTransition();

  const closeCart = useCallback(() => setIsOpen(false), []);
  const refreshCart = useCallback(async () => {
    try {
      const res = await getCartSummaryAction();
      if (res.success && res.data) setCartSummary(res.data);
    } catch (error) {
      console.error("[Cart] Could not refresh cart", error instanceof Error ? error.name : "Unknown error");
    }
  }, []);

  const addToCart = async (variantId: string, quantity = 1) => {
    const res = await addToCartAction({ variantId, quantity });
    if (res.success && res.data) {
      setCartSummary(res.data);
      setIsOpen(true);
      return { success: true };
    }
    return { success: false, error: res.error };
  };

  const mutateItem = async (action: () => ReturnType<typeof updateCartItemQuantityAction>) => {
    try {
      const result = await action();
      if (result.success && result.data) {
        setCartSummary(result.data);
        return { success: true };
      }
      await refreshCart();
      return { success: false, error: result.error };
    } catch (error) {
      console.error('[Cart] Could not update item', error instanceof Error ? error.name : 'Unknown error');
      await refreshCart();
      return { success: false, error: 'Sepet güncellenemedi. Lütfen tekrar deneyin.' };
    }
  };

  const itemCount = cartSummary?.itemCount ?? 0;
  const subtotal = cartSummary?.subtotal ?? 0;

  return (
    <CartContext.Provider
      value={{
        isOpen,
        openCart: () => setIsOpen(true),
        closeCart,
        toggleCart: () => setIsOpen((prev) => !prev),
        cartSummary,
        itemCount,
        subtotal,
        isLoading: isPending,
        addToCart: (variantId: string, quantity = 1) =>
          new Promise((resolve) => {
            startTransition(async () => {
              const res = await addToCart(variantId, quantity);
              resolve(res);
            });
          }),
        updateQuantity: (cartItemId: string, quantity: number) =>
          new Promise((resolve) => {
            startTransition(async () => {
              const res = await mutateItem(() => updateCartItemQuantityAction({ cartItemId, quantity }));
              resolve(res);
            });
          }),
        removeItem: (cartItemId: string) =>
          new Promise((resolve) => {
            startTransition(async () => {
              const res = await mutateItem(() => removeCartItemAction({ cartItemId }));
              resolve(res);
            });
          }),
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}

'use client';

import React, { createContext, useContext, useState, useTransition } from 'react';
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

  const refreshCart = async () => {
    const res = await getCartSummaryAction();
    if (res.success && res.data) {
      setCartSummary(res.data);
    }
  };

  const addToCart = async (variantId: string, quantity = 1) => {
    const res = await addToCartAction({ variantId, quantity });
    if (res.success && res.data) {
      setCartSummary(res.data);
      setIsOpen(true);
      return { success: true };
    }
    return { success: false, error: res.error };
  };

  const updateQuantity = async (cartItemId: string, quantity: number) => {
    // Optimistic local update
    if (cartSummary) {
      const updatedItems = (cartSummary.cart.items ?? [])
        .map((item) => (item.id === cartItemId ? { ...item, quantity } : item))
        .filter((item) => item.quantity > 0);

      const subtotal = updatedItems.reduce(
        (sum, item) => sum + (item.variant?.product?.basePrice ?? 0) * item.quantity,
        0,
      );
      const itemCount = updatedItems.reduce((sum, item) => sum + item.quantity, 0);

      setCartSummary({
        ...cartSummary,
        cart: { ...cartSummary.cart, items: updatedItems },
        itemCount,
        subtotal,
      });
    }

    const res = await updateCartItemQuantityAction({ cartItemId, quantity });
    if (res.success && res.data) {
      setCartSummary(res.data);
      return { success: true };
    } else {
      await refreshCart();
      return { success: false, error: res.error };
    }
  };

  const removeItem = async (cartItemId: string) => {
    // Optimistic local update
    if (cartSummary) {
      const updatedItems = (cartSummary.cart.items ?? []).filter((item) => item.id !== cartItemId);
      const subtotal = updatedItems.reduce(
        (sum, item) => sum + (item.variant?.product?.basePrice ?? 0) * item.quantity,
        0,
      );
      const itemCount = updatedItems.reduce((sum, item) => sum + item.quantity, 0);

      setCartSummary({
        ...cartSummary,
        cart: { ...cartSummary.cart, items: updatedItems },
        itemCount,
        subtotal,
      });
    }

    const res = await removeCartItemAction({ cartItemId });
    if (res.success && res.data) {
      setCartSummary(res.data);
      return { success: true };
    } else {
      await refreshCart();
      return { success: false, error: res.error };
    }
  };

  const itemCount = cartSummary?.itemCount ?? 0;
  const subtotal = cartSummary?.subtotal ?? 0;

  return (
    <CartContext.Provider
      value={{
        isOpen,
        openCart: () => setIsOpen(true),
        closeCart: () => setIsOpen(false),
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
              const res = await updateQuantity(cartItemId, quantity);
              resolve(res);
            });
          }),
        removeItem: (cartItemId: string) =>
          new Promise((resolve) => {
            startTransition(async () => {
              const res = await removeItem(cartItemId);
              resolve(res);
            });
          }),
        refreshCart: () =>
          new Promise((resolve) => {
            startTransition(async () => {
              await refreshCart();
              resolve();
            });
          }),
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

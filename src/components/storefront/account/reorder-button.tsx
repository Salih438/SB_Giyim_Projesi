'use client';

import { useState, useTransition } from 'react';
import { useCart } from '../cart-provider';
import type { OrderItemEntity } from '@/lib/repositories/interfaces/types';

interface ReorderButtonProps {
  items: OrderItemEntity[];
}

export function ReorderButton({ items }: ReorderButtonProps) {
  const { addToCart, openCart } = useCart();
  const [isPending, startTransition] = useTransition();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleReorder = async () => {
    if (!items || items.length === 0) return;
    setStatusMessage(null);

    startTransition(async () => {
      let addedCount = 0;
      let failedCount = 0;

      for (const item of items) {
        try {
          const res = await addToCart(item.variantId, item.quantity);
          if (res.success) {
            addedCount++;
          } else {
            failedCount++;
          }
        } catch {
          failedCount++;
        }
      }

      if (addedCount > 0) {
        openCart();
        setStatusMessage(
          failedCount === 0
            ? `${addedCount} ürün sepete eklendi!`
            : `${addedCount} ürün eklendi (${failedCount} ürün stokta kalmamış olabilir).`,
        );
      } else {
        setStatusMessage('Ürünler şu anda stokta bulunmuyor.');
      }

      setTimeout(() => setStatusMessage(null), 4000);
    });
  };

  return (
    <div className="flex flex-col items-start sm:items-end gap-1">
      <button
        type="button"
        onClick={handleReorder}
        disabled={isPending}
        className="px-3.5 py-1.5 bg-white hover:bg-neutral-900 hover:text-white text-neutral-900 border border-neutral-300 hover:border-neutral-900 rounded-xl text-xs font-bold transition-all shadow-xs disabled:opacity-50 flex items-center gap-1.5"
      >
        <span>🔄</span>
        <span>{isPending ? 'Sepete Ekleniyor...' : 'Tekrar Satın Al'}</span>
      </button>

      {statusMessage && (
        <span className="text-[10px] font-semibold text-neutral-600 animate-in fade-in">
          {statusMessage}
        </span>
      )}
    </div>
  );
}

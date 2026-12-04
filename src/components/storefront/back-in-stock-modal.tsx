'use client';

import { UnavailableFeatureDialog } from './unavailable-feature-dialog';

interface BackInStockModalProps {
  productName: string;
  color?: string;
  size?: string;
  isOpen: boolean;
  onClose: () => void;
}

/** Displays the current availability of restock subscriptions. */
export function BackInStockModal({ productName, isOpen, onClose }: BackInStockModalProps) {
  if (!isOpen) return null;
  return (
    <UnavailableFeatureDialog
      title="Stok bildirimi"
      description={`${productName} için stok bildirimi şu anda kullanılamıyor.`}
      onClose={onClose}
    />
  );
}

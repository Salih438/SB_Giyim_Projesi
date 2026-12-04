'use client';

import { UnavailableFeatureDialog } from '../unavailable-feature-dialog';

/** Explains the demo's customer return availability. */
export function ReturnRequestModal({ onClose }: { onClose: () => void }) {
  return (
    <UnavailableFeatureDialog
      title="İade ve değişim"
      description="Bu demoda müşteri iade talebi alınmıyor. Demo siparişinin iadesini yönetici panelinden simüle edebilirsiniz."
      onClose={onClose}
    />
  );
}

/**
 * E-Commerce Analytics Tracking Helpers for GA4 & Meta Pixel
 */

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export function trackViewItem(params: {
  id: string;
  name: string;
  price: number; // in kuruş
  category?: string;
}) {
  if (typeof window === 'undefined') return;

  const priceTL = params.price / 100;

  // Google Analytics 4
  if (window.gtag) {
    window.gtag('event', 'view_item', {
      currency: 'TRY',
      value: priceTL,
      items: [
        {
          item_id: params.id,
          item_name: params.name,
          item_category: params.category,
          price: priceTL,
        },
      ],
    });
  }

  // Meta Pixel
  if (window.fbq) {
    window.fbq('track', 'ViewContent', {
      content_ids: [params.id],
      content_name: params.name,
      content_type: 'product',
      value: priceTL,
      currency: 'TRY',
    });
  }
}

export function trackAddToCart(params: {
  id: string;
  name: string;
  price: number; // in kuruş
  quantity: number;
  variant?: string;
}) {
  if (typeof window === 'undefined') return;

  const priceTL = params.price / 100;

  if (window.gtag) {
    window.gtag('event', 'add_to_cart', {
      currency: 'TRY',
      value: priceTL * params.quantity,
      items: [
        {
          item_id: params.id,
          item_name: params.name,
          item_variant: params.variant,
          price: priceTL,
          quantity: params.quantity,
        },
      ],
    });
  }

  if (window.fbq) {
    window.fbq('track', 'AddToCart', {
      content_ids: [params.id],
      content_name: params.name,
      content_type: 'product',
      value: priceTL * params.quantity,
      currency: 'TRY',
    });
  }
}

export function trackBeginCheckout(params: {
  value: number; // in kuruş
  itemCount: number;
}) {
  if (typeof window === 'undefined') return;

  const valueTL = params.value / 100;

  if (window.gtag) {
    window.gtag('event', 'begin_checkout', {
      currency: 'TRY',
      value: valueTL,
    });
  }

  if (window.fbq) {
    window.fbq('track', 'InitiateCheckout', {
      value: valueTL,
      currency: 'TRY',
      num_items: params.itemCount,
    });
  }
}

export function trackPurchase(params: {
  transactionId: string;
  value: number; // in kuruş
  shipping?: number;
}) {
  if (typeof window === 'undefined') return;

  const valueTL = params.value / 100;

  if (window.gtag) {
    window.gtag('event', 'purchase', {
      transaction_id: params.transactionId,
      currency: 'TRY',
      value: valueTL,
    });
  }

  if (window.fbq) {
    window.fbq('track', 'Purchase', {
      value: valueTL,
      currency: 'TRY',
    });
  }
}

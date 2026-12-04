'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { formatPaymentResult, type DemoOutcome, type DemoPaymentResult } from '@/lib/services/payment/demo-payment-result';

const paymentChoices: { outcome: DemoOutcome; label: string }[] = [
  { outcome: 'success', label: 'Başarılı ödeme' },
  { outcome: 'declined', label: 'Ödemeyi reddet' },
  { outcome: 'insufficient_funds', label: 'Yetersiz bakiye' },
  { outcome: 'three_d_secure', label: '3D Secure başlat' },
  { outcome: 'abandoned', label: 'Ödemeyi yarıda bırak' },
];
const challengeChoices: typeof paymentChoices = [
  { outcome: 'challenge_approved', label: '3D Secure onayla' },
  { outcome: 'challenge_rejected', label: '3D Secure reddet' },
  { outcome: 'challenge_timeout', label: 'Zaman aşımını simüle et' },
];

/** Presents the persisted, card-free payment simulation to the order owner. */
export function DemoPaymentPanel({ initialResult }: { initialResult: DemoPaymentResult }) {
  const [result, setResult] = useState(initialResult);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeRequest = useRef(false);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const router = useRouter();
  const challenge = result.paymentStatus === 'REQUIRES_ACTION';
  const pending = result.orderStatus === 'PENDING';
  const abandoned = pending && result.scenario === 'ABANDONED';
  const choices = challenge ? challengeChoices : paymentChoices;

  async function submit(outcome: DemoOutcome) {
    if (activeRequest.current) return;
    activeRequest.current = true;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch('/api/checkout/simulate/callback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ orderId: result.orderId, outcome }),
      });
      if (!response.ok) throw new Error('Demo result could not be saved');
      const saved: DemoPaymentResult = await response.json();
      setResult(saved);
      requestAnimationFrame(() => resultHeading.current?.focus());
      if (saved.orderStatus !== 'PENDING') router.refresh();
    } catch (error: unknown) {
      console.error('[Demo payment] Could not update status', error instanceof Error ? error.name : 'Unknown error');
      setError('Ödeme sonucu alınamadı. Tekrar deneyin veya sayfayı yenileyin.');
    } finally {
      setBusy(false);
      activeRequest.current = false;
    }
  }

  return (
    <section className="mx-auto max-w-xl space-y-6 px-4 py-12" aria-labelledby="demo-payment-title">
      <h1 id="demo-payment-title" className="text-2xl font-semibold">Demo ödeme</h1>
      <p className="text-sm text-neutral-700">Kart bilgisi alınmaz ve ücret çekilmez.</p>
      <div className="rounded-xl border border-stone-brand p-4">
        <h2 ref={resultHeading} tabIndex={-1} aria-live="polite" className="font-semibold">
          {formatPaymentResult({ status: result.paymentStatus, failureReason: result.failureReason })}
        </h2>
        {challenge && <p className="mt-2 text-sm">Bu adım bankanın doğrulama ekranını simüle eder.</p>}
        {abandoned && <p className="mt-2 text-sm">Sipariş beklemede. Süre dolduğunda stok ve kupon rezervasyonu serbest kalır.</p>}
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {pending && !abandoned && (
        <div aria-busy={busy} className="flex flex-wrap gap-3">
          {choices.map(({ outcome, label }) => (
            <button
              key={outcome}
              type="button"
              disabled={busy}
              onClick={() => void submit(outcome)}
              className="rounded-md border border-neutral-900 px-4 py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-4 text-sm font-semibold">
        {result.orderStatus === 'CANCELLED' && <Link className="underline" href="/checkout">Yeniden dene</Link>}
        {abandoned && <Link className="underline" href="/cart">Sepete dön</Link>}
        <Link className="underline" href="/account/orders">Siparişlerime git</Link>
      </div>
    </section>
  );
}

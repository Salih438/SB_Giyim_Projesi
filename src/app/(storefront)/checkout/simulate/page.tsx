'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

/** Lets a shopper choose a mock gateway outcome for a pending order. */
export default function SimulatePaymentPage() {
  const params = useSearchParams();
  const orderId = params.get('orderId') ?? '';
  const paymentId = params.get('paymentId') ?? '';
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(outcome: 'success' | 'insufficient_funds') {
    setBusy(true);
    try {
      const response = await fetch('/api/checkout/simulate/callback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ orderId, paymentId, outcome }) });
      const result: { status?: string; error?: string } = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Ödeme sonucu işlenemedi.');
      setMessage(outcome === 'success' ? 'Ödeme başarılı. Siparişiniz onaylandı.' : 'Ödeme reddedildi. Stok ve kupon rezervasyonları geri alındı.');
    } catch (error: unknown) { setMessage(error instanceof Error ? error.message : 'Bir hata oluştu.'); }
    finally { setBusy(false); }
  }

  if (!orderId || !paymentId) return <main className="mx-auto max-w-lg p-8">Geçersiz simülasyon bağlantısı.</main>;
  return <main className="mx-auto max-w-lg space-y-5 p-8">
    <h1 className="text-2xl font-semibold">Simüle Ödeme</h1>
    <p>Sipariş: {orderId}</p><p>Ödeme referansı: {paymentId}</p>
    <p>Bu güvenli test akışı gerçek ödeme almaz.</p>
    <div className="flex flex-wrap gap-3">
      <button disabled={busy} onClick={() => void submit('success')} className="rounded bg-black px-4 py-2 text-white">Simulate Success</button>
      <button disabled={busy} onClick={() => void submit('insufficient_funds')} className="rounded border px-4 py-2">Simulate Failure (Insufficient Funds)</button>
    </div>
    {message && <p role="status">{message}</p>}
  </main>;
}

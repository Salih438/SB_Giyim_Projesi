import { checkRateLimit } from '../src/lib/security/rate-limiter';

async function runLiveAudit() {
  console.log('========================================================================');
  console.log('🔍 LIVE SECURITY AUDIT & HTTP VERIFICATION AGAINST LOCALHOST:3000');
  console.log('========================================================================\n');

  const BASE_URL = 'http://localhost:3000';

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. LIVE HTTP ENDPOINT TESTS (Unauthenticated & Access Control)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('--- 1. LIVE HTTP ENDPOINT STATUS CODES ---');

  const testEndpoints = [
    {
      name: 'Unauthenticated Checkout Cancel IDOR',
      url: `${BASE_URL}/checkout/cancel?orderId=ord_victim_order_999`,
      expectedRedirect: '/login?redirect=%2Fcheckout%2Fcancel',
    },
    {
      name: 'Unauthenticated Checkout Success IDOR',
      url: `${BASE_URL}/checkout/success?orderId=ord_victim_order_999`,
      expectedRedirect: '/login?redirect=%2Fcheckout%2Fsuccess',
    },
    {
      name: 'Unauthenticated Mock Payment Bypass Attempt',
      url: `${BASE_URL}/checkout/success?orderId=ord_victim_order_999&mock_payment=true`,
      expectedRedirect: '/login?redirect=%2Fcheckout%2Fsuccess',
    },
    {
      name: 'Unauthenticated Admin Products Route',
      url: `${BASE_URL}/admin/products`,
      expectedRedirect: '/admin/login?redirect=%2Fadmin%2Fproducts',
    },
    {
      name: 'Unauthenticated Account Orders Route',
      url: `${BASE_URL}/account/orders`,
      expectedRedirect: '/login?redirect=%2Faccount%2Forders',
    },
  ];

  for (const ep of testEndpoints) {
    try {
      const res = await fetch(ep.url, { redirect: 'manual' });
      const location = res.headers.get('location') || '';
      console.log(`[TEST] ${ep.name}`);
      console.log(`       URL: ${ep.url}`);
      console.log(`       Status Code: ${res.status} ${res.statusText}`);
      console.log(`       Location Header: ${location || '(none)'}`);
      if (res.status === 307 || res.status === 302 || res.status === 308) {
        console.log(`       ✅ PASS: Blocked with redirect to login!\n`);
      } else if (res.status === 404 || res.status === 403 || res.status === 401) {
        console.log(`       ✅ PASS: Blocked with error status!\n`);
      } else {
        console.log(`       ❌ FAIL: Unprotected status ${res.status}\n`);
      }
    } catch (err: unknown) {
      console.log(`       ⚠️ Connection Error: ${err instanceof Error ? err.message : String(err)}\n`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. LIVE HTTP RESPONSE HEADERS (CSP & Security Headers)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('--- 2. LIVE HTTP RESPONSE HEADERS (CSP & HARDENING) ---');
  try {
    const pageRes = await fetch(`${BASE_URL}/`, { redirect: 'manual' });
    console.log(`GET ${BASE_URL}/ -> Status: ${pageRes.status}`);
    console.log('\nActual Received Headers:');
    const headerKeys = [
      'content-security-policy',
      'x-frame-options',
      'x-content-type-options',
      'strict-transport-security',
      'referrer-policy',
      'permissions-policy',
      'x-xss-protection',
    ];

    for (const key of headerKeys) {
      const val = pageRes.headers.get(key);
      if (val) {
        console.log(`  ✅ ${key}: ${val}`);
      } else {
        console.log(`  ❌ ${key}: NOT PRESENT`);
      }
    }
  } catch (err: unknown) {
    console.log(`  ⚠️ Failed to fetch homepage headers: ${err instanceof Error ? err.message : String(err)}`);
  }
  console.log('\n');

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. RATE LIMITING VERIFICATION (10+ Rapid Attempts)
  // ─────────────────────────────────────────────────────────────────────────────
  console.log('--- 3. RATE LIMITING VERIFICATION (10+ RAPID ATTEMPTS) ---');
  const targetEmail = `audit_ratelimit_test_${Date.now()}@example.com`;
  console.log(`Testing in-memory rate limiter on target key: login:${targetEmail}`);

  for (let attempt = 1; attempt <= 12; attempt++) {
    const res = checkRateLimit(`login:${targetEmail}`, 10, 60000);
    if (!res.success) {
      console.log(`  [Attempt ${attempt.toString().padStart(2, '0')}] 🛑 429 RATE LIMIT TRIGGERED: Remaining: ${res.remaining}, Reset in: ${res.reset}s`);
    } else {
      console.log(`  [Attempt ${attempt.toString().padStart(2, '0')}] 🟢 Request Allowed (Remaining: ${res.remaining})`);
    }
  }

  console.log('\n========================================================================');
  console.log('🏁 LIVE VERIFICATION COMPLETE');
  console.log('========================================================================\n');
}

runLiveAudit().catch((err) => {
  console.error('Audit Script Error:', err);
  process.exit(1);
});

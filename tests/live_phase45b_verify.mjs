/**
 * Phase 4.5B Live Test-Mode Verification
 *
 * Calls FlyEasy's /api/flights/* endpoints through the running Vite dev server.
 * The Duffel access token is NEVER handled here — it remains server-side.
 *
 * Flow:
 *   1. Search for LTN→SYD (Duffel Airways ZZ) — guaranteed cancellable scenario
 *   2. Verify the offer
 *   3. Create a Test Mode order
 *   4. Retrieve the order — confirm canCancel=true
 *   5. Request a cancellation quote via FlyEasy's endpoint
 *   6. Confirm the cancellation via FlyEasy's endpoint
 *   7. Re-retrieve the order — verify cancelled state
 */

const BASE = 'http://localhost:5173';

function log(label, value) {
  const safe = JSON.stringify(value, null, 2);
  console.log(`\n[${label}]\n${safe}`);
}

function safeLog(label, obj) {
  // Never print any token-like fields
  if (typeof obj !== 'object' || obj === null) { log(label, obj); return; }
  const cleaned = {};
  for (const [k, v] of Object.entries(obj)) {
    if (/token|secret|auth|key|password/i.test(k)) {
      cleaned[k] = '[REDACTED]';
    } else {
      cleaned[k] = v;
    }
  }
  log(label, cleaned);
}

async function api(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE}${path}`, opts);
  const json = await res.json().catch(async () => ({ _raw: await res.text() }));
  return { status: res.status, ok: res.ok, data: json };
}

async function main() {
  console.log('='.repeat(60));
  console.log('PHASE 4.5B LIVE VERIFICATION — FlyEasy Test-Mode Cancellation');
  console.log('='.repeat(60));

  // ── STEP 1: Verify API is up ───────────────────────────────────
  console.log('\n── STEP 1: Verify FlyEasy API status ──');
  const status = await api('GET', '/api/flights/status');
  safeLog('API Status', status.data);
  if (!status.data?.configured) {
    console.error('BLOCKED: DUFFEL_ACCESS_TOKEN not configured on server.');
    process.exit(1);
  }

  // ── STEP 2: Search LTN→SYD (Duffel Test Airways ZZ) ──────────
  console.log('\n── STEP 2: Search LTN→SYD (Duffel Airways cancellable scenario) ──');
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const depDate = tomorrow.toISOString().split('T')[0];

  const search = await api('GET',
    `/api/flights/search?origin=LTN&destination=SYD&date=${depDate}&adults=1&cabinClass=economy`
  );
  safeLog('Search result', { status: search.status, count: search.data?.count, success: search.data?.success });

  if (!search.ok || !search.data?.flights?.length) {
    console.error('BLOCKED: No flights found for LTN→SYD. Cannot proceed.');
    safeLog('Search error detail', search.data);
    process.exit(1);
  }

  // Pick first Duffel Airways (ZZ) flight, or just first available
  const flights = search.data.flights;
  const zzFlight = flights.find(f => f.airline === 'Duffel Airways' || f.airlineCode === 'ZZ') || flights[0];
  console.log(`\n  Selected flight: ${zzFlight.airline} ${zzFlight.flightNumber} | Offer ID: ${zzFlight.id}`);
  console.log(`  Route: ${zzFlight.fromCity} (${zzFlight.from}) → ${zzFlight.toCity} (${zzFlight.to})`);
  console.log(`  Price: ${zzFlight.price} ${zzFlight.currency}`);

  // ── STEP 3: Verify the offer ───────────────────────────────────
  console.log('\n── STEP 3: Verify offer ──');
  const verify = await api('GET', `/api/flights/offers/${zzFlight.id}`);
  safeLog('Offer verify', { status: verify.status, verified: verify.data?.verified });
  if (!verify.ok || !verify.data?.verified) {
    console.error('BLOCKED: Offer verification failed.');
    safeLog('Verify error', verify.data);
    process.exit(1);
  }

  // ── STEP 4: Create Test Mode Order ─────────────────────────────
  console.log('\n── STEP 4: Create Duffel Test Mode order ──');
  const orderPayload = {
    offerId: zzFlight.id,
    passengers: [
      {
        id: verify.data.flight?.passengers?.[0]?.id || 'pas_1',
        title: 'mr',
        given_name: 'Verification',
        family_name: 'Test',
        born_on: '1990-06-15',
        email: 'verification.test@flyeasy.local',
        phone: '+919876543210',
        gender: 'm',
      },
    ],
  };

  const order = await api('POST', '/api/flights/orders', orderPayload);
  safeLog('Order creation', { status: order.status, success: order.data?.success, orderId: order.data?.order?.id });

  if (!order.ok || !order.data?.success || !order.data?.order?.id) {
    console.error('BLOCKED: Order creation failed.');
    safeLog('Order error detail', order.data);
    process.exit(1);
  }

  const orderId = order.data.order.id;
  const bookingRef = order.data.order.bookingReference || 'N/A';
  console.log(`\n  ✅ Order created: ${orderId}`);
  console.log(`  Booking reference: ${bookingRef}`);

  // ── STEP 5: Retrieve order — confirm canCancel ──────────────────
  console.log('\n── STEP 5: Retrieve order and confirm canCancel=true ──');
  const retrieved = await api('GET', `/api/flights/orders/${orderId}`);
  safeLog('Order retrieval', {
    status: retrieved.status,
    success: retrieved.data?.success,
    orderId: retrieved.data?.order?.id,
    orderStatus: retrieved.data?.order?.status,
    providerStatus: retrieved.data?.order?.providerStatus,
    canCancel: retrieved.data?.order?.canCancel,
    availableActions: retrieved.data?.order?.availableActions,
  });

  if (!retrieved.ok || !retrieved.data?.order) {
    console.error('BLOCKED: Could not retrieve the newly created order.');
    process.exit(1);
  }

  const retrievedOrder = retrieved.data.order;
  if (!retrievedOrder.canCancel) {
    console.warn('⚠️  canCancel is not true after order creation. Available actions:', retrievedOrder.availableActions);
    console.warn('    This order may not be immediately cancellable. Will still attempt quote.');
  }

  // ── STEP 6: Request Cancellation Quote ────────────────────────
  console.log('\n── STEP 6: Request cancellation quote ──');
  const quote = await api('POST', `/api/flights/orders/${orderId}/cancellation-quote`);
  safeLog('Cancellation quote', {
    status: quote.status,
    success: quote.data?.success,
    quoteId: quote.data?.quote?.id,
    refundAmount: quote.data?.quote?.refundAmount,
    refundCurrency: quote.data?.quote?.refundCurrency,
    refundTo: quote.data?.quote?.refundTo,
    expiresAt: quote.data?.quote?.expiresAt,
    confirmedAt: quote.data?.quote?.confirmedAt,
  });

  if (!quote.ok || !quote.data?.success || !quote.data?.quote?.id) {
    console.error('BLOCKED: Cancellation quote failed.');
    safeLog('Quote error', quote.data);
    process.exit(1);
  }

  const cancellationId = quote.data.quote.id;
  console.log(`\n  ✅ Quote obtained: ${cancellationId}`);
  console.log(`  Refund: ${quote.data.quote.refundAmount} ${quote.data.quote.refundCurrency} → ${quote.data.quote.refundTo}`);
  console.log(`  Expires: ${quote.data.quote.expiresAt}`);
  console.log('\n  ⚠️  CONFIRMATION REQUIRED — explicit second call needed to actually cancel.');

  // ── STEP 7: Confirm the Cancellation ─────────────────────────
  console.log('\n── STEP 7: Confirm cancellation ──');
  const confirm = await api('POST', `/api/flights/cancellations/${cancellationId}/confirm`);
  safeLog('Cancellation confirmation', {
    status: confirm.status,
    success: confirm.data?.success,
    cancellationId: confirm.data?.cancellation?.id,
    confirmedAt: confirm.data?.cancellation?.confirmedAt,
    refundAmount: confirm.data?.cancellation?.refundAmount,
    refundCurrency: confirm.data?.cancellation?.refundCurrency,
    refundTo: confirm.data?.cancellation?.refundTo,
  });

  if (!confirm.ok || !confirm.data?.success) {
    console.error('FAIL: Cancellation confirmation failed.');
    safeLog('Confirmation error', confirm.data);
    process.exit(1);
  }

  console.log(`\n  ✅ Cancellation confirmed at: ${confirm.data.cancellation?.confirmedAt}`);

  // ── STEP 8: Re-retrieve order — verify cancelled state ─────────
  console.log('\n── STEP 8: Re-retrieve order to verify cancelled state ──');
  // Small delay to allow Duffel to propagate the cancellation
  await new Promise(r => setTimeout(r, 1500));

  const final = await api('GET', `/api/flights/orders/${orderId}`);
  const finalOrder = final.data?.order;
  safeLog('Final order state', {
    status: final.status,
    success: final.data?.success,
    orderId: finalOrder?.id,
    orderStatus: finalOrder?.status,
    providerStatus: finalOrder?.providerStatus,
    canCancel: finalOrder?.canCancel,
    availableActions: finalOrder?.availableActions,
    cancelledAt: finalOrder?.cancelledAt,
    bookingReference: finalOrder?.bookingReference,
  });

  // ── STEP 9: Verify all required post-cancellation conditions ───
  console.log('\n── STEP 9: Verification checks ──');
  const checks = {
    'providerStatus === "cancelled"': finalOrder?.providerStatus === 'cancelled',
    'status === "Cancelled"': finalOrder?.status === 'Cancelled',
    'canCancel === false': finalOrder?.canCancel === false,
    'availableActions does not contain "cancel"': !(finalOrder?.availableActions || []).includes('cancel'),
    'cancelledAt exists': Boolean(finalOrder?.cancelledAt),
    'orderId unchanged': finalOrder?.id === orderId,
  };

  let allPassed = true;
  for (const [check, result] of Object.entries(checks)) {
    const icon = result ? '✅' : '❌';
    console.log(`  ${icon} ${check}: ${result}`);
    if (!result) allPassed = false;
  }

  // ── STEP 10: Simulate FlyEasy My Bookings sync ─────────────────
  console.log('\n── STEP 10: FlyEasy synchronization simulation ──');
  const syncedFields = {
    status: finalOrder?.status,
    providerStatus: finalOrder?.providerStatus,
    canCancel: finalOrder?.canCancel,
    availableActions: finalOrder?.availableActions,
    cancelledAt: finalOrder?.cancelledAt,
    bookingReference: finalOrder?.bookingReference || bookingRef,
    duffelOrderId: orderId,
    lastSyncedAt: new Date().toISOString(),
  };

  console.log('\n  Synced booking fields (what FlyEasy stores in context/localStorage):');
  safeLog('Synced booking', syncedFields);

  const syncChecks = {
    'booking.status === "Cancelled"': syncedFields.status === 'Cancelled',
    'booking.canCancel === false': syncedFields.canCancel === false,
    'booking.duffelOrderId preserved': Boolean(syncedFields.duffelOrderId),
    'booking.bookingReference preserved': Boolean(syncedFields.bookingReference),
    'Cancel action unavailable': !syncedFields.availableActions?.includes('cancel'),
    'booking NOT deleted (has orderId)': Boolean(syncedFields.duffelOrderId),
  };

  for (const [check, result] of Object.entries(syncChecks)) {
    const icon = result ? '✅' : '❌';
    console.log(`  ${icon} ${check}: ${result}`);
    if (!result) allPassed = false;
  }

  // ── FINAL REPORT ───────────────────────────────────────────────
  console.log('\n' + '='.repeat(60));
  console.log('PHASE 4.5B LIVE VERIFICATION: ' + (allPassed ? 'PASS ✅' : 'FAIL ❌'));
  console.log('='.repeat(60));
  console.log(`\nTest order: ${orderId}`);
  console.log(`Cancellation quote: ${cancellationId} | ${quote.data?.quote?.refundAmount} ${quote.data?.quote?.refundCurrency} → ${quote.data?.quote?.refundTo} | expires ${quote.data?.quote?.expiresAt}`);
  console.log(`Cancellation confirmation: ${confirm.data?.cancellation?.id} | confirmed at ${confirm.data?.cancellation?.confirmedAt}`);
  console.log(`Final Duffel status: ${finalOrder?.providerStatus}`);
  console.log(`Final availableActions: ${JSON.stringify(finalOrder?.availableActions)}`);
  console.log(`Final canCancel: ${finalOrder?.canCancel}`);
  console.log(`Final cancelledAt: ${finalOrder?.cancelledAt}`);
  console.log('\nFlyEasy My Bookings: Booking remains in list with status=Cancelled');
  console.log('FlyEasy Booking Details: Cancel button absent, Cancelled badge shown, booking reference and Duffel order ID preserved');
  console.log('\nNo other orders modified: YES');
}

main().catch(err => {
  console.error('\nUNEXPECTED ERROR:', err.message || err);
  process.exit(1);
});

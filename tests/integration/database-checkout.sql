-- Verify checkout constraints independently of the payment service.
BEGIN;

INSERT INTO auth.users (id) VALUES
  ('20000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-000000000002');

SET LOCAL ROLE sb_giyim_runtime;

INSERT INTO public.carts (id, user_id, updated_at) VALUES
  ('fixture-checkout-cart', '20000000-0000-4000-8000-000000000001', now()),
  ('fixture-checkout-cart-other', '20000000-0000-4000-8000-000000000002', now());

INSERT INTO public.orders
  (id, user_id, total_amount, checkout_cart_id, checkout_key, checkout_accepted_at,
   checkout_consent_version, shipping_method, shipping_amount, updated_at)
VALUES
  ('fixture-checkout-1', '20000000-0000-4000-8000-000000000001', 43990,
   'fixture-checkout-cart', 'fixture-attempt-1', now(), 'demo-v1', 'STANDARD', 3990, now());

INSERT INTO public.payments
  (id, order_id, provider, amount, status, demo_scenario, expires_at, updated_at)
VALUES
  ('fixture-payment-1', 'fixture-checkout-1', 'simulated', 43990,
   'REQUIRES_ACTION', 'THREE_D_SECURE', now() + interval '30 minutes', now());

DO $$
BEGIN
  BEGIN
    INSERT INTO public.carts (id, user_id, updated_at)
    VALUES ('fixture-duplicate-cart', '20000000-0000-4000-8000-000000000001', now());
    RAISE EXCEPTION 'duplicate user cart was accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;

  BEGIN
    INSERT INTO public.carts (id, updated_at) VALUES ('fixture-unowned-cart', now());
    RAISE EXCEPTION 'cart without an owner was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  BEGIN
    INSERT INTO public.orders (id, user_id, total_amount, checkout_cart_id, checkout_key, updated_at)
    VALUES ('fixture-order-duplicate-cart', '20000000-0000-4000-8000-000000000001',
      43990, 'fixture-checkout-cart', 'different-key', now());
    RAISE EXCEPTION 'a second pending checkout for the same cart was accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;

  BEGIN
    UPDATE public.orders SET shipping_amount = -1 WHERE id = 'fixture-checkout-1';
    RAISE EXCEPTION 'negative shipping was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  BEGIN
    UPDATE public.orders SET checkout_accepted_at = NULL WHERE id = 'fixture-checkout-1';
    RAISE EXCEPTION 'an incomplete consent snapshot was accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  BEGIN
    UPDATE public.payments SET refunded_amount = 43991 WHERE id = 'fixture-payment-1';
    RAISE EXCEPTION 'refund exceeded the payment amount';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  BEGIN
    UPDATE public.payments SET provider = 'stripe' WHERE id = 'fixture-payment-1';
    RAISE EXCEPTION 'a live provider accepted a simulation scenario';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END
$$;

UPDATE public.orders SET status = 'CANCELLED' WHERE id = 'fixture-checkout-1';
UPDATE public.payments SET status = 'EXPIRED', failure_reason = 'CHALLENGE_TIMEOUT'
WHERE id = 'fixture-payment-1';

DO $$
BEGIN
  BEGIN
    INSERT INTO public.orders (id, user_id, total_amount, checkout_cart_id, checkout_key, updated_at)
    VALUES ('fixture-order-duplicate-key', '20000000-0000-4000-8000-000000000001',
      43990, 'fixture-checkout-cart', 'fixture-attempt-1', now());
    RAISE EXCEPTION 'a reused checkout key was accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
END
$$;

-- A fresh attempt can reuse the same cart after the first attempt closes.
INSERT INTO public.orders (id, user_id, total_amount, checkout_cart_id, checkout_key, updated_at) VALUES
  ('fixture-checkout-2', '20000000-0000-4000-8000-000000000001',
    43990, 'fixture-checkout-cart', 'fixture-attempt-2', now()),
  ('fixture-checkout-other', '20000000-0000-4000-8000-000000000002',
    43990, 'fixture-checkout-cart-other', 'fixture-attempt-1', now());

ROLLBACK;

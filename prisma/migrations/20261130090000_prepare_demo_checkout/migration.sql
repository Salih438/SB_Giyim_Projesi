BEGIN;

SET LOCAL lock_timeout = '5s';

CREATE TYPE public."DemoPaymentScenario" AS ENUM (
  'SUCCESS', 'DECLINED', 'INSUFFICIENT_FUNDS', 'THREE_D_SECURE', 'ABANDONED'
);
CREATE TYPE public."PaymentFailureReason" AS ENUM (
  'DECLINED', 'INSUFFICIENT_FUNDS', 'CHALLENGE_REJECTED', 'CHALLENGE_TIMEOUT', 'ABANDONED', 'CANCELLED'
);
CREATE TYPE public."ShippingMethod" AS ENUM ('STANDARD', 'EXPRESS');

ALTER TYPE public."PaymentStatus" ADD VALUE 'REQUIRES_ACTION';
ALTER TYPE public."PaymentStatus" ADD VALUE 'EXPIRED';

-- Fail safely if an old environment contains ambiguous carts instead of deleting rows.
ALTER TABLE public.carts ADD CONSTRAINT carts_one_owner
  CHECK (num_nonnulls(user_id, session_id) = 1);
CREATE UNIQUE INDEX carts_user_id_key ON public.carts (user_id);
CREATE UNIQUE INDEX carts_session_id_key ON public.carts (session_id);
DROP INDEX public.carts_user_id_idx;
DROP INDEX public.carts_session_id_idx;

-- Nullable snapshots preserve previously placed orders.
ALTER TABLE public.orders
  ADD COLUMN checkout_cart_id text,
  ADD COLUMN checkout_key text,
  ADD COLUMN checkout_accepted_at timestamp(3) with time zone,
  ADD COLUMN checkout_consent_version text,
  ADD COLUMN shipping_method public."ShippingMethod",
  ADD COLUMN shipping_amount integer,
  ADD CONSTRAINT orders_checkout_cart_id_fkey
    FOREIGN KEY (checkout_cart_id) REFERENCES public.carts(id) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT orders_checkout_consent_pair CHECK (
    (checkout_accepted_at IS NULL) = (checkout_consent_version IS NULL)
    AND (checkout_consent_version IS NULL OR length(btrim(checkout_consent_version)) > 0)
  ),
  ADD CONSTRAINT orders_shipping_snapshot_valid CHECK (
    (shipping_method IS NULL) = (shipping_amount IS NULL)
    AND (shipping_amount IS NULL OR shipping_amount >= 0)
  ),
  ADD CONSTRAINT orders_checkout_key_valid CHECK (
    checkout_key IS NULL OR (length(btrim(checkout_key)) > 0 AND length(checkout_key) <= 128)
  );

CREATE UNIQUE INDEX orders_user_id_checkout_key_key ON public.orders (user_id, checkout_key);
CREATE INDEX orders_checkout_cart_id_idx ON public.orders (checkout_cart_id);
-- Prisma 6 cannot model the predicate; keep this index defined here.
CREATE UNIQUE INDEX orders_active_checkout_cart_key ON public.orders (checkout_cart_id)
  WHERE checkout_cart_id IS NOT NULL AND status = 'PENDING';

ALTER TABLE public.payments
  ADD COLUMN demo_scenario public."DemoPaymentScenario",
  ADD COLUMN failure_reason public."PaymentFailureReason",
  ADD COLUMN expires_at timestamp(3) with time zone,
  ADD CONSTRAINT payments_demo_scenario_provider CHECK (
    demo_scenario IS NULL OR provider = 'simulated'
  );

CREATE INDEX payments_status_expires_at_idx ON public.payments (status, expires_at);

COMMIT;

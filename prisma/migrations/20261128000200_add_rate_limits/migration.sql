BEGIN;

CREATE TABLE public.rate_limit_buckets (
  key text PRIMARY KEY,
  count integer NOT NULL CHECK (count > 0),
  expires_at timestamp(3) with time zone NOT NULL
);

CREATE INDEX rate_limit_buckets_expires_at_idx ON public.rate_limit_buckets (expires_at);

ALTER TABLE public.rate_limit_buckets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.rate_limit_buckets FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.rate_limit_buckets TO sb_giyim_runtime;
CREATE POLICY sb_giyim_runtime_access ON public.rate_limit_buckets
  FOR ALL TO sb_giyim_runtime USING (true) WITH CHECK (true);

COMMIT;

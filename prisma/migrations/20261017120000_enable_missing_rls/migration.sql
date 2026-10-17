BEGIN;

ALTER TABLE public.return_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.return_items FORCE ROW LEVEL SECURITY;
ALTER TABLE public.return_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.return_requests FORCE ROW LEVEL SECURITY;
ALTER TABLE public.stock_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_alerts FORCE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items FORCE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists FORCE ROW LEVEL SECURITY;

CREATE POLICY return_requests_select_owner_admin ON public.return_requests
  FOR SELECT USING (user_id = (SELECT auth.uid()) OR public.is_admin());
CREATE POLICY return_requests_insert_owner_admin ON public.return_requests
  FOR INSERT WITH CHECK (
    public.is_admin() OR (
      user_id = (SELECT auth.uid()) AND EXISTS (
        SELECT 1 FROM public.orders o
        WHERE o.id = return_requests.order_id AND o.user_id = (SELECT auth.uid())
      )
    )
  );
CREATE POLICY return_requests_update_admin ON public.return_requests
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY return_requests_delete_admin ON public.return_requests
  FOR DELETE USING (public.is_admin());

CREATE POLICY return_items_select_owner_admin ON public.return_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.return_requests rr
      WHERE rr.id = return_items.return_request_id
        AND (rr.user_id = (SELECT auth.uid()) OR public.is_admin())
    )
  );
CREATE POLICY return_items_insert_owner_admin ON public.return_items
  FOR INSERT WITH CHECK (
    public.is_admin() OR EXISTS (
      SELECT 1
      FROM public.return_requests rr
      JOIN public.order_items oi ON oi.order_id = rr.order_id
      WHERE rr.id = return_items.return_request_id
        AND oi.id = return_items.order_item_id
        AND rr.user_id = (SELECT auth.uid())
    )
  );
CREATE POLICY return_items_update_admin ON public.return_items
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY return_items_delete_admin ON public.return_items
  FOR DELETE USING (public.is_admin());

CREATE POLICY wishlists_select_owner_admin ON public.wishlists
  FOR SELECT USING (user_id = (SELECT auth.uid()) OR public.is_admin());
CREATE POLICY wishlists_insert_owner_admin ON public.wishlists
  FOR INSERT WITH CHECK (user_id = (SELECT auth.uid()) OR public.is_admin());
CREATE POLICY wishlists_update_owner_admin ON public.wishlists
  FOR UPDATE USING (user_id = (SELECT auth.uid()) OR public.is_admin())
  WITH CHECK (user_id = (SELECT auth.uid()) OR public.is_admin());
CREATE POLICY wishlists_delete_owner_admin ON public.wishlists
  FOR DELETE USING (user_id = (SELECT auth.uid()) OR public.is_admin());

CREATE POLICY wishlist_items_select_owner_admin ON public.wishlist_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_items.wishlist_id
      AND (w.user_id = (SELECT auth.uid()) OR public.is_admin()))
  );
CREATE POLICY wishlist_items_insert_owner_admin ON public.wishlist_items
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_items.wishlist_id
      AND (w.user_id = (SELECT auth.uid()) OR public.is_admin()))
  );
CREATE POLICY wishlist_items_update_owner_admin ON public.wishlist_items
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_items.wishlist_id
      AND (w.user_id = (SELECT auth.uid()) OR public.is_admin()))
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_items.wishlist_id
      AND (w.user_id = (SELECT auth.uid()) OR public.is_admin()))
  );
CREATE POLICY wishlist_items_delete_owner_admin ON public.wishlist_items
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_items.wishlist_id
      AND (w.user_id = (SELECT auth.uid()) OR public.is_admin()))
  );

CREATE POLICY stock_alerts_admin_only ON public.stock_alerts
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

COMMIT;

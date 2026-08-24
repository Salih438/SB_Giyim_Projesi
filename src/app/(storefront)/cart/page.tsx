import { createSupabaseServerClient } from '@/lib/supabase/server';
import { CartPageView } from '@/components/storefront/cart-page-view';

export const dynamic = 'force-dynamic';

export default async function CartPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return <CartPageView userEmail={user?.email} />;
}

// Database audit script for Layer 1 - runs from project root
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

async function main() {
  const prisma = new PrismaClient();
  try {
    // 1. Connection test
    const connTest = await prisma.$queryRawUnsafe('SELECT current_user, session_user, current_database(), version()');
    console.log('=== CONNECTION ===');
    console.log(JSON.stringify(connTest, null, 2));

    // 2. Row counts for all public tables
    console.log('\n=== ROW COUNTS ===');
    const tables = [
      'profiles', 'addresses', 'categories', 'products', 'product_images',
      'reviews', 'review_images', 'variants', 'inventory', 'carts', 'cart_items',
      'orders', 'order_items', 'payments', 'processed_webhook_events',
      'coupons', 'coupon_usages', 'site_settings', 'custom_pages',
      'wishlists', 'wishlist_items', 'return_requests', 'return_items', 'stock_alerts',
      '_prisma_migrations'
    ];
    for (const t of tables) {
      try {
        const r = await prisma.$queryRawUnsafe(`SELECT count(*)::int as cnt FROM public."${t}"`);
        console.log(`  ${t}: ${r[0].cnt}`);
      } catch (e) {
        console.log(`  ${t}: ERROR - ${e.message.split('\n')[0]}`);
      }
    }

    // 3. Auth users count
    console.log('\n=== AUTH USERS ===');
    try {
      const authCount = await prisma.$queryRawUnsafe('SELECT count(*)::int as cnt FROM auth.users');
      console.log(`  auth.users: ${authCount[0].cnt}`);
    } catch (e) {
      console.log(`  auth.users: ERROR - ${e.message.split('\n')[0]}`);
    }

    // 4. RLS status
    console.log('\n=== RLS STATUS ===');
    const rlsStatus = await prisma.$queryRawUnsafe(`
      SELECT tablename, rowsecurity, forcerowsecurity
      FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename
    `);
    for (const r of rlsStatus) {
      console.log(`  ${r.tablename}: rls=${r.rowsecurity} force=${r.forcerowsecurity}`);
    }

    // 5. RLS policies
    console.log('\n=== RLS POLICIES ===');
    const policies = await prisma.$queryRawUnsafe(`
      SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
      FROM pg_policies WHERE schemaname = 'public' ORDER BY tablename, policyname
    `);
    for (const p of policies) {
      console.log(`  ${p.tablename} | ${p.policyname} | cmd=${p.cmd} | roles=${p.roles} | permissive=${p.permissive}`);
      if (p.qual) console.log(`    USING: ${p.qual}`);
      if (p.with_check) console.log(`    WITH CHECK: ${p.with_check}`);
    }

    // 6. Role info
    console.log('\n=== ROLE INFO ===');
    const roles = await prisma.$queryRawUnsafe(`
      SELECT rolname, rolsuper, rolbypassrls, rolcreaterole
      FROM pg_roles WHERE rolname IN ('postgres', 'anon', 'authenticated', 'service_role', 'authenticator')
    `);
    for (const r of roles) {
      console.log(`  ${r.rolname}: super=${r.rolsuper} bypass_rls=${r.rolbypassrls}`);
    }

    // 7. Grants
    console.log('\n=== TABLE GRANTS ===');
    const grants = await prisma.$queryRawUnsafe(`
      SELECT grantee, table_name, privilege_type
      FROM information_schema.role_table_grants
      WHERE table_schema = 'public' AND grantee IN ('anon', 'authenticated', 'service_role')
      ORDER BY table_name, grantee, privilege_type
    `);
    if (grants.length === 0) {
      console.log('  NO GRANTS for anon/authenticated/service_role');
    } else {
      for (const g of grants) {
        console.log(`  ${g.table_name} | ${g.grantee} | ${g.privilege_type}`);
      }
    }

    // 8. FKs
    console.log('\n=== FOREIGN KEYS ===');
    const fks = await prisma.$queryRawUnsafe(`
      SELECT tc.table_name, tc.constraint_name, kcu.column_name,
        ccu.table_name AS foreign_table_name, ccu.column_name AS foreign_column_name,
        rc.delete_rule, rc.update_rule
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
      JOIN information_schema.referential_constraints rc ON rc.constraint_name = tc.constraint_name AND rc.constraint_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'
      ORDER BY tc.table_name, tc.constraint_name
    `);
    for (const f of fks) {
      console.log(`  ${f.table_name}.${f.column_name} -> ${f.foreign_table_name}.${f.foreign_column_name} | DEL=${f.delete_rule} | UPD=${f.update_rule}`);
    }

    // 9. CHECK constraints
    console.log('\n=== CHECK CONSTRAINTS ===');
    const checks = await prisma.$queryRawUnsafe(`
      SELECT conname, conrelid::regclass as table_name, pg_get_constraintdef(oid) as definition
      FROM pg_constraint WHERE contype = 'c' AND connamespace = 'public'::regnamespace
      ORDER BY conrelid::regclass::text, conname
    `);
    if (checks.length === 0) {
      console.log('  NO CHECK constraints on public tables');
    } else {
      for (const c of checks) {
        console.log(`  ${c.table_name} | ${c.conname}: ${c.definition}`);
      }
    }

    // 10. Indexes
    console.log('\n=== INDEXES ===');
    const indexes = await prisma.$queryRawUnsafe(`
      SELECT t.relname as table_name, i.relname as index_name, pg_get_indexdef(ix.indexrelid) as index_def
      FROM pg_index ix
      JOIN pg_class t ON t.oid = ix.indrelid
      JOIN pg_class i ON i.oid = ix.indexrelid
      JOIN pg_namespace n ON n.oid = t.relnamespace
      WHERE n.nspname = 'public' AND t.relname != '_prisma_migrations'
      ORDER BY t.relname, i.relname
    `);
    for (const idx of indexes) {
      console.log(`  ${idx.table_name} | ${idx.index_name}: ${idx.index_def}`);
    }

    // 11. Orphan checks
    console.log('\n=== ORPHAN CHECKS ===');
    const orphanQueries = [
      { name: 'variants without product', sql: `SELECT count(*)::int as cnt FROM public.variants v LEFT JOIN public.products p ON v.product_id = p.id WHERE p.id IS NULL` },
      { name: 'inventory without variant', sql: `SELECT count(*)::int as cnt FROM public.inventory i LEFT JOIN public.variants v ON i.variant_id = v.id WHERE v.id IS NULL` },
      { name: 'cart_items with deleted variant', sql: `SELECT count(*)::int as cnt FROM public.cart_items ci LEFT JOIN public.variants v ON ci.variant_id = v.id WHERE v.id IS NULL` },
      { name: 'profiles without auth.users', sql: `SELECT count(*)::int as cnt FROM public.profiles p LEFT JOIN auth.users u ON p.id = u.id WHERE u.id IS NULL` },
      { name: 'auth.users without profile', sql: `SELECT count(*)::int as cnt FROM auth.users u LEFT JOIN public.profiles p ON u.id = p.id WHERE p.id IS NULL` },
      { name: 'product_images without product', sql: `SELECT count(*)::int as cnt FROM public.product_images pi LEFT JOIN public.products p ON pi.product_id = p.id WHERE p.id IS NULL` },
      { name: 'order_items without order', sql: `SELECT count(*)::int as cnt FROM public.order_items oi LEFT JOIN public.orders o ON oi.order_id = o.id WHERE o.id IS NULL` },
      { name: 'order_items without variant', sql: `SELECT count(*)::int as cnt FROM public.order_items oi LEFT JOIN public.variants v ON oi.variant_id = v.id WHERE v.id IS NULL` },
      { name: 'addresses without profile', sql: `SELECT count(*)::int as cnt FROM public.addresses a LEFT JOIN public.profiles p ON a.user_id = p.id WHERE p.id IS NULL` },
      { name: 'reviews without product', sql: `SELECT count(*)::int as cnt FROM public.reviews r LEFT JOIN public.products p ON r.product_id = p.id WHERE p.id IS NULL` },
      { name: 'reviews without profile', sql: `SELECT count(*)::int as cnt FROM public.reviews r LEFT JOIN public.profiles p ON r.user_id = p.id WHERE p.id IS NULL` },
      { name: 'wishlist_items without product', sql: `SELECT count(*)::int as cnt FROM public.wishlist_items wi LEFT JOIN public.products p ON wi.product_id = p.id WHERE p.id IS NULL` },
      { name: 'coupon_usages without coupon', sql: `SELECT count(*)::int as cnt FROM public.coupon_usages cu LEFT JOIN public.coupons c ON cu.coupon_id = c.id WHERE c.id IS NULL` },
      { name: 'return_requests without order', sql: `SELECT count(*)::int as cnt FROM public.return_requests rr LEFT JOIN public.orders o ON rr.order_id = o.id WHERE o.id IS NULL` },
    ];
    for (const q of orphanQueries) {
      try {
        const r = await prisma.$queryRawUnsafe(q.sql);
        console.log(`  ${q.name}: ${r[0].cnt}`);
      } catch (e) {
        console.log(`  ${q.name}: ERROR - ${e.message.split('\n')[0]}`);
      }
    }

    // 12. Migration checksums
    console.log('\n=== MIGRATION CHECKSUMS ===');
    const migrations = await prisma.$queryRawUnsafe(`
      SELECT migration_name, checksum, finished_at, applied_steps_count
      FROM public."_prisma_migrations" ORDER BY started_at
    `);
    for (const m of migrations) {
      console.log(`  ${m.migration_name} | checksum=${m.checksum} | steps=${m.applied_steps_count}`);
    }

    // 13. Money columns
    console.log('\n=== MONEY-RELATED COLUMNS ===');
    const moneyCols = await prisma.$queryRawUnsafe(`
      SELECT table_name, column_name, data_type, udt_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND (column_name LIKE '%price%' OR column_name LIKE '%amount%' OR column_name LIKE '%cost%'
             OR column_name LIKE '%discount%' OR column_name LIKE '%refund%' OR column_name = 'quantity'
             OR column_name LIKE '%stock%' OR column_name LIKE '%threshold%')
      ORDER BY table_name, column_name
    `);
    for (const c of moneyCols) {
      console.log(`  ${c.table_name}.${c.column_name}: ${c.data_type} (${c.udt_name})`);
    }

    // 14. Triggers
    console.log('\n=== TRIGGERS ===');
    const triggers = await prisma.$queryRawUnsafe(`
      SELECT trigger_schema, event_object_schema, event_object_table, trigger_name, event_manipulation, action_statement
      FROM information_schema.triggers
      WHERE event_object_schema IN ('public', 'auth')
      ORDER BY event_object_schema, event_object_table, trigger_name
    `);
    for (const t of triggers) {
      console.log(`  ${t.event_object_schema}.${t.event_object_table} | ${t.trigger_name} | ${t.event_manipulation} | ${t.action_statement}`);
    }

    // 15. updated_at coverage
    console.log('\n=== UPDATED_AT COVERAGE ===');
    const updatedAt = await prisma.$queryRawUnsafe(`
      SELECT table_name,
        EXISTS(SELECT 1 FROM information_schema.columns c2 WHERE c2.table_schema = 'public' AND c2.table_name = c.table_name AND c2.column_name = 'updated_at') as has_updated_at
      FROM (SELECT DISTINCT table_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name != '_prisma_migrations') c
      ORDER BY table_name
    `);
    for (const t of updatedAt) {
      console.log(`  ${t.table_name}: ${t.has_updated_at ? 'YES' : 'NO'}`);
    }

    // 16. Sample data
    console.log('\n=== SAMPLE DATA ===');
    const cats = await prisma.$queryRawUnsafe('SELECT id, name, slug, parent_id FROM public.categories ORDER BY parent_id NULLS FIRST, name');
    console.log('  Categories:', JSON.stringify(cats));
    const prods = await prisma.$queryRawUnsafe('SELECT id, name, base_price, category_id, deleted_at FROM public.products ORDER BY name');
    console.log('  Products:', JSON.stringify(prods));
    const coupons = await prisma.$queryRawUnsafe('SELECT id, code, discount_type, discount_value, min_order_amount, usage_limit, used_count, is_active, expires_at FROM public.coupons');
    console.log('  Coupons:', JSON.stringify(coupons));
    const images = await prisma.$queryRawUnsafe('SELECT id, product_id, url, is_primary FROM public.product_images ORDER BY product_id');
    console.log('  Product images:', JSON.stringify(images));
    const pagesData = await prisma.$queryRawUnsafe('SELECT slug, title, is_published FROM public.custom_pages');
    console.log('  Custom pages:', JSON.stringify(pagesData));
    const settings = await prisma.$queryRawUnsafe('SELECT key, value FROM public.site_settings');
    console.log('  Site settings:', JSON.stringify(settings));

    // 17. Nullable columns
    console.log('\n=== NULLABLE COLUMNS ===');
    const nullable = await prisma.$queryRawUnsafe(`
      SELECT table_name, column_name, data_type, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public' AND is_nullable = 'YES' AND table_name != '_prisma_migrations'
      ORDER BY table_name, ordinal_position
    `);
    for (const c of nullable) {
      console.log(`  ${c.table_name}.${c.column_name} (${c.data_type}) default=${c.column_default || 'none'}`);
    }

  } catch (e) {
    console.error('FATAL:', e.message);
    console.error(e.stack);
  } finally {
    await prisma.$disconnect();
  }
}

main();

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface TableRlsRow {
  tablename: string;
  rowsecurity: boolean;
}

interface PolicyRow {
  tablename: string;
  policyname: string;
  cmd: string;
  qual: string | null;
  with_check: string | null;
}

interface TriggerRow {
  trigger_name: string;
  event_manipulation: string;
  event_object_schema: string;
  event_object_table: string;
  action_statement: string;
}

interface ProcRow {
  proname: string;
  prosecdef: boolean;
  prosrc: string;
}

interface CountRow {
  count: bigint | number;
}

async function main(): Promise<void> {
  console.log('===============================================================');
  console.log('1. PG_TABLES: ROW LEVEL SECURITY STATUS');
  console.log('===============================================================');
  const tables: TableRlsRow[] = await prisma.$queryRawUnsafe<TableRlsRow[]>(`
    SELECT tablename, rowsecurity
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename IN (
        'profiles', 'carts', 'cart_items', 'orders', 'order_items',
        'products', 'categories', 'variants', 'inventory'
      )
    ORDER BY tablename ASC;
  `);
  console.table(tables);

  console.log('\n===============================================================');
  console.log('2. PG_POLICIES: ROW LEVEL SECURITY POLICIES');
  console.log('===============================================================');
  const policies: PolicyRow[] = await prisma.$queryRawUnsafe<PolicyRow[]>(`
    SELECT tablename, policyname, cmd, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public'
    ORDER BY tablename ASC, policyname ASC;
  `);
  for (const p of policies) {
    console.log(`\nTable: ${p.tablename} | Policy: "${p.policyname}" | Command: ${p.cmd}`);
    if (p.qual) console.log(`  USING:      ${p.qual}`);
    if (p.with_check) console.log(`  WITH CHECK: ${p.with_check}`);
  }

  console.log('\n===============================================================');
  console.log('3. AUTH TRIGGER & FUNCTION VERIFICATION');
  console.log('===============================================================');
  const triggers: TriggerRow[] = await prisma.$queryRawUnsafe<TriggerRow[]>(`
    SELECT trigger_name, event_manipulation, event_object_schema, event_object_table, action_statement
    FROM information_schema.triggers
    WHERE trigger_name = 'on_auth_user_created';
  `);
  console.log('Trigger:');
  console.table(triggers);

  const proc: ProcRow[] = await prisma.$queryRawUnsafe<ProcRow[]>(`
    SELECT proname, prosecdef, prosrc
    FROM pg_proc
    WHERE proname IN ('handle_new_user', 'is_admin');
  `);
  console.log('Functions:');
  for (const fn of proc) {
    console.log(`\nFunction: ${fn.proname}() | SECURITY DEFINER: ${fn.prosecdef}`);
    console.log(`Source:\n${fn.prosrc}`);
  }

  console.log('\n===============================================================');
  console.log('4. SEED DATA COUNTS & ORPHAN CHECKS');
  console.log('===============================================================');
  const catCount: number = await prisma.category.count();
  const prodCount: number = await prisma.product.count();
  const varCount: number = await prisma.variant.count();
  const invCount: number = await prisma.inventory.count();

  console.log(`Categories count: ${catCount}`);
  console.log(`Products count:   ${prodCount}`);
  console.log(`Variants count:   ${varCount}`);
  console.log(`Inventory count:  ${invCount}`);

  // Orphan checks
  const orphanVariants: CountRow[] = await prisma.$queryRawUnsafe<CountRow[]>(`
    SELECT COUNT(*) as count FROM variants v
    LEFT JOIN products p ON v.product_id = p.id
    WHERE p.id IS NULL;
  `);
  const orphanInventory: CountRow[] = await prisma.$queryRawUnsafe<CountRow[]>(`
    SELECT COUNT(*) as count FROM inventory i
    LEFT JOIN variants v ON i.variant_id = v.id
    WHERE v.id IS NULL;
  `);
  const orphanProducts: CountRow[] = await prisma.$queryRawUnsafe<CountRow[]>(`
    SELECT COUNT(*) as count FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE c.id IS NULL;
  `);

  console.log(`Orphan variants (no product):   ${orphanVariants[0]?.count.toString() ?? '0'}`);
  console.log(`Orphan inventory (no variant):  ${orphanInventory[0]?.count.toString() ?? '0'}`);
  console.log(`Orphan products (no category):  ${orphanProducts[0]?.count.toString() ?? '0'}`);
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

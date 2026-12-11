import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { insertExpandedCatalogue, planExpandedCatalogue } from './catalog-expansion';
import { expansionTarget, verifyExpansionWrite } from './catalog-expansion-target';
import { inspectExpansionObjects, inspectExpansionPhotos, linkExpansionPhotos } from './catalog-expansion-photos';

const flags = z.array(z.enum(['--apply-local', '--photos'])).max(2);

async function main() {
  const options = new Set(flags.parse(process.argv.slice(2)));
  const apply = options.has('--apply-local');
  const target = expansionTarget();
  if (apply && !target.local) throw new Error('Additive catalogue writes are enabled only for the isolated local target');

  const prisma = new PrismaClient();
  try {
    if (apply) await verifyExpansionWrite(prisma, target);
    const assets = await inspectExpansionPhotos();
    const plan = apply ? await insertExpandedCatalogue(prisma) : await prisma.$transaction(async (db) => {
      await db.$executeRaw`SET TRANSACTION READ ONLY`;
      return planExpandedCatalogue(db);
    });
    printPlan(plan, assets, apply, target.origin);
    if (plan.conflicts.length) { process.exitCode = 1; return; }
    if (options.has('--photos')) {
      const storage = apply ? await linkExpansionPhotos(prisma, target.origin, assets) : await inspectExpansionObjects(target.origin, assets);
      console.log(JSON.stringify({ storage }, null, 2));
      if (apply && (storage['upload-unverified'] || storage['different-content'] || storage.unavailable || storage.invalid)) process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
}

function printPlan(plan: Awaited<ReturnType<typeof planExpandedCatalogue>>, assets: Awaited<ReturnType<typeof inspectExpansionPhotos>>, apply: boolean, origin: string) {
  const applied = apply && plan.conflicts.length === 0;
  console.log(JSON.stringify({
    mode: apply ? 'local-additive-seed' : 'read-only-preflight', host: new URL(origin).host,
    activeBefore: plan.active, activeProjected: Object.values(plan.projected).reduce((sum, value) => sum + value, 0),
    categoriesBefore: plan.totals, categoriesProjected: plan.projected,
    [applied ? 'inserted' : 'planned']: {
      ...plan.insertions,
      inventoryRows: plan.insertions.variants,
      inventoryUnits: plan.pending.reduce((sum, { variants, stockPerSize }) => sum + stockPerSize * variants.length, 0),
    },
    photos: { ready: assets.filter(({ file }) => file === 'ready').length, pending: assets.filter(({ file }) => file !== 'ready').map(({ product, file }) => ({ product: product.id, file })) },
    conflicts: plan.conflicts,
  }, null, 2));
}

void main().catch((error: unknown) => {
  console.error('Catalogue expansion failed', error instanceof Error ? error.name : 'Unknown error');
  process.exitCode = 1;
});

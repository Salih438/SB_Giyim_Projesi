import { requireAdminUser } from '@/lib/auth/admin-guard';
import { prismaAdmin } from '@/lib/db';
import { PrismaProductRepository } from '@/lib/repositories/prisma/product.prisma.repository';
import { ProductService } from '@/lib/services/product.service';
import { ProductTable } from '@/components/admin/product-table';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  await requireAdminUser();

  const productRepo = new PrismaProductRepository(prismaAdmin);
  const productService = new ProductService(productRepo);

  const { items } = await productService.listFiltered({ limit: 100 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-100 tracking-tight">Ürün Kataloğu</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Mağazadaki tüm kıyafet ve giyim ürünlerini yönetin, yeni ürün ekleyin veya arşivleyin.
        </p>
      </div>

      <ProductTable products={items} />
    </div>
  );
}

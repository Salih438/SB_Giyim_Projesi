'use client';

import type { ProductEntity } from '@/lib/repositories/interfaces/types';
import { ProductCard } from './product-card';

interface RelatedProductsProps {
  products: ProductEntity[];
}

export function RelatedProducts({ products }: RelatedProductsProps) {
  if (!products || products.length === 0) return null;

  return (
    <section className="border-t border-stone-brand pt-16 mt-16 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 block mb-1">
            Kombin & Tamamlayıcı Parçalar
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-neutral-950">
            Bunları da Beğenebilirsiniz
          </h2>
        </div>
        <span className="text-xs text-neutral-500 font-medium">
          Aynı koleksiyondan seçilmiş {products.length} özel parça
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}

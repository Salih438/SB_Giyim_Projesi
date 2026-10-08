'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { useWishlist } from '@/lib/hooks/use-wishlist';
import { useCart } from './cart-provider';
import { getWishlistProductsAction } from '@/lib/actions/storefront.wishlist.actions';
import type { ProductEntity } from '@/lib/repositories/interfaces/types';
import { QuickViewModal } from './quick-view-modal';
import { ProductPlaceholder } from './product-placeholder';

export function FavoritesView() {
  const { wishlistIds, toggleWishlist, isLoaded } = useWishlist();
  const { addToCart, openCart } = useCart();
  const [products, setProducts] = useState<ProductEntity[]>([]);
  const [selectedQuickViewProduct, setSelectedQuickViewProduct] = useState<ProductEntity | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);


  useEffect(() => {
    let isMounted = true;

    if (!isLoaded || wishlistIds.length === 0) {
      return;
    }

    startTransition(async () => {
      const res = await getWishlistProductsAction(wishlistIds);
      if (isMounted && res.success) {
        setProducts(res.products);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [wishlistIds, isLoaded]);

  // Derived display products (filtered by active wishlist IDs)
  const activeProducts = products.filter((p) => wishlistIds.includes(p.id));


  const handleQuickAdd = async (product: ProductEntity) => {
    // If product has multiple variants/sizes, open quick view modal for selection
    const inStockVariants = product.variants?.filter(
      (v) => v.inventory && v.inventory.quantity > 0,
    ) ?? [];

    if (inStockVariants.length === 1 && inStockVariants[0]) {
      const v = inStockVariants[0];
      await addToCart(v.id, 1);
      openCart();
    } else {
      setSelectedQuickViewProduct(product);
    }
  };


  const handleConfirmClear = () => {
    wishlistIds.forEach((id) => toggleWishlist(id));
    setIsConfirmingClear(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Breadcrumb & Header */}
      <div className="space-y-4 border-b border-stone-brand pb-6">
        <nav aria-label="breadcrumb" className="text-[11px] font-bold text-neutral-500 uppercase tracking-widest">
          <ol className="flex items-center gap-2">
            <li className="inline-flex items-center">
              <Link href="/" className="hover:text-neutral-950 transition-colors">
                Ana Sayfa
              </Link>
            </li>
            <li aria-hidden="true" className="select-none text-neutral-300">/</li>
            <li className="inline-flex items-center" aria-current="page">
              <span className="text-neutral-950">Favorilerim</span>
            </li>
          </ol>
        </nav>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-neutral-950 tracking-tight">
              Favorilerim
            </h1>
            <p className="text-xs text-neutral-500 mt-1">
              Beğendiğiniz ve daha sonra incelemek istediğiniz parçalar.
            </p>
          </div>

          {activeProducts.length > 0 && (
            <div className="flex items-center gap-4">
              <span className="text-xs font-mono font-bold text-neutral-600">
                {activeProducts.length} ürün
              </span>
              {isConfirmingClear ? (
                <div className="flex items-center gap-2 bg-red-50 border border-red-200/60 rounded-lg px-2.5 py-1 text-xs text-red-700">
                  <span>Tümünü sil?</span>
                  <button
                    type="button"
                    onClick={handleConfirmClear}
                    className="font-bold text-red-800 hover:text-red-950 underline px-1"
                  >
                    Evet, Sil
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsConfirmingClear(false)}
                    className="text-neutral-500 hover:text-neutral-700 px-1"
                  >
                    Vazgeç
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsConfirmingClear(true)}
                  className="text-xs font-medium text-neutral-500 hover:text-red-600 transition-colors"
                >
                  Tümünü Temizle
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Content State */}
      {isPending && activeProducts.length === 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 py-8">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="space-y-3 animate-pulse">
              <div className="aspect-[3/4] bg-sand rounded-2xl" />
              <div className="h-4 bg-sand rounded-md w-3/4" />
              <div className="h-4 bg-sand rounded-md w-1/2" />
            </div>
          ))}
        </div>
      ) : activeProducts.length === 0 ? (
        /* Empty State */
        <div className="bg-cream border border-stone-brand rounded-3xl p-16 text-center space-y-5 max-w-2xl mx-auto my-12 shadow-xs">
          <span className="text-5xl opacity-40 block select-none">♡</span>
          <h3 className="font-serif text-2xl font-bold text-neutral-950">
            Favori Listeniz Henüz Boş
          </h3>
          <p className="text-xs sm:text-sm text-neutral-600 max-w-md mx-auto leading-relaxed">
            Koleksiyonlarımızdaki eşsiz parçaları keşfedin ve kalp simgesine dokunarak favorilerinize ekleyin.
          </p>
          <div className="pt-2">
            <Link
              href="/products"
              className="inline-block px-8 py-3.5 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-md hover:scale-[1.01]"
            >
              Koleksiyonu Keşfet →
            </Link>
          </div>
        </div>
      ) : (
        /* Favorites Grid */
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {activeProducts.map((product) => {

            const primaryImg =
              product.images?.find((img) => img.isPrimary)?.url ||
              product.images?.[0]?.url;

            const formattedPrice = (product.basePrice / 100).toLocaleString('tr-TR', {
              style: 'currency',
              currency: 'TRY',
            });

            return (
              <div
                key={product.id}
                className="group relative flex flex-col bg-white border border-stone-brand rounded-2xl p-3 hover:shadow-lg transition-all duration-300"
              >
                {/* Image Stage */}
                <div className="relative aspect-[3/4] bg-sand rounded-xl overflow-hidden mb-3">
                  <Link href={`/products/${product.id}`} className="w-full h-full block">
                    {primaryImg ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={primaryImg}
                        alt={product.name}
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <ProductPlaceholder iconClassName="w-10 h-10 opacity-40" />
                    )}
                  </Link>

                  {/* Remove from Wishlist Button */}
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    aria-label="Favorilerden Kaldır"
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-red-500 hover:text-red-700 flex items-center justify-center shadow-md transition-all z-10"
                  >
                    ✕
                  </button>
                </div>

                {/* Product Metadata */}
                <div className="flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 block">
                      {product.category?.name ?? 'SB Collection'}
                    </span>
                    <Link
                      href={`/products/${product.id}`}
                      className="font-serif text-sm font-bold text-neutral-900 hover:text-neutral-600 line-clamp-1 mt-0.5"
                    >
                      {product.name}
                    </Link>
                    <div className="font-mono text-sm font-bold text-neutral-950 mt-1">
                      {formattedPrice}
                    </div>
                  </div>

                  {/* Quick Add to Cart Action */}
                  <button
                    type="button"
                    onClick={() => handleQuickAdd(product)}
                    className="w-full py-2.5 px-3 bg-neutral-950 hover:bg-neutral-800 text-white text-[11px] font-bold uppercase tracking-wider rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5"
                  >
                    <span>🛍️</span>
                    <span>Sepete Ekle</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick View Modal */}
      {selectedQuickViewProduct && (
        <QuickViewModal
          product={selectedQuickViewProduct}
          isOpen={true}
          onClose={() => setSelectedQuickViewProduct(null)}
        />
      )}
    </div>
  );
}

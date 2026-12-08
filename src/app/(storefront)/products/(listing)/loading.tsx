export default function ProductsLoading() {
  return (
    <div role="status" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 motion-safe:animate-pulse">
      <span className="sr-only">Ürünler yükleniyor.</span>
      {/* Page header skeleton */}
      <div className="mb-8 space-y-2 border-b border-stone-brand pb-6">
        <div className="h-8 w-48 bg-neutral-200 rounded-lg" />
        <div className="h-4 w-32 bg-neutral-100 rounded" />
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Filter sidebar skeleton */}
        <div className="w-full lg:w-64 shrink-0 space-y-4 bg-cream border border-stone-brand p-6 rounded-2xl">
          <div className="h-5 w-24 bg-neutral-200 rounded" />
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-10 bg-white border border-stone-brand rounded-xl" />
          ))}
        </div>

        {/* Product grid skeleton */}
        <div className="flex-1 grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
          {[...Array(9)].map((_, i) => (
            <div key={i} className="bg-cream border border-stone-brand rounded-xl overflow-hidden">
              <div className="aspect-[3/4] bg-neutral-200" />
              <div className="p-4 space-y-2">
                <div className="h-3 w-3/4 bg-neutral-200 rounded" />
                <div className="h-3 w-1/2 bg-neutral-100 rounded" />
                <div className="h-4 w-1/3 bg-neutral-200 rounded mt-1" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

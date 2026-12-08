export default function AccountLoading() {
  return (
    <div role="status" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 motion-safe:animate-pulse space-y-6">
      <span className="sr-only">Hesap bilgileri yükleniyor.</span>
      {/* Page header */}
      <div className="h-8 w-48 bg-neutral-200 rounded-lg border-b border-stone-brand pb-6" />

      {/* Order card skeletons */}
      {[...Array(3)].map((_, i) => (
        <div
          key={i}
          className="bg-cream border border-stone-brand rounded-3xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="h-4 w-40 bg-neutral-200 rounded" />
            <div className="h-6 w-24 bg-neutral-100 rounded-full" />
          </div>
          <div className="h-3 w-32 bg-neutral-100 rounded" />
          <div className="border-t border-stone-brand pt-4 flex justify-between">
            <div className="h-4 w-28 bg-neutral-200 rounded" />
            <div className="h-4 w-20 bg-neutral-100 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

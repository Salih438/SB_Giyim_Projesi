/**
 * Admin panel loading skeleton.
 * Shown while admin page data (products, orders, inventory tables) loads.
 */
export default function AdminLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Page title skeleton */}
      <div className="flex items-center justify-between">
        <div className="h-7 w-48 bg-zinc-800 rounded-lg" />
        <div className="h-9 w-32 bg-zinc-800/60 rounded-xl" />
      </div>

      {/* Stats row skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-zinc-900 border border-zinc-800/60 rounded-2xl p-5 space-y-3">
            <div className="h-4 w-24 bg-zinc-800 rounded" />
            <div className="h-7 w-16 bg-zinc-800/60 rounded" />
          </div>
        ))}
      </div>

      {/* Table skeleton */}
      <div className="bg-zinc-900 border border-zinc-800/60 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-zinc-800/60">
          <div className="h-5 w-36 bg-zinc-800 rounded" />
        </div>
        <div className="divide-y divide-zinc-800/40">
          {[...Array(7)].map((_, i) => (
            <div key={i} className="px-5 py-4 flex items-center gap-4">
              <div className="h-4 w-8 bg-zinc-800/40 rounded" />
              <div className="h-4 flex-1 bg-zinc-800/60 rounded" />
              <div className="h-4 w-24 bg-zinc-800/40 rounded" />
              <div className="h-6 w-20 bg-zinc-800 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

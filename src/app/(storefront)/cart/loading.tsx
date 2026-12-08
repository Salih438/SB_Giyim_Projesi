export default function StorefrontLoading() {
  return (
    <div role="status" className="flex-1 min-h-[60vh] flex items-center justify-center bg-white">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-8 h-8">
          <div className="absolute inset-0 rounded-full border-2 border-stone-brand" />
          <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-neutral-900 motion-safe:animate-spin" />
        </div>
        <span className="text-[11px] text-neutral-400 font-bold tracking-[0.25em] uppercase">
          Yükleniyor...
        </span>
      </div>
    </div>
  );
}

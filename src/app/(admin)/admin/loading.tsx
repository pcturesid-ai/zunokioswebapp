export default function AdminLoading() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-28 rounded-3xl bg-slate-200/80" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-2xl bg-white p-4 shadow-xs">
            <div className="h-3 w-20 rounded bg-slate-200" />
            <div className="mt-3 h-6 w-28 rounded bg-slate-200" />
          </div>
        ))}
      </div>
      <div className="h-56 rounded-2xl bg-white p-4 shadow-xs" />
    </div>
  );
}

export default function DashboardLoading() {
  return (
    <div className="animate-pulse pb-24">
      {/* Skeleton Blue Header */}
      <div className="bg-gradient-to-br from-[#0059AD] to-[#004182] px-4 pb-16 pt-5 md:rounded-3xl md:px-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-white/25" />
            <div className="space-y-2">
              <div className="h-3 w-28 rounded-full bg-white/25" />
              <div className="h-4 w-36 rounded-full bg-white/35" />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="h-10 w-10 rounded-xl bg-white/20" />
            <div className="h-10 w-10 rounded-xl bg-[#FFC107]/40" />
          </div>
        </div>
      </div>

      {/* Skeleton Floating Card & List */}
      <div className="mx-4 -mt-11 space-y-4 md:mx-0">
        <div className="rounded-2xl bg-white p-4 shadow-md shadow-slate-200/70">
          <div className="grid grid-cols-2 gap-4 pb-4">
            <div className="space-y-2">
              <div className="h-3 w-20 rounded-full bg-slate-200" />
              <div className="h-6 w-28 rounded-lg bg-slate-200" />
            </div>
            <div className="space-y-2">
              <div className="h-3 w-20 rounded-full bg-slate-200" />
              <div className="h-6 w-24 rounded-lg bg-slate-200" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 border-t border-slate-100 pt-3">
            <div className="h-7 rounded-xl bg-slate-100" />
            <div className="h-7 rounded-xl bg-slate-100" />
            <div className="h-7 rounded-xl bg-slate-100" />
          </div>
        </div>

        <div className="rounded-2xl bg-white p-4 shadow-xs">
          <div className="mb-4 h-4 w-32 rounded-full bg-slate-200" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-2">
                <div className="h-14 w-14 rounded-full bg-slate-100" />
                <div className="h-2.5 w-12 rounded-full bg-slate-100" />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 rounded-2xl bg-white p-4 shadow-xs">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between py-2">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-slate-100" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-32 rounded-full bg-slate-200" />
                  <div className="h-2.5 w-20 rounded-full bg-slate-100" />
                </div>
              </div>
              <div className="h-4 w-16 rounded-full bg-slate-200" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

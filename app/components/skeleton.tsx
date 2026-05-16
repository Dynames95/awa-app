function SkeletonCard() {
  return (
    <div className="rounded-xl bg-white border border-slate-100 p-4 shadow-sm animate-pulse">
      <div className="flex justify-between mb-3">
        <div className="h-4 bg-slate-200 rounded w-2/3" />
        <div className="h-5 bg-slate-200 rounded-full w-20" />
      </div>
      <div className="h-3 bg-slate-200 rounded w-1/2 mb-4" />
      <div className="h-8 bg-slate-200 rounded w-1/3 mb-1" />
      <div className="h-3 bg-slate-200 rounded w-1/4 mb-4" />
      <div className="flex gap-2 mb-4">
        <div className="h-5 bg-slate-200 rounded-full w-16" />
        <div className="h-5 bg-slate-200 rounded-full w-20" />
      </div>
      <div className="flex gap-2">
        <div className="h-10 bg-slate-200 rounded-lg w-28" />
        <div className="h-10 bg-slate-200 rounded-lg flex-1" />
      </div>
    </div>
  )
}

export function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
    </div>
  )
}

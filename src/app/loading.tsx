export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="skeleton mb-6 h-9 w-72 rounded-xl" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl bg-white shadow-card">
            <div className="skeleton aspect-square" />
            <div className="space-y-2 p-4"><div className="skeleton h-4 w-5/6 rounded" /><div className="skeleton h-5 w-1/3 rounded" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

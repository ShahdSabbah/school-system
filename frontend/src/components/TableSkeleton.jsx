// هيكل تحميل نابض للجداول بدلاً من النص التقليدي
export function TableSkeleton({ rows = 5, columns = 5 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <tr key={rowIdx} className="animate-pulse">
          {Array.from({ length: columns }).map((__, colIdx) => (
            <td key={colIdx} className="px-5 py-4">
              <div
                className={`h-3.5 rounded-full bg-cream-dark ${
                  colIdx === 0 ? 'w-32' : colIdx === columns - 1 ? 'w-16 ml-auto' : 'w-20'
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

// هيكل تحميل نابض لبطاقات الإحصائيات
export function CardsSkeleton({ count = 6 }) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-xl border border-cream-dark p-5 animate-pulse flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-cream-dark shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-24 rounded bg-cream-dark" />
            <div className="h-6 w-16 rounded bg-cream-dark" />
            <div className="h-2.5 w-20 rounded bg-cream-dark" />
          </div>
        </div>
      ))}
    </div>
  );
}

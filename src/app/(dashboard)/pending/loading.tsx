export default function PendingLoading() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-6 w-40 bg-gray-200 rounded-lg" />
          <div className="h-3.5 w-24 bg-gray-100 rounded" />
        </div>
        <div className="w-10 h-10 rounded-full bg-gray-200" />
      </div>

      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
            <div className="p-5 space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-gray-200" />
                <div className="h-4 w-28 bg-gray-200 rounded" />
              </div>
              <div className="h-3 w-20 bg-gray-100 rounded ml-9" />
              <div className="flex gap-2 flex-wrap ml-9">
                {[...Array(4)].map((_, j) => (
                  <div key={j} className="h-6 w-16 bg-gray-100 rounded-lg" />
                ))}
              </div>
            </div>
            <div className="border-t border-gray-100 px-5 py-3 bg-gray-50 flex justify-end">
              <div className="h-8 w-24 bg-gray-200 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

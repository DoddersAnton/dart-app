import { Skeleton } from "@/components/ui/skeleton";

export default function FixtureLoading() {
  return (
    <div className="w-full px-4 mx-auto max-w-4xl mt-24 space-y-6" aria-busy="true" aria-label="Loading fixture">
      <Skeleton className="h-4 w-56" />
      <div className="rounded-xl border p-4 space-y-4">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <Skeleton className="h-3 w-40" />
            <Skeleton className="h-7 w-64 max-w-full" />
          </div>
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
        <Skeleton className="h-24 w-full rounded-lg" />
        <div className="grid gap-2 sm:grid-cols-2">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
      <div className="rounded-xl border p-4 space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-8 w-24" />
        </div>
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-lg" />
        ))}
      </div>
    </div>
  );
}

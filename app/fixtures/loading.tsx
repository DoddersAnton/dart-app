import { Skeleton } from "@/components/ui/skeleton";

export default function FixturesLoading() {
  return (
    <div className="w-full px-2 mx-auto lg:w-[80%] mt-24" aria-busy="true" aria-label="Loading fixtures">
      <div className="w-full lg:w-[50%] mx-auto space-y-4">
        <Skeleton className="h-9 w-40" />
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-9 w-[180px]" />
        </div>
        <Skeleton className="h-9 w-full" />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-44" />
              <Skeleton className="h-7 w-16" />
            </div>
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}

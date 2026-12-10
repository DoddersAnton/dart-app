import { Skeleton } from "@/components/ui/skeleton";

export default function TournamentLoading() {
  return (
    <div className="mx-auto mt-24 w-full space-y-6 px-2 lg:w-[94%]" aria-busy="true" aria-label="Loading tournament">
      <Skeleton className="h-4 w-56" />
      <div className="space-y-2">
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="h-2 w-full" />
      <Skeleton className="h-9 w-64" />
      <div className="flex gap-6 overflow-hidden">
        {Array.from({ length: 4 }).map((_, c) => (
          <div key={c} className="w-44 shrink-0 space-y-6">
            {Array.from({ length: 4 >> Math.min(c, 2) }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

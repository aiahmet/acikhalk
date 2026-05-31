import { Skeleton, SkeletonCard } from "@/components/ui/skeleton";

export default function EvalsLoading() {
  return (
    <section className="space-y-5">
      <div className="glass-panel rounded-2xl p-5">
        <Skeleton className="mb-2 h-7 w-48" />
        <Skeleton className="h-4 w-80" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SkeletonCard className="p-5">
          <Skeleton className="mb-4 h-5 w-28" />
          <Skeleton className="mb-3 h-10 w-36 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-3 w-3/5" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-2/5" />
          </div>
        </SkeletonCard>
        <SkeletonCard className="p-5">
          <Skeleton className="mb-4 h-5 w-36" />
          <div className="space-y-2">
            <Skeleton className="mb-1 h-5 w-16 rounded-lg" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="mb-1 mt-3 h-5 w-16 rounded-lg" />
            <Skeleton className="h-3 w-full" />
          </div>
        </SkeletonCard>
      </div>

      <SkeletonCard className="p-5">
        <Skeleton className="mb-4 h-5 w-40" />
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <article key={i} className="rounded-xl border border-border p-3">
              <Skeleton className="mb-1 h-4 w-1/3" />
              <Skeleton className="h-3 w-2/3" />
            </article>
          ))}
        </div>
      </SkeletonCard>
    </section>
  );
}

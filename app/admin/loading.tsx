import { Skeleton, SkeletonCard, SkeletonAdminItem, SkeletonMetricCard } from "@/components/ui/skeleton";

export default function AdminLoading() {
  return (
    <section className="space-y-5">
      <div className="glass-panel rounded-2xl p-5">
        <Skeleton className="mb-2 h-7 w-72" />
        <Skeleton className="h-4 w-96" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SkeletonCard className="p-5">
          <Skeleton className="mb-4 h-5 w-36" />
          <Skeleton className="mb-3 h-10 w-full" />
          <Skeleton className="mb-3 h-10 w-full" />
          <Skeleton className="mb-3 h-10 w-full" />
          <Skeleton className="h-10 w-32 rounded-xl" />
        </SkeletonCard>
        <SkeletonCard className="p-5">
          <Skeleton className="mb-4 h-5 w-40" />
          <Skeleton className="mb-3 h-5 w-24 rounded-lg" />
          <Skeleton className="mb-3 h-10 w-full" />
          <Skeleton className="mb-3 h-10 w-full" />
          <Skeleton className="mb-3 h-10 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="mt-3 h-10 w-48 rounded-xl" />
        </SkeletonCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SkeletonMetricCard />
        <SkeletonMetricCard />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SkeletonCard className="p-5">
          <Skeleton className="mb-4 h-5 w-24" />
          <div className="space-y-3">
            <SkeletonAdminItem />
            <SkeletonAdminItem />
          </div>
        </SkeletonCard>
        <SkeletonCard className="p-5">
          <Skeleton className="mb-4 h-5 w-40" />
          <Skeleton className="mb-3 h-10 w-48 rounded-xl" />
          <div className="space-y-2">
            <SkeletonAdminItem />
            <SkeletonAdminItem />
          </div>
        </SkeletonCard>
      </div>

      <SkeletonCard className="p-5">
        <Skeleton className="mb-4 h-5 w-56" />
        <div className="mb-4 flex gap-2">
          <Skeleton className="h-7 w-16 rounded-lg" />
          <Skeleton className="h-7 w-16 rounded-lg" />
          <Skeleton className="h-7 w-16 rounded-lg" />
          <Skeleton className="h-7 w-20 rounded-lg" />
        </div>
        <div className="space-y-3">
          <SkeletonAdminItem />
          <SkeletonAdminItem />
          <SkeletonAdminItem />
        </div>
      </SkeletonCard>

      <div className="grid gap-4 lg:grid-cols-2">
        <SkeletonCard className="p-5">
          <Skeleton className="mb-4 h-5 w-48" />
          <Skeleton className="mb-3 h-10 w-full" />
          <Skeleton className="mb-3 h-10 w-full" />
          <Skeleton className="h-10 w-40 rounded-xl" />
        </SkeletonCard>
        <SkeletonCard className="p-5">
          <Skeleton className="mb-4 h-5 w-24" />
          <Skeleton className="mb-3 h-10 w-32 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-3 w-3/5" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-2/5" />
          </div>
        </SkeletonCard>
      </div>

      <SkeletonCard className="p-5">
        <Skeleton className="mb-4 h-5 w-40" />
        <div className="space-y-2">
          <SkeletonAdminItem />
          <SkeletonAdminItem />
        </div>
      </SkeletonCard>
    </section>
  );
}

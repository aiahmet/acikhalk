import { Skeleton, SkeletonCard } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <section className="space-y-10 py-10">
      <div className="glass-panel rounded-2xl p-8 sm:p-12">
        <Skeleton className="mb-4 h-3 w-48" />
        <Skeleton className="mb-6 h-10 w-full max-w-2xl" />
        <Skeleton className="mb-8 h-5 w-96" />
        <div className="flex gap-3">
          <Skeleton className="h-12 w-36 rounded-xl" />
          <Skeleton className="h-12 w-36 rounded-xl" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </section>
  );
}

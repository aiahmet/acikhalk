import { Skeleton, SkeletonCard, SkeletonChatItem } from "@/components/ui/skeleton";

export default function ChatLoading() {
  return (
    <section className="grid gap-5 lg:grid-cols-[1.1fr,0.9fr]">
      <div className="space-y-4">
        <SkeletonCard className="p-5">
          <Skeleton className="mb-4 h-5 w-24" />
          <Skeleton className="mb-3 h-24 w-full" />
          <div className="mb-3 flex items-center gap-5">
            <Skeleton className="h-5 w-28 rounded-lg" />
            <Skeleton className="h-5 w-32 rounded-lg" />
          </div>
          <Skeleton className="h-10 w-36 rounded-xl" />
        </SkeletonCard>
        <SkeletonCard className="border-dashed border-border p-6">
          <Skeleton className="h-4 w-3/5" />
        </SkeletonCard>
      </div>
      <div className="space-y-4">
        <SkeletonCard className="p-5">
          <Skeleton className="mb-4 h-5 w-32" />
          <div className="space-y-3">
            <SkeletonChatItem />
            <SkeletonChatItem />
            <SkeletonChatItem />
          </div>
        </SkeletonCard>
      </div>
    </section>
  );
}

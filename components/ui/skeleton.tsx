import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
  /** Renders as an inline span instead of a block div */
  inline?: boolean;
}

export function Skeleton({ className, inline }: SkeletonProps) {
  const Component = inline ? "span" : "div";
  return (
    <Component
      aria-hidden="true"
      className={cn(
        "animate-pulse rounded-xl bg-muted",
        inline ? "inline-block" : "block",
        className
      )}
    />
  );
}

/** A card-shaped skeleton for content panels. Accepts children to wrap custom skeleton layouts. */
export function SkeletonCard({ className, children }: { className?: string; children?: React.ReactNode }) {
  if (children) {
    return (
      <div className={cn("rounded-2xl border border-border bg-card p-5", className)}>
        {children}
      </div>
    );
  }
  return (
    <div className={cn("rounded-2xl border border-border bg-card p-5", className)}>
      <Skeleton className="mb-3 h-4 w-1/3" />
      <Skeleton className="mb-2 h-3 w-2/3" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  );
}

/** A skeleton row matching the chat history card shape */
export function SkeletonChatItem() {
  return (
    <article className="rounded-xl border border-border bg-card p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <Skeleton className="h-5 w-16 rounded-lg" />
        <Skeleton className="h-3 w-24" inline />
      </div>
      <Skeleton className="mb-2 h-4 w-4/5" />
      <Skeleton className="h-3 w-full" />
    </article>
  );
}

/** A skeleton row matching the admin document/article card shape */
export function SkeletonAdminItem() {
  return (
    <article className="rounded-xl border border-border p-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-3 w-2/5" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-5 w-16 rounded-lg" />
          <Skeleton className="h-5 w-16 rounded-lg" />
          <Skeleton className="h-8 w-20 rounded-xl" />
        </div>
      </div>
      <div className="mt-2 flex gap-2">
        <Skeleton className="h-7 w-14 rounded-lg" />
        <Skeleton className="h-7 w-20 rounded-lg" />
        <Skeleton className="h-7 w-16 rounded-lg" />
        <Skeleton className="h-7 w-20 rounded-lg" />
        <Skeleton className="h-7 w-18 rounded-lg" />
      </div>
    </article>
  );
}

/** A skeleton for the observability / privacy config cards */
export function SkeletonMetricCard() {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <Skeleton className="mb-4 h-5 w-2/5" />
      <div className="grid gap-2">
        <Skeleton className="h-3 w-3/5" />
        <Skeleton className="h-3 w-2/5" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-3/5" />
      </div>
    </div>
  );
}

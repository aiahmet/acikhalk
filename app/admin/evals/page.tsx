import { EvalsWorkspace } from "@/components/admin/evals-workspace";

export default function AdminEvalsPage() {
  if (!process.env.NEXT_PUBLIC_CONVEX_URL || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-sm text-foreground/75">
        Eval dashboard için `NEXT_PUBLIC_CONVEX_URL` ve Clerk ortam değişkenlerini doldurun.
      </div>
    );
  }

  return <EvalsWorkspace />;
}


import { AdminWorkspace } from "@/components/admin/admin-workspace";

export default function AdminPage() {
  if (!process.env.NEXT_PUBLIC_CONVEX_URL || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-sm text-foreground/75">
        Admin panelini kullanmak için `NEXT_PUBLIC_CONVEX_URL` ve Clerk ortam değişkenlerini doldurun.
      </div>
    );
  }
  return <AdminWorkspace />;
}

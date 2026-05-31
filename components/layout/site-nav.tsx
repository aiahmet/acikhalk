"use client";

import Link from "next/link";
import { Show, SignInButton, UserButton } from "@clerk/nextjs";

export function SiteNav() {
  const hasClerk = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

  return (
    <header className="border-b border-border/80 bg-card/85 backdrop-blur-sm">
      <div className="container-shell flex h-16 items-center justify-between">
        <Link href="/" className="font-display text-xl font-bold tracking-tight">
          AçıkHak
        </Link>
        <nav className="flex items-center gap-3">
          <Link href="/chat" className="rounded-lg px-3 py-2 text-sm font-semibold hover:bg-muted">
            Sohbet
          </Link>
          <Link href="/admin" className="rounded-lg px-3 py-2 text-sm font-semibold hover:bg-muted">
            Admin
          </Link>
          <Link href="/admin/evals" className="rounded-lg px-3 py-2 text-sm font-semibold hover:bg-muted">
            Evals
          </Link>
          {hasClerk ? (
            <>
              <Show when="signed-out">
                <SignInButton mode="modal">
                  <button className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accentForeground">Giriş Yap</button>
                </SignInButton>
              </Show>
              <Show when="signed-in">
                <UserButton />
              </Show>
            </>
          ) : (
            <span className="rounded-lg border border-border px-3 py-2 text-xs text-foreground/70">Auth env bekleniyor</span>
          )}
        </nav>
      </div>
    </header>
  );
}

"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Defers rendering of its children until after the component has mounted on the
 * client. Use this to wrap simulations that generate random data in their initial
 * state — otherwise the server and client produce different data and React throws
 * a hydration mismatch. (Deterministic sims don't need this and can server-render.)
 */
export default function ClientOnly({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div className="my-6 grid h-[360px] place-items-center rounded-2xl border border-border bg-card text-sm text-muted">
        Loading interactive…
      </div>
    );
  }
  return <>{children}</>;
}

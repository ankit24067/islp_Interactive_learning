import Link from "next/link";
import type { ReactNode } from "react";
import type { ChapterMeta } from "@/content/chapters/registry";

export default function ChapterShell({
  chapter,
  children,
}: {
  chapter: ChapterMeta;
  children: ReactNode;
}) {
  return (
    <article className="mx-auto max-w-3xl px-5 py-10">
      <div className="mb-6">
        <Link href="/#chapters" className="text-sm text-muted hover:text-foreground">
          ← All chapters
        </Link>
        <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-primary">
          Chapter {chapter.number}
        </p>
      </div>
      <div className="lesson">{children}</div>
    </article>
  );
}

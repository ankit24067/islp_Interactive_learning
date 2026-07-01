import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { chapters, getChapter } from "@/content/chapters/registry";
import ChapterShell from "@/components/layout/ChapterShell";

export function generateStaticParams() {
  return chapters.filter((c) => c.status === "available").map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const ch = getChapter(slug);
  if (!ch) return {};
  return { title: `${ch.number}. ${ch.title} — ISLP Interactive` };
}

export default async function ChapterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const ch = getChapter(slug);
  if (!ch || !ch.load) notFound();

  const { default: Lesson } = await ch.load();

  return (
    <ChapterShell chapter={ch}>
      <Lesson />
    </ChapterShell>
  );
}

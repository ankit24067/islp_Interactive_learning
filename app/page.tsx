import Link from "next/link";
import { chapters } from "@/content/chapters/registry";

export default function Home() {
  const sorted = [...chapters].sort((a, b) => a.number - b.number);

  return (
    <div className="mx-auto max-w-6xl px-5">
      {/* hero */}
      <section className="py-20 text-center sm:py-28">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          An Introduction to Statistical Learning · Python
        </p>
        <h1 className="mx-auto max-w-3xl font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
          See statistical learning,
          <br />
          don&apos;t just read it.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg text-muted">
          An interactive, Seeing&nbsp;Theory–style companion to <em>ISLP</em>. Drag
          the data, turn the knobs, and watch the models respond in real time.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            href="/chapters/linear-regression"
            className="rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-fg transition-transform hover:-translate-y-0.5"
          >
            Start with Linear Regression →
          </Link>
          <a
            href="#chapters"
            className="rounded-full border border-border px-6 py-3 text-sm font-medium transition-colors hover:bg-card"
          >
            Browse chapters
          </a>
        </div>
      </section>

      {/* chapter grid */}
      <section id="chapters" className="scroll-mt-20 pb-24">
        <h2 className="mb-6 font-serif text-2xl font-semibold">Learning modules</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((c) => {
            const available = c.status === "available";
            const card = (
              <div
                className={`group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-all ${
                  available ? "hover:-translate-y-1 hover:border-primary" : "opacity-60"
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-card-2 font-mono text-sm font-semibold text-primary">
                    {c.number}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      available ? "bg-viz-good/15 text-viz-good" : "bg-card-2 text-muted"
                    }`}
                  >
                    {available ? "Live" : "Soon"}
                  </span>
                </div>
                <h3 className="font-semibold">{c.title}</h3>
                <p className="mt-1.5 text-sm text-muted">{c.summary}</p>
              </div>
            );
            return available ? (
              <Link key={c.slug} href={`/chapters/${c.slug}`}>
                {card}
              </Link>
            ) : (
              <div key={c.slug}>{card}</div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

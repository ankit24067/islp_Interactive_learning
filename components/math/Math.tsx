"use client";

import katex from "katex";
import { useMemo } from "react";

/** Inline LaTeX for use inside interactive React components. */
export function MathInline({ children }: { children: string }) {
  const html = useMemo(
    () => katex.renderToString(children, { throwOnError: false }),
    [children],
  );
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Display (block) LaTeX for use inside interactive React components. */
export function MathBlock({ children }: { children: string }) {
  const html = useMemo(
    () =>
      katex.renderToString(children, { throwOnError: false, displayMode: true }),
    [children],
  );
  return (
    <div
      className="my-1 overflow-x-auto"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

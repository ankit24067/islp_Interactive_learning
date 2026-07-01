import type { MDXComponents } from "mdx/types";

/**
 * Required by @next/mdx in the App Router. Anything returned here is made
 * available to every .mdx file globally. We keep prose styling in CSS
 * (the `.lesson` container in globals.css) and only override where useful.
 */
export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    ...components,
  };
}

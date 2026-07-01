import type { NextConfig } from "next";
import createMDX from "@next/mdx";

const nextConfig: NextConfig = {
  // Let .mdx files act as pages/content alongside ts/tsx
  pageExtensions: ["ts", "tsx", "js", "jsx", "md", "mdx"],
};

const withMDX = createMDX({
  options: {
    // NOTE: with Turbopack, remark/rehype plugins must be passed as
    // serialisable strings (not imported functions).
    remarkPlugins: [["remark-gfm", {}], ["remark-math", {}]],
    rehypePlugins: [["rehype-katex", {}]],
  },
});

export default withMDX(nextConfig);

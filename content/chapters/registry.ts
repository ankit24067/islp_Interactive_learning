import type { ComponentType } from "react";

export interface ChapterMeta {
  slug: string;
  number: number;
  title: string;
  summary: string;
  status: "available" | "planned";
  /** Lazy MDX loader — only present for built chapters (enables per-chapter code-split). */
  load?: () => Promise<{ default: ComponentType }>;
}

/**
 * The single source of truth for chapters. Adding a module = adding an MDX
 * folder + one entry here. The landing grid and chapter routes both read this.
 */
export const chapters: ChapterMeta[] = [
  { slug: "introduction", number: 1, title: "Introduction", summary: "What statistical learning is, the notation, and the datasets used throughout the book.", status: "planned" },
  {
    slug: "statistical-learning",
    number: 2,
    title: "Statistical Learning",
    summary: "Training vs. test error, the bias–variance tradeoff, and the Bayes/KNN classifier — all interactive.",
    status: "available",
    load: () => import("./02-statistical-learning/index.mdx"),
  },
  {
    slug: "linear-regression",
    number: 3,
    title: "Linear Regression",
    summary:
      "Fit a line by minimizing squared error. Drag data, watch the least-squares line and RSS respond in real time.",
    status: "available",
    load: () => import("./03-linear-regression/index.mdx"),
  },
  {
    slug: "classification",
    number: 4,
    title: "Classification",
    summary: "Logistic regression, LDA/QDA, naive Bayes, and KNN — with the Default data and live decision boundaries.",
    status: "available",
    load: () => import("./04-classification/index.mdx"),
  },
  { slug: "resampling", number: 5, title: "Resampling Methods", summary: "Cross-validation and the bootstrap, animated.", status: "planned" },
  { slug: "regularization", number: 6, title: "Linear Model Selection & Regularization", summary: "Subset selection, ridge, and lasso shrinkage paths.", status: "planned" },
  { slug: "beyond-linearity", number: 7, title: "Moving Beyond Linearity", summary: "Polynomials, splines, local regression, and GAMs.", status: "planned" },
  { slug: "trees", number: 8, title: "Tree-Based Methods", summary: "Decision trees, bagging, random forests, and boosting.", status: "planned" },
  { slug: "svm", number: 9, title: "Support Vector Machines", summary: "Maximal margins and kernels — explored in 3D.", status: "planned" },
  { slug: "deep-learning", number: 10, title: "Deep Learning", summary: "Neural networks, from a single neuron to CNNs, built up visually.", status: "planned" },
  { slug: "survival", number: 11, title: "Survival Analysis & Censored Data", summary: "Survival curves, censoring, and the hazard function.", status: "planned" },
  { slug: "unsupervised", number: 12, title: "Unsupervised Learning", summary: "PCA and clustering you can rotate and explore.", status: "planned" },
  { slug: "multiple-testing", number: 13, title: "Multiple Testing", summary: "p-values, family-wise error, and the false discovery rate.", status: "planned" },
];

export function getChapter(slug: string): ChapterMeta | undefined {
  return chapters.find((c) => c.slug === slug);
}

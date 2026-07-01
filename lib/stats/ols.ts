/**
 * Simple ordinary-least-squares for one predictor.
 * Kept deliberately hand-rolled (no library) so each step is visible/teachable.
 */

export interface Point {
  id: number;
  x: number;
  y: number;
}

export interface OLSFit {
  slope: number;
  intercept: number;
  /** residual sum of squares against the fitted line */
  rss: number;
  /** coefficient of determination R^2 */
  r2: number;
  predict: (x: number) => number;
}

/** Fit y = intercept + slope * x by minimising the sum of squared residuals. */
export function fitOLS(points: Point[]): OLSFit {
  const n = points.length;
  if (n < 2) {
    return { slope: 0, intercept: 0, rss: 0, r2: 0, predict: () => 0 };
  }

  const meanX = points.reduce((s, p) => s + p.x, 0) / n;
  const meanY = points.reduce((s, p) => s + p.y, 0) / n;

  let sxx = 0;
  let sxy = 0;
  for (const p of points) {
    sxx += (p.x - meanX) ** 2;
    sxy += (p.x - meanX) * (p.y - meanY);
  }

  const slope = sxx === 0 ? 0 : sxy / sxx;
  const intercept = meanY - slope * meanX;
  const predict = (x: number) => intercept + slope * x;

  const rss = residualSumOfSquares(points, slope, intercept);
  const tss = points.reduce((s, p) => s + (p.y - meanY) ** 2, 0);
  const r2 = tss === 0 ? 0 : 1 - rss / tss;

  return { slope, intercept, rss, r2, predict };
}

/** RSS of an arbitrary line (used to compare a user's line to the optimum). */
export function residualSumOfSquares(
  points: Point[],
  slope: number,
  intercept: number,
): number {
  return points.reduce(
    (s, p) => s + (p.y - (intercept + slope * p.x)) ** 2,
    0,
  );
}

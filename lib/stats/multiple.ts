import { lstsq } from "./linalg";

export interface Point3 {
  id: number;
  x1: number;
  x2: number;
  y: number;
}

export interface PlaneFit {
  b0: number;
  b1: number;
  b2: number;
  r2: number;
  predict: (x1: number, x2: number) => number;
}

/** Fit y = b0 + b1·x1 + b2·x2 by least squares (the multiple-regression plane). */
export function fitPlane(pts: Point3[]): PlaneFit {
  if (pts.length < 3) {
    return { b0: 0, b1: 0, b2: 0, r2: 0, predict: () => 0 };
  }
  const X = pts.map((p) => [1, p.x1, p.x2]);
  const y = pts.map((p) => p.y);
  const [b0, b1, b2] = lstsq(X, y);

  const meanY = y.reduce((s, v) => s + v, 0) / y.length;
  let rss = 0;
  let tss = 0;
  for (const p of pts) {
    rss += (p.y - (b0 + b1 * p.x1 + b2 * p.x2)) ** 2;
    tss += (p.y - meanY) ** 2;
  }
  return { b0, b1, b2, r2: tss === 0 ? 0 : 1 - rss / tss, predict: (a, b) => b0 + b1 * a + b2 * b };
}

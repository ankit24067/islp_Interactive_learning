/**
 * Hand-rolled classifiers for the Classification chapter: logistic regression
 * (1-D and 2-D, fit by gradient descent), and the two generative models LDA
 * and QDA. Kept dependency-free and deliberately transparent.
 */

export interface CPoint {
  x1: number;
  x2: number;
  label: 0 | 1;
}

// ---- 2×2 matrix helpers (row-major a,b,c,d) ----
type Mat2 = [number, number, number, number];
const det2 = (m: Mat2) => m[0] * m[3] - m[1] * m[2];
const inv2 = (m: Mat2): Mat2 => {
  const d = det2(m) || 1e-9;
  return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d];
};

function classMean(pts: CPoint[]): [number, number] {
  const n = pts.length || 1;
  let a = 0;
  let b = 0;
  for (const p of pts) {
    a += p.x1;
    b += p.x2;
  }
  return [a / n, b / n];
}

function classCov(pts: CPoint[], m: [number, number]): Mat2 {
  const n = Math.max(pts.length - 1, 1);
  let a = 0;
  let b = 0;
  let c = 0;
  for (const p of pts) {
    const dx = p.x1 - m[0];
    const dy = p.x2 - m[1];
    a += dx * dx;
    b += dx * dy;
    c += dy * dy;
  }
  return [a / n, b / n, b / n, c / n];
}

export interface Classifier {
  classify: (x1: number, x2: number) => 0 | 1;
}

/** Linear Discriminant Analysis — Gaussian classes sharing one covariance ⇒ linear boundary. */
export function fitLDA(pts: CPoint[]): Classifier {
  const c0 = pts.filter((p) => p.label === 0);
  const c1 = pts.filter((p) => p.label === 1);
  const m0 = classMean(c0);
  const m1 = classMean(c1);
  const s0 = classCov(c0, m0);
  const s1 = classCov(c1, m1);
  const n0 = c0.length;
  const n1 = c1.length;
  const N = pts.length;
  const pooled: Mat2 = [0, 1, 2, 3].map(
    (i) => ((n0 - 1) * s0[i] + (n1 - 1) * s1[i]) / Math.max(N - 2, 1),
  ) as Mat2;
  const inv = inv2(pooled);
  const pi0 = n0 / N;
  const pi1 = n1 / N;

  const disc = (m: [number, number], pi: number, x1: number, x2: number) => {
    const sm = [inv[0] * m[0] + inv[1] * m[1], inv[2] * m[0] + inv[3] * m[1]];
    return x1 * sm[0] + x2 * sm[1] - 0.5 * (m[0] * sm[0] + m[1] * sm[1]) + Math.log(pi);
  };
  return { classify: (x1, x2) => (disc(m1, pi1, x1, x2) > disc(m0, pi0, x1, x2) ? 1 : 0) };
}

/** Quadratic Discriminant Analysis — each class its own covariance ⇒ curved boundary. */
export function fitQDA(pts: CPoint[]): Classifier {
  const c0 = pts.filter((p) => p.label === 0);
  const c1 = pts.filter((p) => p.label === 1);
  const m0 = classMean(c0);
  const m1 = classMean(c1);
  const S0 = classCov(c0, m0);
  const S1 = classCov(c1, m1);
  const i0 = inv2(S0);
  const i1 = inv2(S1);
  const ld0 = Math.log(Math.abs(det2(S0)) || 1e-9);
  const ld1 = Math.log(Math.abs(det2(S1)) || 1e-9);
  const pi0 = c0.length / pts.length;
  const pi1 = c1.length / pts.length;

  const disc = (m: [number, number], inv: Mat2, logdet: number, pi: number, x1: number, x2: number) => {
    const dx = x1 - m[0];
    const dy = x2 - m[1];
    const q = dx * (inv[0] * dx + inv[1] * dy) + dy * (inv[2] * dx + inv[3] * dy);
    return -0.5 * q - 0.5 * logdet + Math.log(pi);
  };
  return {
    classify: (x1, x2) =>
      disc(m1, i1, ld1, pi1, x1, x2) > disc(m0, i0, ld0, pi0, x1, x2) ? 1 : 0,
  };
}

/** Logistic regression with two predictors, fit by gradient descent on standardized features. */
export function fitLogistic2D(pts: CPoint[]): Classifier & { prob: (x1: number, x2: number) => number } {
  const n = pts.length;
  const mx1 = pts.reduce((s, p) => s + p.x1, 0) / n;
  const mx2 = pts.reduce((s, p) => s + p.x2, 0) / n;
  const sd1 = Math.sqrt(pts.reduce((s, p) => s + (p.x1 - mx1) ** 2, 0) / n) || 1;
  const sd2 = Math.sqrt(pts.reduce((s, p) => s + (p.x2 - mx2) ** 2, 0) / n) || 1;
  const w = [0, 0, 0];
  const lr = 0.3;
  for (let it = 0; it < 900; it++) {
    const g = [0, 0, 0];
    for (const p of pts) {
      const z1 = (p.x1 - mx1) / sd1;
      const z2 = (p.x2 - mx2) / sd2;
      const s = 1 / (1 + Math.exp(-(w[0] + w[1] * z1 + w[2] * z2)));
      const e = s - p.label;
      g[0] += e;
      g[1] += e * z1;
      g[2] += e * z2;
    }
    w[0] -= (lr * g[0]) / n;
    w[1] -= (lr * g[1]) / n;
    w[2] -= (lr * g[2]) / n;
  }
  const prob = (x1: number, x2: number) =>
    1 / (1 + Math.exp(-(w[0] + w[1] * ((x1 - mx1) / sd1) + w[2] * ((x2 - mx2) / sd2))));
  return { classify: (x1, x2) => (prob(x1, x2) > 0.5 ? 1 : 0), prob };
}

/** Logistic regression with one predictor (for the S-curve / threshold demos). */
export function fitLogistic1D(xs: number[], ys: number[]) {
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mx) ** 2, 0) / n) || 1;
  let w0 = 0;
  let w1 = 0;
  const lr = 0.3;
  for (let it = 0; it < 2000; it++) {
    let g0 = 0;
    let g1 = 0;
    for (let i = 0; i < n; i++) {
      const z = (xs[i] - mx) / sd;
      const s = 1 / (1 + Math.exp(-(w0 + w1 * z)));
      const e = s - ys[i];
      g0 += e;
      g1 += e * z;
    }
    w0 -= (lr * g0) / n;
    w1 -= (lr * g1) / n;
  }
  return {
    prob: (x: number) => 1 / (1 + Math.exp(-(w0 + w1 * ((x - mx) / sd)))),
  };
}

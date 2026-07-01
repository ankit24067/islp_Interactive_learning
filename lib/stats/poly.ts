import { lstsq } from "./linalg";

export interface PolyFit {
  predict: (x: number) => number;
  rss: number;
  r2: number;
  degree: number;
}

/**
 * Fit a degree-`d` polynomial by least squares. x is internally rescaled to
 * [-1, 1] before building the Vandermonde matrix — this keeps the normal
 * equations well-conditioned even at higher degrees.
 */
export function fitPoly(xs: number[], ys: number[], degree: number): PolyFit {
  const n = xs.length;
  const xmin = Math.min(...xs);
  const xmax = Math.max(...xs);
  const span = xmax - xmin || 1;
  const norm = (x: number) => (2 * (x - xmin)) / span - 1;

  const X = xs.map((x) => {
    const t = norm(x);
    const row: number[] = [];
    let pow = 1;
    for (let d = 0; d <= degree; d++) {
      row.push(pow);
      pow *= t;
    }
    return row;
  });

  const coef = lstsq(X, ys);
  const predict = (x: number) => {
    const t = norm(x);
    let s = 0;
    let pow = 1;
    for (let d = 0; d <= degree; d++) {
      s += coef[d] * pow;
      pow *= t;
    }
    return s;
  };

  const meanY = ys.reduce((s, v) => s + v, 0) / n;
  let rss = 0;
  let tss = 0;
  for (let i = 0; i < n; i++) {
    rss += (ys[i] - predict(xs[i])) ** 2;
    tss += (ys[i] - meanY) ** 2;
  }
  return { predict, rss, r2: tss === 0 ? 0 : 1 - rss / tss, degree };
}

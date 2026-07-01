export interface LabeledPoint {
  x1: number;
  x2: number;
  label: 0 | 1;
}

/** Bayes-optimal class probability — class 1 sits above a wavy boundary. */
export function trueProb(x1: number, x2: number): number {
  const boundary = 5 + 1.8 * Math.sin(0.85 * x1);
  // logistic in the signed distance to the boundary
  return 1 / (1 + Math.exp(-(x2 - boundary)));
}

/** The Bayes decision boundary (where trueProb = 0.5): x2 = boundary(x1). */
export function bayesBoundary(x1: number): number {
  return 5 + 1.8 * Math.sin(0.85 * x1);
}

/** Majority-vote KNN classification at a query point. */
export function knnPredict(
  train: LabeledPoint[],
  x1: number,
  x2: number,
  k: number,
): 0 | 1 {
  const dists = train.map((p) => ({
    d: (p.x1 - x1) ** 2 + (p.x2 - x2) ** 2,
    label: p.label,
  }));
  dists.sort((a, b) => a.d - b.d);
  const kk = Math.min(k, dists.length);
  let ones = 0;
  for (let i = 0; i < kk; i++) ones += dists[i].label;
  return ones * 2 > kk ? 1 : 0;
}

/** Misclassification rate of a KNN rule on a set of points. */
export function knnError(train: LabeledPoint[], test: LabeledPoint[], k: number): number {
  let wrong = 0;
  for (const p of test) {
    if (knnPredict(train, p.x1, p.x2, k) !== p.label) wrong++;
  }
  return test.length ? wrong / test.length : 0;
}

import { gaussian, uniform } from "@/lib/stats/random";

export interface XY {
  x: number;
  y: number;
}

/** A smooth non-linear "true" function f on [0, 10] — the signal we try to learn. */
export function trueF(x: number): number {
  return 5 + 2.4 * Math.sin(0.85 * x) - 0.12 * (x - 5);
}

/** Draw a noisy training/test sample from f. */
export function sampleData(n: number, sigma: number): XY[] {
  return Array.from({ length: n }, () => {
    const x = uniform(0.2, 9.8);
    return { x, y: trueF(x) + gaussian() * sigma };
  });
}

/** Evenly spaced x grid over [0, 10] for drawing smooth curves. */
export function xGrid(steps = 160): number[] {
  return Array.from({ length: steps }, (_, i) => (i / (steps - 1)) * 10);
}

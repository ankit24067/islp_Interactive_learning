/** Standard normal sample via Box–Muller. */
export function gaussian(): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Uniform sample in [lo, hi]. */
export function uniform(lo: number, hi: number): number {
  return lo + Math.random() * (hi - lo);
}

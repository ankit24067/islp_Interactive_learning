"use client";

import { useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { fitPoly } from "@/lib/stats/poly";
import { sampleData, trueF, xGrid, type XY } from "@/lib/data/curves";
import { SimFrame, Stat, Range, Ctl } from "@/components/ui/sim";

const PAD = { top: 14, right: 14, bottom: 28, left: 32 };
const S = 320;
const VB_W = PAD.left + S + PAD.right;
const VB_H = PAD.top + S + PAD.bottom;
const K = 40; // ensemble size
const N = 24;
const SIGMA = 0.95;
const MAX_D = 10;
const clampY = (v: number) => Math.max(-5, Math.min(15, v));

export default function BiasVarianceEnsemble() {
  const [sets, setSets] = useState<XY[][]>(() => Array.from({ length: K }, () => sampleData(N, SIGMA)));
  const [degree, setDegree] = useState(1);

  const fits = useMemo(
    () => sets.map((d) => fitPoly(d.map((p) => p.x), d.map((p) => p.y), degree)),
    [sets, degree],
  );

  const gx = useMemo(() => xGrid(70), []);
  const { avg, bias2, variance } = useMemo(() => {
    const avg: number[] = [];
    let b2 = 0;
    let v = 0;
    for (const x of gx) {
      const preds = fits.map((f) => clampY(f.predict(x)));
      const m = preds.reduce((s, p) => s + p, 0) / preds.length;
      const varx = preds.reduce((s, p) => s + (p - m) ** 2, 0) / preds.length;
      avg.push(m);
      b2 += (m - trueF(x)) ** 2;
      v += varx;
    }
    return { avg, bias2: b2 / gx.length, variance: v / gx.length };
  }, [fits, gx]);

  const lx = useMemo(() => scaleLinear().domain([0, 10]).range([PAD.left, PAD.left + S]), []);
  const ly = useMemo(() => scaleLinear().domain([0, 10]).range([PAD.top + S, PAD.top]), []);
  const clamp = (y: number) => Math.max(-2, Math.min(12, y));
  const pathFor = (fn: (x: number) => number) =>
    gx.map((x, i) => `${i ? "L" : "M"}${lx(x).toFixed(1)} ${ly(clamp(fn(x))).toFixed(1)}`).join(" ");
  const avgPath = avg.map((m, i) => `${i ? "L" : "M"}${lx(gx[i]).toFixed(1)} ${ly(clamp(m)).toFixed(1)}`).join(" ");

  const total = bias2 + variance + SIGMA * SIGMA;

  return (
    <SimFrame>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div>
          <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="w-full">
            <rect x={PAD.left} y={PAD.top} width={S} height={S} className="fill-card-2" />
            <clipPath id="bvClip"><rect x={PAD.left} y={PAD.top} width={S} height={S} /></clipPath>
            <g clipPath="url(#bvClip)">
              {fits.map((f, i) => (
                <path key={i} d={pathFor((x) => f.predict(x))} fill="none" className="stroke-viz-line" strokeWidth={1} strokeOpacity={0.18} />
              ))}
              <path d={pathFor(trueF)} fill="none" className="stroke-viz-good" strokeWidth={2.5} strokeDasharray="6 4" />
              <path d={avgPath} fill="none" className="stroke-foreground" strokeWidth={2.5} />
            </g>
          </svg>
          <p className="mt-1 text-center text-xs text-muted">
            {K} models, each fit to a different sample · <span className="text-viz-good">— —</span> true f ·{" "}
            <span className="text-foreground">——</span> average fit
          </p>
        </div>

        <div className="flex flex-col gap-4 text-sm">
          <Range label="flexibility (degree)" value={degree} min={1} max={MAX_D} step={1} onChange={setDegree} fmt={(v) => String(v)} />
          <dl className="grid grid-cols-1 gap-2">
            <Stat label="bias²" value={bias2.toFixed(2)} />
            <Stat label="variance" value={variance.toFixed(2)} />
            <Stat label="expected test MSE" value={total.toFixed(2)} accent />
          </dl>
          <p className="rounded-lg bg-card-2 p-2 text-xs text-muted">
            {degree <= 2
              ? "Low flexibility: all fits agree (low variance) but miss the curve (high bias)."
              : degree >= 8
                ? "High flexibility: the average tracks f (low bias) but individual fits scatter wildly (high variance)."
                : "Middle ground: the bias is mostly gone and the spread is still modest."}
          </p>
          <Ctl onClick={() => setSets(Array.from({ length: K }, () => sampleData(N, SIGMA)))}>new ensemble</Ctl>
        </div>
      </div>
    </SimFrame>
  );
}

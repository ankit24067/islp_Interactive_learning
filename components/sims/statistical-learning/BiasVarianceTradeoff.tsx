"use client";

import { useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { fitPoly } from "@/lib/stats/poly";
import { sampleData, trueF, xGrid } from "@/lib/data/curves";
import { SimFrame, Stat, Range } from "@/components/ui/sim";

const PAD = { top: 16, right: 16, bottom: 32, left: 38 };
const S = 300;
const VB_W = PAD.left + S + PAD.right;
const VB_H = PAD.top + S + PAD.bottom;
const MAX_D = 10;
const R = 60; // datasets per degree
const N = 24;
const clampY = (v: number) => Math.max(-5, Math.min(15, v));

export default function BiasVarianceTradeoff() {
  const [sigma, setSigma] = useState(0.95);

  // Monte-Carlo decomposition swept over flexibility
  const data = useMemo(() => {
    const gx = xGrid(40);
    const sets = Array.from({ length: R }, () => sampleData(N, sigma));
    const bias2: number[] = [];
    const variance: number[] = [];
    const total: number[] = [];
    for (let d = 1; d <= MAX_D; d++) {
      const fits = sets.map((s) => fitPoly(s.map((p) => p.x), s.map((p) => p.y), d));
      let b2 = 0;
      let v = 0;
      for (const x of gx) {
        const preds = fits.map((f) => clampY(f.predict(x)));
        const m = preds.reduce((a, p) => a + p, 0) / preds.length;
        v += preds.reduce((a, p) => a + (p - m) ** 2, 0) / preds.length;
        b2 += (m - trueF(x)) ** 2;
      }
      b2 /= gx.length;
      v /= gx.length;
      bias2.push(b2);
      variance.push(v);
      total.push(b2 + v + sigma * sigma);
    }
    return { bias2, variance, total, irr: sigma * sigma };
  }, [sigma]);

  const bestD = data.total.indexOf(Math.min(...data.total)) + 1;
  const yMax = Math.max(...data.total) * 1.08;

  const x = useMemo(() => scaleLinear().domain([1, MAX_D]).range([PAD.left, PAD.left + S]), []);
  const y = useMemo(() => scaleLinear().domain([0, yMax]).range([PAD.top + S, PAD.top]), [yMax]);
  const path = (arr: number[]) =>
    arr.map((v, i) => `${i ? "L" : "M"}${x(i + 1).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");

  return (
    <SimFrame>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div>
          <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="w-full">
            <rect x={PAD.left} y={PAD.top} width={S} height={S} className="fill-card-2" />
            <line x1={PAD.left} y1={y(data.irr)} x2={PAD.left + S} y2={y(data.irr)} className="stroke-muted" strokeWidth={1} strokeDasharray="2 3" />
            <path d={path(data.bias2)} fill="none" className="stroke-viz-point" strokeWidth={2} />
            <path d={path(data.variance)} fill="none" className="stroke-viz-residual" strokeWidth={2} />
            <path d={path(data.total)} fill="none" className="stroke-viz-line" strokeWidth={2.75} />
            {/* optimum marker */}
            <line x1={x(bestD)} y1={PAD.top} x2={x(bestD)} y2={PAD.top + S} className="stroke-viz-good" strokeWidth={1.5} strokeDasharray="4 3" />
            <text x={x(bestD)} y={PAD.top + 10} textAnchor="middle" className="fill-viz-good" fontSize={9}>sweet spot</text>
            <text x={PAD.left} y={PAD.top + S + 14} className="fill-muted" fontSize={9}>flexibility →</text>
          </svg>
          <p className="mt-1 text-center text-xs text-muted">
            <span className="text-viz-point">——</span> bias² · <span className="text-viz-residual">——</span> variance ·{" "}
            <span className="text-viz-line">——</span> total test MSE · <span className="text-muted">- - irreducible</span>
          </p>
        </div>

        <div className="flex flex-col gap-4 text-sm">
          <Range label="noise σ" value={sigma} min={0.3} max={2} step={0.05} onChange={setSigma} />
          <dl className="grid grid-cols-1 gap-2">
            <Stat label="optimal flexibility" value={String(bestD)} accent />
            <Stat label="irreducible error" value={data.irr.toFixed(2)} />
          </dl>
          <p className="rounded-lg bg-card-2 p-2 text-xs text-muted">
            Total test error = <span className="text-viz-point">bias²</span> +{" "}
            <span className="text-viz-residual">variance</span> + irreducible. Bias falls and variance rises with
            flexibility; the best model sits where their sum bottoms out — and can never beat the irreducible floor.
          </p>
        </div>
      </div>
    </SimFrame>
  );
}

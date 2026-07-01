"use client";

import { useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { fitPoly } from "@/lib/stats/poly";
import { gaussian } from "@/lib/stats/random";
import { SimFrame, Stat, Range, Ctl } from "@/components/ui/sim";

const PAD = { top: 16, right: 16, bottom: 34, left: 38 };
const S = 360;
const VB_W = PAD.left + S + PAD.right;
const VB_H = PAD.top + S + PAD.bottom;

const TRUTH = (x: number) => 5 + 2.6 * Math.sin(x * 0.62);

function makeData(): { x: number; y: number }[] {
  return Array.from({ length: 26 }, (_, i) => {
    const x = 0.3 + (i / 25) * 9.4;
    return { x, y: TRUTH(x) + gaussian() * 0.7 };
  });
}

export default function PolynomialRegression() {
  const [data, setData] = useState(makeData);
  const [degree, setDegree] = useState(1);

  const x = useMemo(() => scaleLinear().domain([0, 10]).range([PAD.left, PAD.left + S]), []);
  const y = useMemo(() => scaleLinear().domain([0, 10]).range([PAD.top + S, PAD.top]), []);

  const xs = data.map((d) => d.x);
  const ys = data.map((d) => d.y);
  const fit = useMemo(() => fitPoly(xs, ys, degree), [data, degree]);

  const path = useMemo(() => {
    const pts = Array.from({ length: 160 }, (_, i) => {
      const xv = (i / 159) * 10;
      return `${i ? "L" : "M"}${x(xv).toFixed(1)} ${y(fit.predict(xv)).toFixed(1)}`;
    });
    return pts.join(" ");
  }, [fit, x, y]);

  const ticks = [0, 2, 4, 6, 8, 10];
  const overfit = degree >= 7;

  return (
    <SimFrame>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div>
          <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="w-full">
            <defs>
              <clipPath id="polyClip">
                <rect x={PAD.left} y={PAD.top} width={S} height={S} />
              </clipPath>
            </defs>
            {ticks.map((t) => (
              <g key={t} className="stroke-viz-grid">
                <line x1={x(t)} y1={PAD.top} x2={x(t)} y2={PAD.top + S} strokeWidth={1} />
                <line x1={PAD.left} y1={y(t)} x2={PAD.left + S} y2={y(t)} strokeWidth={1} />
                <text x={x(t)} y={PAD.top + S + 15} textAnchor="middle" className="fill-muted" fontSize={10}>
                  {t}
                </text>
              </g>
            ))}
            <path d={path} fill="none" className="stroke-viz-line" strokeWidth={2.5} clipPath="url(#polyClip)" />
            {data.map((d, i) => (
              <circle key={i} cx={x(d.x)} cy={y(d.y)} r={4} className="fill-viz-point stroke-card" strokeWidth={1.2} />
            ))}
          </svg>
          <p className="mt-1 text-center text-xs text-muted">
            Fitting <span className="font-mono">ŷ = b₀ + b₁x + b₂x² + … + b₍d₎xᵈ</span>
          </p>
        </div>

        <div className="flex flex-col gap-4 text-sm">
          <Range label="degree d" value={degree} min={1} max={10} step={1} onChange={(v) => setDegree(v)} fmt={(v) => String(v)} />
          <dl className="grid grid-cols-2 gap-2">
            <Stat label="RSS" value={fit.rss.toFixed(2)} />
            <Stat label="R²" value={fit.r2.toFixed(3)} />
          </dl>
          <p className={`rounded-lg p-2 text-xs ${overfit ? "bg-viz-residual/15 text-viz-residual" : "bg-card-2 text-muted"}`}>
            {degree === 1
              ? "A straight line can't bend to the curved truth — RSS stays high."
              : overfit
                ? "Very flexible: RSS keeps dropping, but the curve now chases noise — classic overfitting."
                : "More flexible than a line: the curve bends toward the true signal."}
          </p>
          <Ctl onClick={() => setData(makeData())}>new data</Ctl>
        </div>
      </div>
    </SimFrame>
  );
}

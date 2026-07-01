"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { fitOLS, type Point } from "@/lib/stats/ols";
import { SimFrame, Stat, Ctl } from "@/components/ui/sim";

const PAD = { top: 16, right: 16, bottom: 34, left: 38 };
const S = 360;
const VB_W = PAD.left + S + PAD.right;
const VB_H = PAD.top + S + PAD.bottom;

const BASE: Point[] = [
  { id: 1, x: 1.5, y: 2.2 }, { id: 2, x: 2.3, y: 2.6 }, { id: 3, x: 3.0, y: 3.4 },
  { id: 4, x: 3.8, y: 3.6 }, { id: 5, x: 4.6, y: 4.5 }, { id: 6, x: 5.2, y: 4.7 },
  { id: 7, x: 6.0, y: 5.6 }, { id: 8, x: 6.8, y: 5.9 }, { id: 9, x: 7.5, y: 6.8 },
  { id: 10, x: 8.2, y: 7.0 },
];

export default function LeveragePlayground() {
  const [inf, setInf] = useState({ x: 5, y: 9 });
  const dragging = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);

  const x = useMemo(() => scaleLinear().domain([0, 10]).range([PAD.left, PAD.left + S]), []);
  const y = useMemo(() => scaleLinear().domain([0, 10]).range([PAD.top + S, PAD.top]), []);

  const all = useMemo(() => [...BASE, { id: 99, x: inf.x, y: inf.y }], [inf]);
  const fitAll = useMemo(() => fitOLS(all), [all]);
  const fitBase = useMemo(() => fitOLS(BASE), []);

  const n = all.length;
  const meanX = all.reduce((s, p) => s + p.x, 0) / n;
  const sxx = all.reduce((s, p) => s + (p.x - meanX) ** 2, 0) || 1;
  const h = 1 / n + (inf.x - meanX) ** 2 / sxx;
  const highLev = h > 3 / n;

  const toData = useCallback(
    (cx: number, cy: number) => {
      const svg = svgRef.current;
      if (!svg) return null;
      const r = svg.getBoundingClientRect();
      return {
        x: Math.max(0.2, Math.min(9.8, x.invert(((cx - r.left) / r.width) * VB_W))),
        y: Math.max(0.2, Math.min(9.8, y.invert(((cy - r.top) / r.height) * VB_H))),
      };
    },
    [x, y],
  );

  const onMove = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    const d = toData(e.clientX, e.clientY);
    if (d) setInf(d);
  };

  const seg = (s: number, b: number) => ({ x1: x(0), y1: y(b), x2: x(10), y2: y(b + s * 10) });
  const ticks = [0, 2, 4, 6, 8, 10];

  return (
    <SimFrame>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${VB_W} ${VB_H}`}
            className="w-full touch-none select-none"
            onPointerMove={onMove}
            onPointerUp={() => (dragging.current = false)}
            onPointerLeave={() => (dragging.current = false)}
          >
            {ticks.map((t) => (
              <g key={t} className="stroke-viz-grid">
                <line x1={x(t)} y1={PAD.top} x2={x(t)} y2={PAD.top + S} strokeWidth={1} />
                <line x1={PAD.left} y1={y(t)} x2={PAD.left + S} y2={y(t)} strokeWidth={1} />
                <text x={x(t)} y={PAD.top + S + 15} textAnchor="middle" className="fill-muted" fontSize={10}>
                  {t}
                </text>
              </g>
            ))}
            <line {...seg(fitBase.slope, fitBase.intercept)} className="stroke-muted" strokeWidth={2} strokeDasharray="5 4" />
            <line {...seg(fitAll.slope, fitAll.intercept)} className="stroke-viz-line" strokeWidth={2.5} />
            {BASE.map((p) => (
              <circle key={p.id} cx={x(p.x)} cy={y(p.y)} r={5} className="fill-viz-point stroke-card" strokeWidth={1.5} />
            ))}
            <circle
              cx={x(inf.x)}
              cy={y(inf.y)}
              r={8}
              className="cursor-grab fill-viz-residual stroke-card active:cursor-grabbing"
              strokeWidth={2}
              onPointerDown={(e) => {
                dragging.current = true;
                (e.target as Element).setPointerCapture?.(e.pointerId);
              }}
            />
          </svg>
          <p className="mt-1 text-center text-xs text-muted">
            Drag the amber point. Solid line = fit <em>with</em> it · dashed = fit <em>without</em> it.
          </p>
        </div>

        <div className="flex flex-col gap-3 text-sm">
          <dl className="grid grid-cols-2 gap-2">
            <Stat label="leverage h" value={h.toFixed(3)} accent={highLev} />
            <Stat label="slope shift" value={(fitAll.slope - fitBase.slope).toFixed(2)} />
          </dl>
          <div className="rounded-lg bg-card-2 p-3 text-xs text-muted">
            <p>slope with point: <span className="font-mono text-foreground">{fitAll.slope.toFixed(2)}</span></p>
            <p>slope without: <span className="font-mono text-foreground">{fitBase.slope.toFixed(2)}</span></p>
          </div>
          <p className={`rounded-lg p-2 text-xs ${highLev ? "bg-viz-residual/15 text-viz-residual" : "bg-card-2 text-muted"}`}>
            {highLev
              ? "High leverage — far from the mean of x, so this single point can swing the whole line."
              : "Average leverage. Drag the point far left or right to make it influential."}
          </p>
          <Ctl onClick={() => setInf({ x: 5, y: 9 })}>reset point</Ctl>
        </div>
      </div>
    </SimFrame>
  );
}

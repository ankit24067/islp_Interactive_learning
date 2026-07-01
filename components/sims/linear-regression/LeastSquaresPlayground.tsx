"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { fitOLS, residualSumOfSquares, type Point } from "@/lib/stats/ols";
import { STARTER_POINTS } from "@/lib/data/sample";
import { MathInline } from "@/components/math/Math";

// --- plot geometry: inner area is a SQUARE so residual "squares" render square ---
const PAD = { top: 18, right: 18, bottom: 36, left: 40 };
const S = 380; // inner square side (px in viewBox units)
const VB_W = PAD.left + S + PAD.right;
const VB_H = PAD.top + S + PAD.bottom;
const DOMAIN: [number, number] = [0, 10];

type Mode = "best" | "manual";

export default function LeastSquaresPlayground() {
  const [points, setPoints] = useState<Point[]>(() =>
    STARTER_POINTS.map((p) => ({ ...p })),
  );
  const [mode, setMode] = useState<Mode>("best");
  const [showSquares, setShowSquares] = useState(true);
  const [manual, setManual] = useState({ slope: 0.5, intercept: 1.5 });
  const draggingId = useRef<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const rafRef = useRef<number | null>(null);

  const x = useMemo(() => scaleLinear().domain(DOMAIN).range([PAD.left, PAD.left + S]), []);
  const y = useMemo(() => scaleLinear().domain(DOMAIN).range([PAD.top + S, PAD.top]), []);
  const pxPerUnit = S / (DOMAIN[1] - DOMAIN[0]);

  const fit = useMemo(() => fitOLS(points), [points]);

  // line currently shown depends on mode
  const line = mode === "best" ? { slope: fit.slope, intercept: fit.intercept } : manual;
  const shownRSS =
    mode === "best" ? fit.rss : residualSumOfSquares(points, line.slope, line.intercept);

  const meanY = points.reduce((s, p) => s + p.y, 0) / Math.max(points.length, 1);
  const tss = points.reduce((s, p) => s + (p.y - meanY) ** 2, 0);
  const shownR2 = tss === 0 ? 0 : 1 - shownRSS / tss;

  // ---- dragging points ----
  const toData = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return null;
      const rect = svg.getBoundingClientRect();
      const vbX = ((clientX - rect.left) / rect.width) * VB_W;
      const vbY = ((clientY - rect.top) / rect.height) * VB_H;
      return {
        x: Math.max(0.2, Math.min(9.8, x.invert(vbX))),
        y: Math.max(0.2, Math.min(9.8, y.invert(vbY))),
      };
    },
    [x, y],
  );

  const onMove = useCallback(
    (e: React.PointerEvent) => {
      if (draggingId.current == null) return;
      const d = toData(e.clientX, e.clientY);
      if (!d) return;
      setPoints((prev) =>
        prev.map((p) => (p.id === draggingId.current ? { ...p, x: d.x, y: d.y } : p)),
      );
    },
    [toData],
  );

  const endDrag = () => {
    draggingId.current = null;
  };

  // ---- controls ----
  const addPoint = () =>
    setPoints((prev) => {
      const id = prev.reduce((m, p) => Math.max(m, p.id), 0) + 1;
      return [...prev, { id, x: 5 + (Math.random() - 0.5) * 6, y: 5 + (Math.random() - 0.5) * 6 }];
    });
  const removeLast = () => setPoints((prev) => (prev.length > 2 ? prev.slice(0, -1) : prev));
  const reset = () => {
    setPoints(STARTER_POINTS.map((p) => ({ ...p })));
    setManual({ slope: 0.5, intercept: 1.5 });
  };

  // animate manual sliders to the best-fit line
  const snapToBest = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const from = { ...manual };
    const to = { slope: fit.slope, intercept: fit.intercept };
    const t0 = performance.now();
    const dur = 550;
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - (1 - k) ** 3; // easeOutCubic
      setManual({
        slope: from.slope + (to.slope - from.slope) * e,
        intercept: from.intercept + (to.intercept - from.intercept) * e,
      });
      if (k < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const lineY = (xv: number) => line.intercept + line.slope * xv;
  const ticks = [0, 2, 4, 6, 8, 10];
  const gap = shownRSS - fit.rss;

  return (
    <div className="my-6 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_240px]">
        {/* ---------------- plot ---------------- */}
        <div>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${VB_W} ${VB_H}`}
            className="w-full touch-none select-none"
            onPointerMove={onMove}
            onPointerUp={endDrag}
            onPointerLeave={endDrag}
          >
            <defs>
              <clipPath id="plotClip">
                <rect x={PAD.left} y={PAD.top} width={S} height={S} />
              </clipPath>
            </defs>

            {/* grid + ticks */}
            {ticks.map((t) => (
              <g key={`g${t}`} className="stroke-viz-grid text-muted">
                <line x1={x(t)} y1={PAD.top} x2={x(t)} y2={PAD.top + S} strokeWidth={1} />
                <line x1={PAD.left} y1={y(t)} x2={PAD.left + S} y2={y(t)} strokeWidth={1} />
                <text x={x(t)} y={PAD.top + S + 16} textAnchor="middle" className="fill-muted" fontSize={11}>
                  {t}
                </text>
                <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="fill-muted" fontSize={11}>
                  {t}
                </text>
              </g>
            ))}

            {/* residuals (lines or squares) */}
            <g clipPath="url(#plotClip)">
              {points.map((p) => {
                const ly = lineY(p.x);
                const r = p.y - ly;
                const side = Math.abs(r) * pxPerUnit;
                const topPx = Math.min(y(p.y), y(ly));
                const extendRight = x(p.x) + side <= PAD.left + S;
                const xleft = extendRight ? x(p.x) : x(p.x) - side;
                return showSquares ? (
                  <rect
                    key={`r${p.id}`}
                    x={xleft}
                    y={topPx}
                    width={side}
                    height={side}
                    className="fill-viz-residual stroke-viz-residual"
                    fillOpacity={0.18}
                    strokeWidth={1}
                  />
                ) : (
                  <line
                    key={`r${p.id}`}
                    x1={x(p.x)}
                    y1={y(p.y)}
                    x2={x(p.x)}
                    y2={y(ly)}
                    className="stroke-viz-residual"
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                  />
                );
              })}

              {/* regression line */}
              <line
                x1={x(0)}
                y1={y(lineY(0))}
                x2={x(10)}
                y2={y(lineY(10))}
                className="stroke-viz-line"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            </g>

            {/* points */}
            {points.map((p) => (
              <circle
                key={p.id}
                cx={x(p.x)}
                cy={y(p.y)}
                r={6}
                className="cursor-grab fill-viz-point stroke-card active:cursor-grabbing"
                strokeWidth={2}
                onPointerDown={(e) => {
                  draggingId.current = p.id;
                  (e.target as Element).setPointerCapture?.(e.pointerId);
                }}
              />
            ))}
          </svg>
          <p className="mt-1 text-center text-xs text-muted">
            Drag any point. {showSquares ? "Each shaded square's area = that point's squared error." : ""}
          </p>
        </div>

        {/* ---------------- controls / readouts ---------------- */}
        <div className="flex flex-col gap-4 text-sm">
          {/* mode switch */}
          <div className="flex rounded-lg border border-border p-0.5">
            {(["best", "manual"] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                  mode === m ? "bg-primary text-primary-fg" : "text-muted hover:text-foreground"
                }`}
              >
                {m === "best" ? "Best fit (OLS)" : "Your line"}
              </button>
            ))}
          </div>

          {mode === "manual" && (
            <div className="flex flex-col gap-3 rounded-lg bg-card-2 p-3">
              <label className="flex flex-col gap-1">
                <span className="flex justify-between text-xs text-muted">
                  <span>slope b₁</span>
                  <span className="font-mono text-foreground">{manual.slope.toFixed(2)}</span>
                </span>
                <input
                  type="range" min={-1} max={2} step={0.02} value={manual.slope}
                  onChange={(e) => setManual((m) => ({ ...m, slope: +e.target.value }))}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="flex justify-between text-xs text-muted">
                  <span>intercept b₀</span>
                  <span className="font-mono text-foreground">{manual.intercept.toFixed(2)}</span>
                </span>
                <input
                  type="range" min={-2} max={6} step={0.05} value={manual.intercept}
                  onChange={(e) => setManual((m) => ({ ...m, intercept: +e.target.value }))}
                />
              </label>
              <button
                onClick={snapToBest}
                className="rounded-md border border-primary px-2 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary hover:text-primary-fg"
              >
                ↳ Snap to best fit
              </button>
            </div>
          )}

          {/* equation */}
          <div className="rounded-lg bg-card-2 p-3 text-center">
            <MathInline>{`\\hat{y} = ${line.intercept.toFixed(2)} ${
              line.slope >= 0 ? "+" : "-"
            } ${Math.abs(line.slope).toFixed(2)}\\,x`}</MathInline>
          </div>

          {/* stats */}
          <dl className="grid grid-cols-2 gap-2">
            <Stat label="RSS" value={shownRSS.toFixed(2)} />
            <Stat label="R²" value={shownR2.toFixed(3)} />
          </dl>

          {mode === "manual" && (
            <p
              className={`rounded-lg p-2 text-xs ${
                gap < 0.05 ? "bg-viz-good/15 text-viz-good" : "bg-card-2 text-muted"
              }`}
            >
              {gap < 0.05
                ? "✓ This is essentially the least-squares line — RSS is minimized."
                : `Best possible RSS is ${fit.rss.toFixed(2)}. You're ${gap.toFixed(2)} above it.`}
            </p>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" checked={showSquares} onChange={(e) => setShowSquares(e.target.checked)} />
              show squared residuals
            </label>
            <div className="flex gap-1.5">
              <Ctl onClick={addPoint}>+ point</Ctl>
              <Ctl onClick={removeLast}>− point</Ctl>
              <Ctl onClick={reset}>reset</Ctl>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-card-2 px-3 py-2">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="font-mono text-lg font-semibold">{value}</dd>
    </div>
  );
}

function Ctl({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex-1 rounded-md border border-border px-2 py-1.5 text-xs text-muted transition-colors hover:bg-card-2 hover:text-foreground"
    >
      {children}
    </button>
  );
}

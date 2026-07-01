"use client";

import { useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { fitOLS, type Point } from "@/lib/stats/ols";
import { gaussian, uniform } from "@/lib/stats/random";
import { SimFrame, Stat, Range, Ctl } from "@/components/ui/sim";

const TRUE_INTERCEPT = 2;
const Z = 1.96; // 95% normal critical value

// left scatter geometry
const LP = { top: 12, right: 12, bottom: 28, left: 30 };
const LS = 210;
const LVB_W = LP.left + LS + LP.right;
const LVB_H = LP.top + LS + LP.bottom;

// right histogram geometry
const HP = { top: 12, right: 12, bottom: 30, left: 30 };
const HW = 300;
const HH = 200;
const HVB_W = HP.left + HW + HP.right;
const HVB_H = HP.top + HH + HP.bottom;

interface Draw {
  bhat: number;
  hit: boolean;
}

export default function CoefficientSampling() {
  const [trueSlope, setTrueSlope] = useState(0.8);
  const [sigma, setSigma] = useState(1.4);
  const [n, setN] = useState(25);
  const [draws, setDraws] = useState<Draw[]>([]);
  const [sample, setSample] = useState<Point[]>([]);

  const resetAll = (fn: () => void) => {
    fn();
    setDraws([]);
    setSample([]);
  };

  const oneSample = (): { pts: Point[]; bhat: number; hit: boolean } => {
    const pts: Point[] = Array.from({ length: n }, (_, i) => {
      const xv = uniform(0, 10);
      return { id: i, x: xv, y: TRUE_INTERCEPT + trueSlope * xv + sigma * gaussian() };
    });
    const f = fitOLS(pts);
    const meanX = pts.reduce((s, p) => s + p.x, 0) / n;
    const sxx = pts.reduce((s, p) => s + (p.x - meanX) ** 2, 0) || 1;
    const s2 = f.rss / Math.max(n - 2, 1);
    const se = Math.sqrt(s2 / sxx);
    const hit = Math.abs(f.slope - trueSlope) <= Z * se;
    return { pts, bhat: f.slope, hit };
  };

  const drawN = (k: number) => {
    let lastPts: Point[] = sample;
    const added: Draw[] = [];
    for (let i = 0; i < k; i++) {
      const r = oneSample();
      added.push({ bhat: r.bhat, hit: r.hit });
      lastPts = r.pts;
    }
    setSample(lastPts);
    setDraws((prev) => [...prev, ...added]);
  };

  // --- left scatter scales (autoscale y to the current sample) ---
  const lx = useMemo(() => scaleLinear().domain([0, 10]).range([LP.left, LP.left + LS]), []);
  const yExtent = sample.length
    ? [Math.min(...sample.map((p) => p.y)), Math.max(...sample.map((p) => p.y))]
    : [0, 12];
  const ly = scaleLinear().domain([yExtent[0] - 1, yExtent[1] + 1]).range([LP.top + LS, LP.top]);
  const sampleFit = sample.length ? fitOLS(sample) : null;

  // --- histogram of bhat ---
  const bhats = draws.map((d) => d.bhat);
  const hist = useMemo(() => {
    if (bhats.length < 1) return null;
    const lo = Math.min(trueSlope, ...bhats);
    const hi = Math.max(trueSlope, ...bhats);
    const pad = (hi - lo) * 0.15 + 0.05;
    const dLo = lo - pad;
    const dHi = hi + pad;
    const bins = 26;
    const counts = new Array(bins).fill(0);
    for (const b of bhats) {
      let idx = Math.floor(((b - dLo) / (dHi - dLo)) * bins);
      idx = Math.max(0, Math.min(bins - 1, idx));
      counts[idx]++;
    }
    return { dLo, dHi, bins, counts, max: Math.max(...counts) };
  }, [bhats, trueSlope]);

  const hx = hist ? scaleLinear().domain([hist.dLo, hist.dHi]).range([HP.left, HP.left + HW]) : null;
  const hy = hist ? scaleLinear().domain([0, hist.max]).range([HP.top + HH, HP.top]) : null;

  // empirical stats
  const mean = bhats.length ? bhats.reduce((s, v) => s + v, 0) / bhats.length : 0;
  const sd = bhats.length > 1
    ? Math.sqrt(bhats.reduce((s, v) => s + (v - mean) ** 2, 0) / (bhats.length - 1))
    : 0;
  const hits = draws.filter((d) => d.hit).length;
  const coverage = draws.length ? (100 * hits) / draws.length : 0;

  return (
    <SimFrame>
      <div className="grid gap-5 lg:grid-cols-2">
        {/* one sample */}
        <div>
          <p className="mb-1 text-xs font-medium text-muted">One sample → one fitted line</p>
          <svg viewBox={`0 0 ${LVB_W} ${LVB_H}`} className="w-full">
            <rect x={LP.left} y={LP.top} width={LS} height={LS} className="fill-card-2" />
            {sample.length > 0 && (
              <>
                {/* true line */}
                <line
                  x1={lx(0)} y1={ly(TRUE_INTERCEPT)} x2={lx(10)} y2={ly(TRUE_INTERCEPT + trueSlope * 10)}
                  className="stroke-viz-good" strokeWidth={2} strokeDasharray="5 4"
                />
                {/* fitted line */}
                {sampleFit && (
                  <line
                    x1={lx(0)} y1={ly(sampleFit.intercept)} x2={lx(10)} y2={ly(sampleFit.intercept + sampleFit.slope * 10)}
                    className="stroke-viz-line" strokeWidth={2}
                  />
                )}
                {sample.map((p) => (
                  <circle key={p.id} cx={lx(p.x)} cy={ly(p.y)} r={2.6} className="fill-viz-point" />
                ))}
              </>
            )}
            {sample.length === 0 && (
              <text x={LP.left + LS / 2} y={LP.top + LS / 2} textAnchor="middle" className="fill-muted" fontSize={11}>
                draw a sample →
              </text>
            )}
          </svg>
          <p className="mt-1 text-center text-xs text-muted">
            <span className="text-viz-good">— —</span> true line ·{" "}
            <span className="text-viz-line">——</span> this sample&apos;s fit
          </p>
        </div>

        {/* sampling distribution */}
        <div>
          <p className="mb-1 text-xs font-medium text-muted">
            Distribution of β̂₁ across {draws.length} samples
          </p>
          <svg viewBox={`0 0 ${HVB_W} ${HVB_H}`} className="w-full">
            <rect x={HP.left} y={HP.top} width={HW} height={HH} className="fill-card-2" />
            {hist && hx && hy &&
              hist.counts.map((c, i) => {
                if (c === 0) return null;
                const x0 = hx(hist.dLo + ((hist.dHi - hist.dLo) * i) / hist.bins);
                const x1 = hx(hist.dLo + ((hist.dHi - hist.dLo) * (i + 1)) / hist.bins);
                return (
                  <rect
                    key={i}
                    x={x0 + 0.5}
                    y={hy(c)}
                    width={Math.max(x1 - x0 - 1, 1)}
                    height={HP.top + HH - hy(c)}
                    className="fill-viz-point"
                    fillOpacity={0.7}
                  />
                );
              })}
            {hx && (
              <>
                {/* true slope marker */}
                <line x1={hx(trueSlope)} y1={HP.top} x2={hx(trueSlope)} y2={HP.top + HH} className="stroke-viz-good" strokeWidth={2} />
                <text x={hx(trueSlope)} y={HP.top - 2} textAnchor="middle" className="fill-viz-good" fontSize={10}>
                  true β₁
                </text>
              </>
            )}
            {hx && [hist?.dLo, trueSlope, hist?.dHi].map((t, i) =>
              t == null ? null : (
                <text key={i} x={hx(t)} y={HP.top + HH + 14} textAnchor="middle" className="fill-muted" fontSize={9}>
                  {t.toFixed(2)}
                </text>
              ),
            )}
          </svg>
          <p className="mt-1 text-center text-xs text-muted">
            The spread of this histogram <em>is</em> the standard error of β̂₁.
          </p>
        </div>
      </div>

      {/* controls + readouts */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Range label="true slope β₁" value={trueSlope} min={-1} max={2} step={0.1} onChange={(v) => resetAll(() => setTrueSlope(v))} />
        <Range label="noise σ" value={sigma} min={0.2} max={3} step={0.1} onChange={(v) => resetAll(() => setSigma(v))} />
        <Range label="sample size n" value={n} min={5} max={120} step={5} onChange={(v) => resetAll(() => setN(v))} fmt={(v) => String(v)} />
        <div className="flex items-end gap-1.5">
          <Ctl onClick={() => drawN(1)}>+1</Ctl>
          <Ctl onClick={() => drawN(100)}>+100</Ctl>
          <Ctl onClick={() => resetAll(() => {})}>reset</Ctl>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="samples" value={String(draws.length)} />
        <Stat label="empirical SE" value={sd ? sd.toFixed(3) : "—"} />
        <Stat label="mean β̂₁" value={bhats.length ? mean.toFixed(3) : "—"} />
        <Stat label="95% CI coverage" value={draws.length ? `${coverage.toFixed(0)}%` : "—"} accent />
      </dl>
      {draws.length >= 30 && (
        <p className="mt-2 text-xs text-muted">
          Across {draws.length} samples, {coverage.toFixed(0)}% of the 95% confidence intervals contained the
          true slope — that&apos;s what &quot;95% confident&quot; actually means.
        </p>
      )}
    </SimFrame>
  );
}

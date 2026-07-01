"use client";

import { useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import {
  bayesBoundary,
  knnError,
  knnPredict,
  trueProb,
  type LabeledPoint,
} from "@/lib/stats/knn";
import { uniform } from "@/lib/stats/random";
import { SimFrame, Stat, Range, Ctl } from "@/components/ui/sim";

const PAD = { top: 14, right: 14, bottom: 28, left: 30 };
const S = 320;
const VB_W = PAD.left + S + PAD.right;
const VB_H = PAD.top + S + PAD.bottom;
const GRID = 38;

function makeSet(n: number): LabeledPoint[] {
  return Array.from({ length: n }, () => {
    const x1 = uniform(0, 10);
    const x2 = uniform(0, 10);
    return { x1, x2, label: (Math.random() < trueProb(x1, x2) ? 1 : 0) as 0 | 1 };
  });
}

export default function KNNClassifier() {
  const [train, setTrain] = useState<LabeledPoint[]>(() => makeSet(120));
  const [test] = useState<LabeledPoint[]>(() => makeSet(500));
  const [k, setK] = useState(11);

  const cell = S / GRID;
  const x = useMemo(() => scaleLinear().domain([0, 10]).range([PAD.left, PAD.left + S]), []);
  const y = useMemo(() => scaleLinear().domain([0, 10]).range([PAD.top + S, PAD.top]), []);

  const regions = useMemo(() => {
    const out: { i: number; j: number; c: 0 | 1 }[] = [];
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        const cx = ((i + 0.5) / GRID) * 10;
        const cy = ((j + 0.5) / GRID) * 10;
        out.push({ i, j, c: knnPredict(train, cx, cy, k) });
      }
    }
    return out;
  }, [train, k]);

  const trainErr = useMemo(() => knnError(train, train, k), [train, k]);
  const testErr = useMemo(() => knnError(train, test, k), [train, test, k]);
  const bayesErr = useMemo(() => {
    let e = 0;
    for (const p of test) {
      const pred = trueProb(p.x1, p.x2) >= 0.5 ? 1 : 0;
      if (pred !== p.label) e++;
    }
    return e / test.length;
  }, [test]);

  const bayesPath = useMemo(
    () =>
      Array.from({ length: 100 }, (_, i) => {
        const xv = (i / 99) * 10;
        return `${i ? "L" : "M"}${x(xv).toFixed(1)} ${y(bayesBoundary(xv)).toFixed(1)}`;
      }).join(" "),
    [x, y],
  );

  return (
    <SimFrame>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div>
          <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="w-full">
            {/* decision regions */}
            {regions.map((r) => (
              <rect
                key={`${r.i}-${r.j}`}
                x={PAD.left + r.i * cell}
                y={PAD.top + (GRID - 1 - r.j) * cell}
                width={cell + 0.5}
                height={cell + 0.5}
                className={r.c === 1 ? "fill-viz-residual" : "fill-viz-point"}
                fillOpacity={0.16}
              />
            ))}
            {/* Bayes boundary */}
            <path d={bayesPath} fill="none" className="stroke-foreground" strokeWidth={2} strokeDasharray="6 4" />
            {/* training points */}
            {train.map((p, i) => (
              <circle
                key={i}
                cx={x(p.x1)}
                cy={y(p.x2)}
                r={3.2}
                className={p.label === 1 ? "fill-viz-residual stroke-card" : "fill-viz-point stroke-card"}
                strokeWidth={1}
              />
            ))}
          </svg>
          <p className="mt-1 text-center text-xs text-muted">
            Shaded = KNN prediction · dots = training labels · <span className="text-foreground">— —</span> Bayes boundary
          </p>
        </div>

        <div className="flex flex-col gap-4 text-sm">
          <Range label="neighbors K" value={k} min={1} max={61} step={2} onChange={setK} fmt={(v) => String(v)} />
          <dl className="grid grid-cols-1 gap-2">
            <Stat label="training error" value={`${(trainErr * 100).toFixed(1)}%`} />
            <Stat label="test error" value={`${(testErr * 100).toFixed(1)}%`} accent />
            <Stat label="Bayes error (floor)" value={`${(bayesErr * 100).toFixed(1)}%`} />
          </dl>
          <p className="rounded-lg bg-card-2 p-2 text-xs text-muted">
            {k <= 3
              ? "Small K = very flexible: jagged islands, ~0% training error, but it overfits the noise."
              : k >= 41
                ? "Large K = rigid: a smooth boundary that starts to underfit and ignore real structure."
                : "Moderate K hugs the Bayes boundary — the lowest test error any classifier can reach."}
          </p>
          <Ctl onClick={() => setTrain(makeSet(120))}>new data</Ctl>
        </div>
      </div>
    </SimFrame>
  );
}

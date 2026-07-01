"use client";

import { useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { fitLDA, fitQDA, fitLogistic2D, type CPoint } from "@/lib/stats/classifiers";
import { knnPredict } from "@/lib/stats/knn";
import { gaussian } from "@/lib/stats/random";
import { SimFrame, Stat, Range, Ctl } from "@/components/ui/sim";

const PAD = { top: 12, right: 12, bottom: 12, left: 12 };
const S = 360;
const VB = S + PAD.left + PAD.right;
const GRID = 42;

type Method = "logistic" | "lda" | "qda" | "knn";
const LABELS: Record<Method, string> = { logistic: "Logistic", lda: "LDA", qda: "QDA", knn: "KNN" };

function makeData(): CPoint[] {
  const a = Array.from({ length: 70 }, () => ({
    x1: 3.6 + 1.15 * gaussian(),
    x2: 6.1 + 1.15 * gaussian(),
    label: 0 as const,
  }));
  const b = Array.from({ length: 70 }, () => {
    const u = gaussian();
    const v = gaussian();
    return { x1: 6.6 + 1.7 * u + 0.7 * v, x2: 4.0 + 0.35 * u + 1.05 * v, label: 1 as const };
  });
  return [...a, ...b];
}

export default function DecisionBoundary2D() {
  const [data, setData] = useState<CPoint[]>(makeData);
  const [method, setMethod] = useState<Method>("lda");
  const [k, setK] = useState(15);

  const classify = useMemo(() => {
    if (method === "logistic") return fitLogistic2D(data).classify;
    if (method === "lda") return fitLDA(data).classify;
    if (method === "qda") return fitQDA(data).classify;
    return (x1: number, x2: number) => knnPredict(data, x1, x2, k);
  }, [data, method, k]);

  const cell = S / GRID;
  const sx = useMemo(() => scaleLinear().domain([0, 10]).range([PAD.left, PAD.left + S]), []);
  const sy = useMemo(() => scaleLinear().domain([0, 10]).range([PAD.top + S, PAD.top]), []);

  const regions = useMemo(() => {
    const out: { i: number; j: number; c: 0 | 1 }[] = [];
    for (let i = 0; i < GRID; i++)
      for (let j = 0; j < GRID; j++) {
        const cx = ((i + 0.5) / GRID) * 10;
        const cy = ((j + 0.5) / GRID) * 10;
        out.push({ i, j, c: classify(cx, cy) });
      }
    return out;
  }, [classify]);

  const trainErr = useMemo(() => {
    let wrong = 0;
    for (const p of data) if (classify(p.x1, p.x2) !== p.label) wrong++;
    return (100 * wrong) / data.length;
  }, [classify, data]);

  return (
    <SimFrame>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div>
          <svg viewBox={`0 0 ${VB} ${VB}`} className="w-full">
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
            {data.map((p, idx) => (
              <circle
                key={idx}
                cx={sx(p.x1)}
                cy={sy(p.x2)}
                r={3.4}
                className={p.label === 1 ? "fill-viz-residual stroke-card" : "fill-viz-point stroke-card"}
                strokeWidth={1}
              />
            ))}
          </svg>
          <p className="mt-1 text-center text-xs text-muted">
            Shaded = predicted class · dots = training data (two classes)
          </p>
        </div>

        <div className="flex flex-col gap-4 text-sm">
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-border p-0.5">
            {(Object.keys(LABELS) as Method[]).map((m) => (
              <button
                key={m}
                onClick={() => setMethod(m)}
                className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                  method === m ? "bg-primary text-primary-fg" : "text-muted hover:text-foreground"
                }`}
              >
                {LABELS[m]}
              </button>
            ))}
          </div>
          {method === "knn" && (
            <Range label="neighbors K" value={k} min={1} max={61} step={2} onChange={setK} fmt={(v) => String(v)} />
          )}
          <dl className="grid grid-cols-1 gap-2">
            <Stat label="training error" value={`${trainErr.toFixed(1)}%`} accent />
          </dl>
          <p className="rounded-lg bg-card-2 p-2 text-xs text-muted">
            {method === "lda"
              ? "LDA assumes both classes share one covariance → a straight-line boundary."
              : method === "qda"
                ? "QDA gives each class its own covariance → a curved boundary that bends around the elongated class."
                : method === "logistic"
                  ? "Logistic regression also draws a linear boundary — often nearly identical to LDA's."
                  : "KNN makes no distributional assumption; small K is wiggly, large K is smooth."}
          </p>
          <Ctl onClick={() => setData(makeData())}>new sample</Ctl>
        </div>
      </div>
    </SimFrame>
  );
}

"use client";

import { useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { fitPoly } from "@/lib/stats/poly";
import { sampleData, trueF, xGrid, type XY } from "@/lib/data/curves";
import { SimFrame, Stat, Range, Ctl } from "@/components/ui/sim";

const PAD = { top: 14, right: 14, bottom: 30, left: 34 };
const S = 250;
const VB_W = PAD.left + S + PAD.right;
const VB_H = PAD.top + S + PAD.bottom;
const MAX_D = 10;
const SIGMA = 0.95;
const N_TRAIN = 28;
// keep predictions in the visible band so a wild high-degree fit can't make
// the MSE explode to astronomical (and un-plottable) values.
const clampY = (v: number) => Math.max(-5, Math.min(15, v));

function mse(fit: ReturnType<typeof fitPoly>, data: XY[]): number {
  return data.reduce((s, p) => s + (p.y - clampY(fit.predict(p.x))) ** 2, 0) / data.length;
}

export default function FlexibilityMSE() {
  const [train, setTrain] = useState<XY[]>(() => sampleData(N_TRAIN, SIGMA));
  const [test] = useState<XY[]>(() => sampleData(400, SIGMA));
  const [degree, setDegree] = useState(1);

  // MSE for every flexibility level
  const curves = useMemo(() => {
    const tr: number[] = [];
    const te: number[] = [];
    for (let d = 1; d <= MAX_D; d++) {
      const f = fitPoly(train.map((p) => p.x), train.map((p) => p.y), d);
      tr.push(mse(f, train));
      te.push(mse(f, test));
    }
    return { tr, te };
  }, [train, test]);

  const fit = useMemo(() => fitPoly(train.map((p) => p.x), train.map((p) => p.y), degree), [train, degree]);
  const bestD = curves.te.indexOf(Math.min(...curves.te)) + 1;

  // left: data + curve
  const lx = useMemo(() => scaleLinear().domain([0, 10]).range([PAD.left, PAD.left + S]), []);
  const ly = useMemo(() => scaleLinear().domain([0, 10]).range([PAD.top + S, PAD.top]), []);
  const curvePath = (fn: (x: number) => number) =>
    xGrid(140).map((x, i) => `${i ? "L" : "M"}${lx(x).toFixed(1)} ${ly(Math.max(-2, Math.min(12, fn(x)))).toFixed(1)}`).join(" ");

  // right: MSE vs flexibility
  const mx = useMemo(() => scaleLinear().domain([1, MAX_D]).range([PAD.left, PAD.left + S]), []);
  const minTest = Math.min(...curves.te);
  const yMax = Math.max(SIGMA * SIGMA * 1.4, 3.2 * minTest);
  const my = useMemo(() => scaleLinear().domain([0, yMax]).range([PAD.top + S, PAD.top]), [yMax]);
  const msePath = (arr: number[]) =>
    arr.map((v, i) => `${i ? "L" : "M"}${mx(i + 1).toFixed(1)} ${my(Math.min(v, yMax)).toFixed(1)}`).join(" ");

  return (
    <SimFrame>
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <p className="mb-1 text-xs font-medium text-muted">The fit (flexibility = degree {degree})</p>
          <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="w-full">
            <rect x={PAD.left} y={PAD.top} width={S} height={S} className="fill-card-2" />
            <clipPath id="fmClip"><rect x={PAD.left} y={PAD.top} width={S} height={S} /></clipPath>
            <g clipPath="url(#fmClip)">
              <path d={curvePath(trueF)} fill="none" className="stroke-viz-good" strokeWidth={2} strokeDasharray="5 4" />
              <path d={curvePath((x) => fit.predict(x))} fill="none" className="stroke-viz-line" strokeWidth={2.5} />
            </g>
            {train.map((p, i) => (
              <circle key={i} cx={lx(p.x)} cy={ly(p.y)} r={2.8} className="fill-viz-point" />
            ))}
          </svg>
          <p className="mt-1 text-center text-xs text-muted">
            <span className="text-viz-good">— —</span> true f · <span className="text-viz-line">——</span> model
          </p>
        </div>

        <div>
          <p className="mb-1 text-xs font-medium text-muted">Training vs. test MSE</p>
          <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="w-full">
            <rect x={PAD.left} y={PAD.top} width={S} height={S} className="fill-card-2" />
            {/* irreducible error */}
            <line x1={PAD.left} y1={my(SIGMA * SIGMA)} x2={PAD.left + S} y2={my(SIGMA * SIGMA)} className="stroke-muted" strokeWidth={1} strokeDasharray="2 3" />
            <path d={msePath(curves.tr)} fill="none" className="stroke-viz-point" strokeWidth={2} />
            <path d={msePath(curves.te)} fill="none" className="stroke-viz-residual" strokeWidth={2} />
            {/* current degree marker */}
            <line x1={mx(degree)} y1={PAD.top} x2={mx(degree)} y2={PAD.top + S} className="stroke-foreground" strokeWidth={1} strokeOpacity={0.35} />
            <text x={PAD.left} y={PAD.top + S + 14} className="fill-muted" fontSize={9}>low flex →</text>
            <text x={PAD.left + S} y={PAD.top + S + 14} textAnchor="end" className="fill-muted" fontSize={9}>high flex</text>
          </svg>
          <p className="mt-1 text-center text-xs text-muted">
            <span className="text-viz-point">——</span> training · <span className="text-viz-residual">——</span> test · <span className="text-muted">- - irreducible</span>
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_auto]">
        <Range label="flexibility (polynomial degree)" value={degree} min={1} max={MAX_D} step={1} onChange={setDegree} fmt={(v) => String(v)} />
        <div className="flex items-end"><Ctl onClick={() => setTrain(sampleData(N_TRAIN, SIGMA))}>new training sample</Ctl></div>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2">
        <Stat label="training MSE" value={curves.tr[degree - 1].toFixed(2)} />
        <Stat label="test MSE" value={curves.te[degree - 1].toFixed(2)} />
        <Stat label="best flexibility" value={String(bestD)} accent />
      </dl>
      <p className="mt-2 text-xs text-muted">
        Training MSE keeps falling as flexibility rises — but test MSE is U-shaped. The gap that opens on the
        right is <strong>overfitting</strong>: the model is memorizing noise it can&apos;t generalize.
      </p>
    </SimFrame>
  );
}

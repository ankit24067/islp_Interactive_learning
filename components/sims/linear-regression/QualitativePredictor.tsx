"use client";

import { useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { SimFrame, Toggle } from "@/components/ui/sim";

const PAD = { top: 14, right: 16, bottom: 36, left: 50 };
const W = 440;
const H = 300;

// Illustrative of the Credit example (Figure 3.7): balance vs income, by student status.
// No interaction → parallel lines; with interaction → student gets its own slope.
const NONSTU = { b0: 200, b1: 6.0 };
const STU_NOINT = { b0: 600, b1: 6.0 }; // parallel (same slope, higher intercept)
const STU_INT = { b0: 520, b1: 3.4 }; // own slope → lines converge / cross

export default function QualitativePredictor() {
  const [inter, setInter] = useState(false);

  const x = useMemo(() => scaleLinear().domain([0, 150]).range([PAD.left, W - PAD.right]), []);
  const y = useMemo(() => scaleLinear().domain([0, 1500]).range([H - PAD.bottom, PAD.top]), []);

  const nonStu = (inc: number) => NONSTU.b0 + NONSTU.b1 * inc;
  const stu = (inc: number) => {
    const m = inter ? STU_INT : STU_NOINT;
    return m.b0 + m.b1 * inc;
  };
  const seg = (fn: (i: number) => number) => `M${x(0)} ${y(fn(0))} L${x(150)} ${y(fn(150))}`;

  const xticks = [0, 50, 100, 150];
  const yticks = [0, 500, 1000, 1500];

  return (
    <SimFrame>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
            <rect x={PAD.left} y={PAD.top} width={W - PAD.right - PAD.left} height={H - PAD.bottom - PAD.top} className="fill-card-2" />
            {yticks.map((t) => (
              <g key={t}>
                <line x1={PAD.left} y1={y(t)} x2={W - PAD.right} y2={y(t)} className="stroke-viz-grid" strokeWidth={1} />
                <text x={PAD.left - 6} y={y(t) + 3} textAnchor="end" className="fill-muted" fontSize={10}>{t}</text>
              </g>
            ))}
            {xticks.map((t) => (
              <text key={t} x={x(t)} y={H - PAD.bottom + 16} textAnchor="middle" className="fill-muted" fontSize={10}>{t}</text>
            ))}
            <text x={(PAD.left + W - PAD.right) / 2} y={H - 4} textAnchor="middle" className="fill-muted" fontSize={10}>income ($1000s)</text>
            <path d={seg(nonStu)} fill="none" className="stroke-viz-point" strokeWidth={2.75} />
            <path d={seg(stu)} fill="none" className="stroke-viz-line" strokeWidth={2.75} />
          </svg>
          <p className="mt-1 text-center text-xs text-muted">
            <span className="text-viz-point">——</span> non-student · <span className="text-viz-line">——</span> student
          </p>
        </div>

        <div className="flex flex-col gap-4 text-sm">
          <Toggle label="add income×student interaction" checked={inter} onChange={setInter} />
          <div className="rounded-lg bg-card-2 p-3 text-xs leading-relaxed text-muted">
            {inter ? (
              <>
                <p className="font-mono text-foreground">balance = β₀ + β₁·income</p>
                <p className="mt-1 font-mono text-foreground">+ (β₂ + β₃·income)·student</p>
                <p className="mt-2">Different <strong>slopes</strong>: income matters less for students, so the lines aren&apos;t parallel — they cross.</p>
              </>
            ) : (
              <>
                <p className="font-mono text-foreground">balance = β₀ + β₁·income + β₂·student</p>
                <p className="mt-2">The dummy <code>student</code> only shifts the <strong>intercept</strong> — two parallel lines, identical slope.</p>
              </>
            )}
          </div>
        </div>
      </div>
    </SimFrame>
  );
}

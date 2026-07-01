"use client";

import { useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { SimFrame, Stat, Range, Toggle } from "@/components/ui/sim";

const PAD = { top: 14, right: 16, bottom: 36, left: 44 };
const W = 440;
const H = 300;

// Real Advertising coefficients:
// Table 3.9 — interaction model: sales = a0 + aTV·TV + aR·radio + aTVR·(TV·radio)
const I = { a0: 6.7502, aTV: 0.0191, aR: 0.0289, aTVR: 0.0011 };
// Table 3.4 — additive model (newspaper dropped): sales = b0 + bTV·TV + bR·radio
const A = { b0: 2.939, bTV: 0.046, bR: 0.189 };

const FAMILY = [0, 15, 30, 45]; // radio budgets ($1000s) drawn as a reference family

export default function InteractionExplorer() {
  const [radio, setRadio] = useState(30);
  const [inter, setInter] = useState(true);

  const x = useMemo(() => scaleLinear().domain([0, 300]).range([PAD.left, W - PAD.right]), []);
  const y = useMemo(() => scaleLinear().domain([0, 30]).range([H - PAD.bottom, PAD.top]), []);

  const salesAt = (tv: number, r: number) =>
    inter ? I.a0 + I.aR * r + (I.aTV + I.aTVR * r) * tv : A.b0 + A.bR * r + A.bTV * tv;
  const line = (r: number) => `M${x(0)} ${y(salesAt(0, r))} L${x(300)} ${y(salesAt(300, r))}`;

  const slope = inter ? I.aTV + I.aTVR * radio : A.bTV;
  const xticks = [0, 100, 200, 300];
  const yticks = [0, 10, 20, 30];

  return (
    <SimFrame>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
            <rect x={PAD.left} y={PAD.top} width={W - PAD.right - PAD.left} height={H - PAD.bottom - PAD.top} className="fill-card-2" />
            {xticks.map((t) => (
              <text key={t} x={x(t)} y={H - PAD.bottom + 16} textAnchor="middle" className="fill-muted" fontSize={10}>{t}</text>
            ))}
            {yticks.map((t) => (
              <g key={t}>
                <line x1={PAD.left} y1={y(t)} x2={W - PAD.right} y2={y(t)} className="stroke-viz-grid" strokeWidth={1} />
                <text x={PAD.left - 6} y={y(t) + 3} textAnchor="end" className="fill-muted" fontSize={10}>{t}</text>
              </g>
            ))}
            <text x={(PAD.left + W - PAD.right) / 2} y={H - 4} textAnchor="middle" className="fill-muted" fontSize={10}>TV budget ($1000s)</text>
            {/* family of lines */}
            {FAMILY.map((r) => (
              <path key={r} d={line(r)} fill="none" className="stroke-viz-point" strokeWidth={1.25} strokeOpacity={0.35} />
            ))}
            {/* highlighted current radio line */}
            <path d={line(radio)} fill="none" className="stroke-viz-line" strokeWidth={3} />
          </svg>
          <p className="mt-1 text-center text-xs text-muted">
            Each line = sales vs. TV at a fixed radio budget · <span className="text-viz-line">——</span> your radio level
          </p>
        </div>

        <div className="flex flex-col gap-4 text-sm">
          <Toggle label="include TV×radio interaction" checked={inter} onChange={setInter} />
          <Range label="radio budget ($1000s)" value={radio} min={0} max={50} step={1} onChange={setRadio} fmt={(v) => String(v)} />
          <dl className="grid grid-cols-1 gap-2">
            <Stat label="effective TV slope" value={slope.toFixed(4)} accent />
            <Stat label="≈ extra units / $1000 TV" value={(slope * 1000).toFixed(0)} />
          </dl>
          <p className="rounded-lg bg-card-2 p-2 text-xs text-muted">
            {inter
              ? "With interaction the lines fan out: more radio makes each TV dollar work harder (slope rises with radio). That's synergy."
              : "Additive model: the TV slope is fixed at 0.046 no matter the radio budget, so the lines stay parallel."}
          </p>
        </div>
      </div>
    </SimFrame>
  );
}

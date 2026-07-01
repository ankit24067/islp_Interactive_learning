"use client";

import { useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { fitOLS, type Point } from "@/lib/stats/ols";
import { fitLogistic1D } from "@/lib/stats/classifiers";
import { uniform } from "@/lib/stats/random";
import { SimFrame, Stat, Range, Toggle, Ctl } from "@/components/ui/sim";

const PAD = { top: 16, right: 16, bottom: 34, left: 44 };
const W = 470;
const H = 310;

// "true" Default population: Pr(default | balance) = logistic(-10.65 + 0.0055·balance)
const trueProb = (bal: number) => 1 / (1 + Math.exp(-(-10.65 + 0.0055 * bal)));

function makeData() {
  return Array.from({ length: 160 }, (_, i) => {
    const bal = uniform(0, 2700);
    return { id: i, x: bal, y: Math.random() < trueProb(bal) ? 1 : 0 };
  });
}

export default function LogisticVsLinear() {
  const [data, setData] = useState<Point[]>(makeData);
  const [showLinear, setShowLinear] = useState(true);
  const [balance, setBalance] = useState(1200);

  const logit = useMemo(() => fitLogistic1D(data.map((d) => d.x), data.map((d) => d.y)), [data]);
  const lin = useMemo(() => fitOLS(data), [data]);

  const x = useMemo(() => scaleLinear().domain([0, 2800]).range([PAD.left, W - PAD.right]), []);
  const y = useMemo(() => scaleLinear().domain([-0.25, 1.15]).range([H - PAD.bottom, PAD.top]), []);

  const logiPath = useMemo(
    () => Array.from({ length: 140 }, (_, i) => {
      const b = (i / 139) * 2800;
      return `${i ? "L" : "M"}${x(b).toFixed(1)} ${y(logit.prob(b)).toFixed(1)}`;
    }).join(" "),
    [logit, x, y],
  );
  const linPath = `M${x(0)} ${y(lin.intercept)} L${x(2800)} ${y(lin.intercept + lin.slope * 2800)}`;

  const pLog = logit.prob(balance);
  const pLin = lin.intercept + lin.slope * balance;
  const xticks = [0, 500, 1000, 1500, 2000, 2500];

  return (
    <SimFrame>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
            <rect x={PAD.left} y={PAD.top} width={W - PAD.right - PAD.left} height={H - PAD.bottom - PAD.top} className="fill-card-2" />
            {/* p = 0 and p = 1 guides */}
            {[0, 1].map((p) => (
              <line key={p} x1={PAD.left} y1={y(p)} x2={W - PAD.right} y2={y(p)} className="stroke-viz-grid" strokeWidth={1} />
            ))}
            <text x={PAD.left - 6} y={y(0) + 3} textAnchor="end" className="fill-muted" fontSize={10}>0</text>
            <text x={PAD.left - 6} y={y(1) + 3} textAnchor="end" className="fill-muted" fontSize={10}>1</text>
            {xticks.map((t) => (
              <text key={t} x={x(t)} y={H - PAD.bottom + 16} textAnchor="middle" className="fill-muted" fontSize={9}>{t}</text>
            ))}
            <text x={(PAD.left + W - PAD.right) / 2} y={H - 3} textAnchor="middle" className="fill-muted" fontSize={10}>balance ($)</text>

            {/* 0/1 data as rug ticks */}
            {data.map((d) => (
              <line key={d.id} x1={x(d.x)} x2={x(d.x)} y1={y(d.y)} y2={y(d.y) + (d.y === 1 ? 7 : -7)}
                className={d.y === 1 ? "stroke-viz-residual" : "stroke-viz-point"} strokeWidth={1} strokeOpacity={0.5} />
            ))}

            {showLinear && <path d={linPath} fill="none" className="stroke-muted" strokeWidth={2} strokeDasharray="5 4" />}
            <path d={logiPath} fill="none" className="stroke-viz-line" strokeWidth={2.75} />

            {/* balance marker */}
            <line x1={x(balance)} y1={PAD.top} x2={x(balance)} y2={H - PAD.bottom} className="stroke-foreground" strokeWidth={1} strokeOpacity={0.4} />
            <circle cx={x(balance)} cy={y(pLog)} r={4} className="fill-viz-line stroke-card" strokeWidth={1.5} />
          </svg>
          <p className="mt-1 text-center text-xs text-muted">
            ticks = individual outcomes (top = defaulted) · <span className="text-viz-line">——</span> logistic ·{" "}
            <span className="text-muted">- - linear</span>
          </p>
        </div>

        <div className="flex flex-col gap-4 text-sm">
          <Toggle label="show linear regression fit" checked={showLinear} onChange={setShowLinear} />
          <Range label="balance ($)" value={balance} min={0} max={2700} step={50} onChange={setBalance} fmt={(v) => String(v)} />
          <dl className="grid grid-cols-1 gap-2">
            <Stat label="logistic P(default)" value={`${(pLog * 100).toFixed(1)}%`} accent />
            <Stat label="linear 'probability'" value={`${(pLin * 100).toFixed(1)}%`} />
          </dl>
          <p className={`rounded-lg p-2 text-xs ${pLin < 0 || pLin > 1 ? "bg-viz-residual/15 text-viz-residual" : "bg-card-2 text-muted"}`}>
            {pLin < 0
              ? "The linear fit predicts a negative probability here — nonsense. The logistic S-curve never leaves [0, 1]."
              : pLin > 1
                ? "The linear fit predicts a probability above 1 — nonsense. The logistic curve stays in [0, 1]."
                : "Slide toward very low or very high balances: the linear fit escapes [0, 1], but the logistic curve never does."}
          </p>
          <Ctl onClick={() => setData(makeData())}>new sample</Ctl>
        </div>
      </div>
    </SimFrame>
  );
}

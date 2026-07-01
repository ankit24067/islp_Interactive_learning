"use client";

import { useMemo, useState } from "react";
import { fitLogistic1D } from "@/lib/stats/classifiers";
import { SimFrame, Stat, Range } from "@/components/ui/sim";

// A deliberately weaker / more overlapping signal than LogisticVsLinear, so that at
// threshold 0.5 most true defaulters fall below 0.5 — reproducing the book's blind spot.
const trueProb = (bal: number) => 1 / (1 + Math.exp(-(-6.3 + 0.0029 * bal)));

function makeData() {
  return Array.from({ length: 900 }, () => {
    const bal = 2700 * Math.pow(Math.random(), 1.1);
    return { bal, label: Math.random() < trueProb(bal) ? 1 : 0 };
  });
}

export default function ConfusionThreshold() {
  const [data] = useState(makeData);
  const [thr, setThr] = useState(0.5);

  const probs = useMemo(() => {
    const m = fitLogistic1D(data.map((d) => d.bal), data.map((d) => d.label));
    return data.map((d) => ({ p: m.prob(d.bal), label: d.label }));
  }, [data]);

  const cm = useMemo(() => {
    let tp = 0;
    let fp = 0;
    let tn = 0;
    let fn = 0;
    for (const r of probs) {
      const pred = r.p >= thr ? 1 : 0;
      if (pred === 1 && r.label === 1) tp++;
      else if (pred === 1 && r.label === 0) fp++;
      else if (pred === 0 && r.label === 0) tn++;
      else fn++;
    }
    return { tp, fp, tn, fn };
  }, [probs, thr]);

  const N = probs.length;
  const err = ((cm.fp + cm.fn) / N) * 100;
  const sens = cm.tp + cm.fn ? (cm.tp / (cm.tp + cm.fn)) * 100 : 0;
  const spec = cm.tn + cm.fp ? (cm.tn / (cm.tn + cm.fp)) * 100 : 0;
  const missed = cm.tp + cm.fn ? (cm.fn / (cm.tp + cm.fn)) * 100 : 0;

  const Cell = ({ n, kind }: { n: number; kind: "ok" | "bad" }) => (
    <div className={`rounded-lg p-3 text-center ${kind === "ok" ? "bg-viz-good/15 text-viz-good" : "bg-viz-residual/15 text-viz-residual"}`}>
      <div className="font-mono text-xl font-semibold">{n}</div>
    </div>
  );

  return (
    <SimFrame>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div>
          <div className="grid grid-cols-[auto_1fr_1fr] items-center gap-2 text-xs">
            <div />
            <div className="text-center font-medium text-muted">predicted No</div>
            <div className="text-center font-medium text-muted">predicted Yes</div>
            <div className="text-right font-medium text-muted">true No</div>
            <Cell n={cm.tn} kind="ok" />
            <Cell n={cm.fp} kind="bad" />
            <div className="text-right font-medium text-muted">true Yes</div>
            <Cell n={cm.fn} kind="bad" />
            <Cell n={cm.tp} kind="ok" />
          </div>
          <p className="mt-3 text-xs text-muted">
            Green = correct, red = errors. <strong>{cm.fn}</strong> of the{" "}
            <strong>{cm.tp + cm.fn}</strong> true defaulters slip through ({missed.toFixed(0)}% missed) —
            exactly the blind spot that makes a low overall error rate misleading.
          </p>
        </div>

        <div className="flex flex-col gap-4 text-sm">
          <Range label="threshold" value={thr} min={0.05} max={0.95} step={0.05} onChange={setThr} />
          <dl className="grid grid-cols-1 gap-2">
            <Stat label="overall error" value={`${err.toFixed(1)}%`} />
            <Stat label="sensitivity (caught defaulters)" value={`${sens.toFixed(0)}%`} accent />
            <Stat label="specificity" value={`${spec.toFixed(0)}%`} />
          </dl>
          <p className="rounded-lg bg-card-2 p-2 text-xs text-muted">
            Lower the threshold from 0.5 and sensitivity climbs (you catch more defaulters) — but specificity
            falls and false alarms rise. There's no free lunch; the right threshold depends on the cost of each
            error.
          </p>
        </div>
      </div>
    </SimFrame>
  );
}

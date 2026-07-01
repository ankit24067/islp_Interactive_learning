"use client";

import { useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { gaussian } from "@/lib/stats/random";
import { SimFrame, Ctl } from "@/components/ui/sim";

const PAD = { top: 14, right: 16, bottom: 34, left: 42 };
const W = 460;
const H = 280;

type Scenario = "healthy" | "nonlinear" | "hetero" | "outlier";

const INFO: Record<Scenario, { label: string; note: string }> = {
  healthy: { label: "Healthy", note: "Residuals scatter randomly around 0 with constant spread — exactly what a good linear model should show." },
  nonlinear: { label: "Non-linearity", note: "A clear U-shaped pattern means the true relationship is curved. Fix it with a transform like log X, √X, or adding X² (see the Auto example)." },
  hetero: { label: "Heteroscedasticity", note: "The funnel shape means error variance grows with the fitted value. Confidence intervals are unreliable; try modelling log Y or √Y." },
  outlier: { label: "Outlier", note: "One point sits far from the rest (a large studentized residual, |value| > 3). It barely moves the line but wrecks the RSE and R²." },
};

function makeResiduals(scn: Scenario): { fitted: number; resid: number }[] {
  const n = 90;
  return Array.from({ length: n }, (_, i) => {
    const fitted = 1 + (i / (n - 1)) * 8; // fitted values 1..9
    let resid: number;
    switch (scn) {
      case "nonlinear":
        resid = 1.6 * ((fitted - 5) / 3) ** 2 - 1.1 + gaussian() * 0.25;
        break;
      case "hetero":
        resid = gaussian() * (0.15 + 0.32 * fitted);
        break;
      case "outlier":
        resid = gaussian() * 0.7;
        break;
      default:
        resid = gaussian() * 0.7;
    }
    return { fitted, resid };
  });
}

export default function ResidualDiagnostics() {
  const [scn, setScn] = useState<Scenario>("healthy");
  const [seed, setSeed] = useState(0);
  const data = useMemo(() => {
    const d = makeResiduals(scn);
    if (scn === "outlier") d[Math.floor(d.length / 2)].resid = 5.5;
    return d;
  }, [scn, seed]);

  const x = useMemo(() => scaleLinear().domain([0, 10]).range([PAD.left, W - PAD.right]), []);
  const y = useMemo(() => scaleLinear().domain([-3.5, 6]).range([H - PAD.bottom, PAD.top]), []);

  return (
    <SimFrame>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {(Object.keys(INFO) as Scenario[]).map((s) => (
          <button
            key={s}
            onClick={() => setScn(s)}
            className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
              scn === s ? "bg-primary text-primary-fg" : "border border-border text-muted hover:text-foreground"
            }`}
          >
            {INFO[s].label}
          </button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
        <rect x={PAD.left} y={PAD.top} width={W - PAD.right - PAD.left} height={H - PAD.bottom - PAD.top} className="fill-card-2" />
        {/* zero line */}
        <line x1={PAD.left} y1={y(0)} x2={W - PAD.right} y2={y(0)} className="stroke-viz-line" strokeWidth={1.5} strokeDasharray="4 3" />
        {data.map((d, i) => (
          <circle key={i} cx={x(d.fitted)} cy={y(Math.max(-3.5, Math.min(6, d.resid)))} r={3} className="fill-viz-point" fillOpacity={0.75} />
        ))}
        <text x={(PAD.left + W - PAD.right) / 2} y={H - 4} textAnchor="middle" className="fill-muted" fontSize={10}>fitted value →</text>
        <text x={PAD.left - 6} y={y(0) + 3} textAnchor="end" className="fill-muted" fontSize={10}>0</text>
      </svg>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-xs text-muted">{INFO[scn].note}</p>
        <Ctl onClick={() => setSeed((s) => s + 1)}>resample</Ctl>
      </div>
    </SimFrame>
  );
}

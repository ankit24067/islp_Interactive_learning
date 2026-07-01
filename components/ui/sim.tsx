"use client";

import type { ReactNode } from "react";

/** Shared design-system primitives for every interactive simulation. */

export function SimFrame({ children }: { children: ReactNode }) {
  return (
    <div className="my-6 rounded-2xl border border-border bg-card p-4 sm:p-5">
      {children}
    </div>
  );
}

export function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-lg bg-card-2 px-3 py-2">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`font-mono text-lg font-semibold ${accent ? "text-primary" : ""}`}>
        {value}
      </dd>
    </div>
  );
}

export function Ctl({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex-1 whitespace-nowrap rounded-md border border-border px-2 py-1.5 text-xs text-muted transition-colors enabled:hover:bg-card-2 enabled:hover:text-foreground disabled:opacity-40"
    >
      {children}
    </button>
  );
}

export function Range({
  label,
  value,
  min,
  max,
  step,
  onChange,
  fmt,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  fmt?: (v: number) => string;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex justify-between text-xs text-muted">
        <span>{label}</span>
        <span className="font-mono text-foreground">
          {(fmt ?? ((v) => v.toFixed(2)))(value)}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
      />
    </label>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-xs text-muted">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

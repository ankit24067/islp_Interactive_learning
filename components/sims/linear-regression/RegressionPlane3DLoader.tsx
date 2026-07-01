"use client";

import dynamic from "next/dynamic";

// R3F's <Canvas> can't render on the server — load it client-only.
const RegressionPlane3D = dynamic(() => import("./RegressionPlane3D"), {
  ssr: false,
  loading: () => (
    <div className="my-6 grid h-[400px] place-items-center rounded-2xl border border-border bg-card text-sm text-muted">
      Loading 3D scene…
    </div>
  ),
});

export default RegressionPlane3D;

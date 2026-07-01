"use client";

import { useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { fitPlane, type Point3 } from "@/lib/stats/multiple";
import { gaussian, uniform } from "@/lib/stats/random";
import { SimFrame, Stat, Range, Ctl } from "@/components/ui/sim";

const TRUE = { b0: 1, b1: 0.55, b2: 0.3 };

function makeData(sigma: number): Point3[] {
  return Array.from({ length: 40 }, (_, i) => {
    const x1 = uniform(0, 10);
    const x2 = uniform(0, 10);
    return { id: i, x1, x2, y: TRUE.b0 + TRUE.b1 * x1 + TRUE.b2 * x2 + gaussian() * sigma };
  });
}

function Scene({ data, predict }: { data: Point3[]; predict: (a: number, b: number) => number }) {
  const sx = (v: number) => v - 5; // [0,10] -> [-5,5]

  const { sy, planePos, residualPos } = useMemo(() => {
    const corners = [
      [0, 0], [10, 0], [10, 10], [0, 10],
    ].map(([a, b]) => predict(a, b));
    const ys = data.map((d) => d.y);
    const yMin = Math.min(...ys, ...corners);
    const yMax = Math.max(...ys, ...corners);
    const sy = (v: number) => ((v - yMin) / (yMax - yMin || 1)) * 8;

    const c = (a: number, b: number): [number, number, number] => [sx(a), sy(predict(a, b)), sx(b)];
    const [c00, c10, c11, c01] = [c(0, 0), c(10, 0), c(10, 10), c(0, 10)];
    const planePos = new Float32Array([...c00, ...c10, ...c11, ...c00, ...c11, ...c01]);

    const residualPos = new Float32Array(
      data.flatMap((d) => [sx(d.x1), sy(d.y), sx(d.x2), sx(d.x1), sy(predict(d.x1, d.x2)), sx(d.x2)]),
    );
    return { sy, planePos, residualPos };
  }, [data, predict]);

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[6, 12, 6]} intensity={1.1} />
      <gridHelper args={[10, 10, "#888", "#aaa"]} />

      {/* fitted plane */}
      <mesh>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[planePos, 3]} />
        </bufferGeometry>
        <meshStandardMaterial color="#e4572e" transparent opacity={0.4} side={2} />
      </mesh>

      {/* residual drops to the plane */}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[residualPos, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color="#9aa0b5" transparent opacity={0.6} />
      </lineSegments>

      {/* data points */}
      {data.map((d) => (
        <mesh key={d.id} position={[sx(d.x1), sy(d.y), sx(d.x2)]}>
          <sphereGeometry args={[0.16, 16, 16]} />
          <meshStandardMaterial color="#3b82f6" />
        </mesh>
      ))}

      <OrbitControls enablePan={false} minDistance={8} maxDistance={28} />
    </>
  );
}

export default function RegressionPlane3D() {
  const [sigma, setSigma] = useState(1.2);
  const [data, setData] = useState(() => makeData(1.2));
  const fit = useMemo(() => fitPlane(data), [data]);

  return (
    <SimFrame>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div className="h-[340px] overflow-hidden rounded-xl bg-card-2">
          <Canvas camera={{ position: [11, 9, 11], fov: 45 }} gl={{ alpha: true }}>
            <Scene data={data} predict={fit.predict} />
          </Canvas>
        </div>

        <div className="flex flex-col gap-4 text-sm">
          <p className="text-xs text-muted">Drag to rotate · scroll to zoom.</p>
          <Range
            label="noise σ"
            value={sigma}
            min={0}
            max={4}
            step={0.2}
            onChange={(v) => {
              setSigma(v);
              setData(makeData(v));
            }}
          />
          <div className="rounded-lg bg-card-2 p-3 text-xs leading-relaxed text-muted">
            fitted plane:
            <div className="mt-1 font-mono text-foreground">
              ŷ = {fit.b0.toFixed(2)} + {fit.b1.toFixed(2)}·x₁ + {fit.b2.toFixed(2)}·x₂
            </div>
            <div className="mt-1">true: 1.00 + 0.55·x₁ + 0.30·x₂</div>
          </div>
          <dl className="grid grid-cols-1 gap-2">
            <Stat label="R²" value={fit.r2.toFixed(3)} accent />
          </dl>
          <Ctl onClick={() => setData(makeData(sigma))}>new sample</Ctl>
        </div>
      </div>
    </SimFrame>
  );
}

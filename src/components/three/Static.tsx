'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — <Static> : freeze a fully-static subtree's matrices
//  The architecture + set pieces never move, yet three.js recomputes the
//  world matrix of every mesh every frame on the CPU. With 3000+ static
//  meshes that is the dominant per-frame CPU cost (draw-bound stutter).
//  We position the subtree once, then turn OFF auto matrix updates for the
//  whole branch — pixel-identical (transforms are unchanged), pure CPU relief.
//  Re-runs whenever the subtree remounts (e.g. proximity room mount), so a
//  freshly mounted room is positioned correctly before it is frozen.
//  Do NOT wrap anything that animates its transform (artifacts, rotating
//  plaque, drifting dust) — only genuinely static geometry.
// ════════════════════════════════════════════════════════════════
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import * as THREE from 'three';

export default function Static({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);

  useLayoutEffect(() => {
    const g = ref.current;
    if (!g) return;
    // compute correct world matrices once with everything mounted+positioned…
    g.updateMatrixWorld(true);
    // …then stop per-frame recomputation for the whole static branch.
    g.traverse((o) => {
      o.matrixAutoUpdate = false;
      o.matrixWorldAutoUpdate = false;
    });
  });

  return <group ref={ref}>{children}</group>;
}

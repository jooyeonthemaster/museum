'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — Corridor (UPGRADED to RoomShell quality)
//  로툰다 ↔ 전시실을 잇는 한옥 회랑. 단색 평면 추방:
//  마루/대리석 PBR 바닥 + 황동 런너 · 회벽(원목 징두리·두겁대·걸레받이)
//  · 우물 천장 보(횡보) + 중앙 단청 띠 · 한지 등롱(emissive + 가는 황동 줄 +
//  작은 pointLight distance≤6)을 일정 간격. from/to 시그니처·동작 보존.
// ════════════════════════════════════════════════════════════════
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { CORRIDOR_WIDTH, CORRIDOR_HEIGHT, PALETTE } from '@/lib/constants';
import { marbleProps, plasterProps, woodProps, hanjiProps, brassProps } from '@/lib/materials';
import { dancheongTexture } from '@/lib/textures';
import { getQuality } from '@/lib/quality';

interface CorridorProps {
  from: [number, number, number];
  to: [number, number, number];
}

const CW = CORRIDOR_WIDTH;   // 5
const CH = CORRIDOR_HEIGHT;   // 5.2
const WALL_T = 0.18;
const WAINSCOT_H = CH * 0.34;

// hoisted constant colors (deterministic hex; were re-created every render)
const FLOOR_VEIN_HEX = new THREE.Color(0x1c150e).getHex();
const CEIL_PLASTER_HEX = new THREE.Color(0x3a3026).getHex();

export default function Corridor({ from, to }: CorridorProps) {
  // ── adaptive quality (high=기존 동일, mid/low만 비용 절감) ──────
  const q = getQuality();

  // ── direction / length (기존 로직 보존) ───────────────────────
  const { midPoint, length, angle } = useMemo(() => {
    const dx = to[0] - from[0];
    const dz = to[2] - from[2];
    const len = Math.sqrt(dx * dx + dz * dz);
    return {
      midPoint: [(from[0] + to[0]) / 2, 0, (from[2] + to[2]) / 2] as [number, number, number],
      length: len,
      angle: Math.atan2(dx, dz),
    };
  }, [from, to]);

  // ── shared PBR presets (cached) ───────────────────────────────
  // warm corridor stone with subtle wood-dark veining
  const floorMat = useMemo(
    () => marbleProps(0x2b2118, FLOOR_VEIN_HEX, 3),
    []
  );
  const plaster = useMemo(() => plasterProps(0x4a3a2a, 3), []);
  const wainscot = useMemo(() => woodProps(PALETTE.woodMid, PALETTE.woodDark, 2, 4), []);
  const ceilWood = useMemo(() => woodProps(PALETTE.woodDark, PALETTE.ink, 2, 3), []);
  const lanternMat = useMemo(() => hanjiProps(PALETTE.hanji, 1), []);
  const beamTex = useMemo(
    () => dancheongTexture(PALETTE.dcGold, PALETTE.hanji, PALETTE.lacquer, Math.max(2, Math.round(length / 2.5))),
    [length]
  );

  const halfL = length / 2;

  // ── ceiling cross-beams (우물 보) along the run ────────────────
  const beams = useMemo(() => {
    const spacing = 2.4;
    const n = Math.max(1, Math.round(length / spacing));
    const step = length / n;
    const arr: number[] = [];
    // interior beams (skip the two ends which butt against rooms/rotunda)
    for (let i = 1; i < n; i++) arr.push(-halfL + i * step);
    return arr;
  }, [length, halfL]);

  // ── instanced transforms (identical geometry+material, transform-only) ──
  //  Coffer beam boxes and their brass cap pegs are pixel-identical across the
  //  run; collapse N separate meshes into 2 InstancedMeshes (fewer draw calls).
  const beamRef = useRef<THREE.InstancedMesh>(null);
  const pegRef = useRef<THREE.InstancedMesh>(null);
  const pegX = (CW - 0.4) / 2; // peg offset from beam center (was (s*(CW-0.4))/2)
  const { beamMatrices, pegMatrices } = useMemo(() => {
    const m = new THREE.Matrix4();
    const beamM = beams.map((bz) => m.clone().setPosition(0, CH - 0.12, bz));
    const pegM: THREE.Matrix4[] = [];
    for (const bz of beams) {
      for (const s of [-1, 1]) {
        pegM.push(m.clone().setPosition(s * pegX, CH - 0.12 + 0.02, bz));
      }
    }
    return { beamMatrices: beamM, pegMatrices: pegM };
  }, [beams, pegX]);

  useLayoutEffect(() => {
    const bm = beamRef.current;
    if (bm) {
      beamMatrices.forEach((mat, i) => bm.setMatrixAt(i, mat));
      bm.instanceMatrix.needsUpdate = true;
      bm.computeBoundingSphere();
    }
    const pm = pegRef.current;
    if (pm) {
      pegMatrices.forEach((mat, i) => pm.setMatrixAt(i, mat));
      pm.instanceMatrix.needsUpdate = true;
      pm.computeBoundingSphere();
    }
  }, [beamMatrices, pegMatrices]);

  // ── hanji lanterns (한지 등롱) — evenly spaced, centered ────────
  //  low 티어에선 등롱 개수 절반(간격 2배)으로 드로우콜 감축. high/mid 동일.
  const lanternHalf = q.tier === 'low';
  const lanterns = useMemo(() => {
    const spacing = lanternHalf ? 7.2 : 3.6;
    const n = Math.max(1, Math.round(length / spacing));
    const step = length / (n + 1);
    const arr: number[] = [];
    for (let i = 1; i <= n; i++) arr.push(-halfL + i * step);
    return arr;
  }, [length, halfL, lanternHalf]);

  // The corridor is fully static → position it once, then freeze its matrices
  // so three.js stops recomputing them every frame (CPU relief, pixel-identical).
  const rootRef = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const g = rootRef.current;
    if (!g) return;
    g.updateMatrixWorld(true);
    g.traverse((o) => {
      o.matrixAutoUpdate = false;
      o.matrixWorldAutoUpdate = false;
    });
  });

  // Build everything in LOCAL space: run along +z for `length`,
  // walls at x = ±CW/2, floor at y=0, ceiling at y=CH. Then place
  // the whole group at midPoint rotated by `angle` (matches origin logic).
  return (
    <group ref={rootRef} position={midPoint} rotation={[0, angle, 0]}>
      {/* ════════ FLOOR ════════ */}
      {/* polished stone slab (PBR, normal-mapped) */}
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[CW, length]} />
        <meshStandardMaterial {...floorMat} />
      </mesh>
      {/* central brass runner inlay */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.46, length]} />
        <meshStandardMaterial {...brassProps} roughness={0.34} envMapIntensity={1.2} />
      </mesh>
      {/* thin dark guide lines flanking the runner */}
      {[-0.34, 0.34].map((gx) => (
        <mesh key={gx} position={[gx, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.04, length]} />
          <meshStandardMaterial color={PALETTE.woodDark} roughness={0.6} metalness={0.1} />
        </mesh>
      ))}

      {/* ════════ SIDE WALLS ════════ */}
      {[-1, 1].map((side) => (
        <group key={side} position={[(side * CW) / 2, 0, 0]} rotation={[0, side === 1 ? -Math.PI / 2 : Math.PI / 2, 0]}>
          {/* the wall now spans local x∈[-length/2, length/2], face +z = corridor interior */}
          {/* plaster body */}
          <mesh position={[0, CH / 2, -WALL_T / 2]} receiveShadow castShadow>
            <boxGeometry args={[length, CH, WALL_T]} />
            <meshStandardMaterial {...plaster} />
          </mesh>
          {/* 원목 징두리 (wainscot) */}
          <mesh position={[0, WAINSCOT_H / 2, 0.016]} receiveShadow>
            <boxGeometry args={[length, WAINSCOT_H, 0.03]} />
            <meshStandardMaterial {...wainscot} />
          </mesh>
          {/* 두겁대 (dado rail) */}
          <mesh position={[0, WAINSCOT_H, 0.032]}>
            <boxGeometry args={[length, 0.05, 0.06]} />
            <meshStandardMaterial color={PALETTE.woodDark} roughness={0.5} metalness={0.05} />
          </mesh>
          {/* dado brass inlay line */}
          <mesh position={[0, WAINSCOT_H + 0.038, 0.064]}>
            <boxGeometry args={[length, 0.009, 0.01]} />
            <meshStandardMaterial {...brassProps} />
          </mesh>
          {/* 걸레받이 (baseboard) */}
          <mesh position={[0, 0.06, 0.032]}>
            <boxGeometry args={[length, 0.12, 0.06]} />
            <meshStandardMaterial color={PALETTE.woodDark} roughness={0.55} metalness={0.05} />
          </mesh>
          {/* cornice strip where wall meets ceiling */}
          <mesh position={[0, CH - 0.05, 0.03]}>
            <boxGeometry args={[length, 0.1, 0.06]} />
            <meshStandardMaterial color={PALETTE.woodDark} roughness={0.55} metalness={0.05} />
          </mesh>
        </group>
      ))}

      {/* ════════ CEILING ════════ */}
      {/* base ceiling plaster */}
      <mesh position={[0, CH, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[CW, length]} />
        <meshStandardMaterial color={CEIL_PLASTER_HEX} roughness={0.88} metalness={0.02} />
      </mesh>
      {/* longitudinal 도리 (purlin) rails along both edges */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * (CW - 0.18)) / 2, CH - 0.12, 0]} castShadow>
          <boxGeometry args={[0.16, 0.2, length]} />
          <meshStandardMaterial {...ceilWood} />
        </mesh>
      ))}
      {/* central 단청 띠 (dancheong band running the length) */}
      <mesh position={[0, CH - 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.7, length]} />
        <meshStandardMaterial map={beamTex} roughness={0.62} metalness={0.05} />
      </mesh>
      {/* transverse coffer beams (우물 보) — instanced (identical box+material) */}
      {beams.length > 0 && (
        <instancedMesh
          ref={beamRef}
          args={[undefined, undefined, beams.length]}
          castShadow
        >
          <boxGeometry args={[CW - 0.1, 0.2, 0.16]} />
          <meshStandardMaterial {...ceilWood} />
        </instancedMesh>
      )}
      {/* brass cap pegs at beam ends — instanced (identical cylinder+material) */}
      {beams.length > 0 && (
        <instancedMesh
          ref={pegRef}
          args={[undefined, undefined, beams.length * 2]}
        >
          <cylinderGeometry args={[0.04, 0.04, 0.22, 8]} />
          <meshStandardMaterial {...brassProps} />
        </instancedMesh>
      )}

      {/* ════════ 한지 등롱 (lanterns) ════════ */}
      {lanterns.map((lz, i) => {
        const bottomY = CH - 1.15;
        return (
          <group key={i} position={[0, 0, lz]}>
            {/* 황동 suspension rod (thin) */}
            <mesh position={[0, CH - 0.45, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.62, 6]} />
              <meshStandardMaterial {...brassProps} />
            </mesh>
            {/* 황동 crown ring */}
            <mesh position={[0, bottomY + 0.34, 0]}>
              <cylinderGeometry args={[0.16, 0.16, 0.03, 16]} />
              <meshStandardMaterial {...brassProps} />
            </mesh>
            {/* hanji shade — warm emissive cylinder */}
            <mesh position={[0, bottomY + 0.16, 0]}>
              <cylinderGeometry args={[0.17, 0.19, 0.4, 16, 1, true]} />
              <meshStandardMaterial
                {...lanternMat}
                side={THREE.DoubleSide}
                emissive={PALETTE.lightLantern}
                emissiveIntensity={0.55}
                transparent
                opacity={0.96}
              />
            </mesh>
            {/* 황동 bottom finial */}
            <mesh position={[0, bottomY - 0.05, 0]}>
              <cylinderGeometry args={[0.16, 0.04, 0.07, 12]} />
              <meshStandardMaterial {...brassProps} />
            </mesh>
            <mesh position={[0, bottomY - 0.11, 0]}>
              <sphereGeometry args={[0.025, 8, 6]} />
              <meshStandardMaterial {...brassProps} />
            </mesh>
            {/* small warm fill — distance kept low for perf, no shadow.
                Every-other lantern is lit (the rest keep their emissive glow);
                low 티어(corridorLanternLights=false)에선 전부 생략. */}
            {q.corridorLanternLights && i % 2 === 0 && (
              <pointLight
                position={[0, bottomY + 0.16, 0]}
                intensity={1.3}
                distance={6}
                decay={2}
                color={PALETTE.lightLantern}
              />
            )}
          </group>
        );
      })}
    </group>
  );
}

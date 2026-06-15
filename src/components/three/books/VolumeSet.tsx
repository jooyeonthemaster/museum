'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — 다권 책갑 (multi-volume archive in cloth slipcases)
//  실록 1893권 · 승정원일기 3243책 · 의궤 — 방대한 기록물의 위용.
//  박스 금지: 옻칠 받침 위에 첩첩 쌓인 책갑(布 책싸개) 무더기.
//  각 책갑은 천(fabricProps) 몸체 + 황동 모서리쇠/걸쇠(brassProps)로
//  여러 권을 감싸고, 열린 면으로 가는 책등 다수(10권+)가 보인다.
//  책등엔 page-edge 단면 + 오침 실 스티치, 제첨(titleSlip) 1~2개.
//  계약: x=z=0 중심, y=0 평면 위, 위로 빌드. footprint 폭~0.7 높이~0.5.
//  품질 기준: SeonjangBook.tsx 수준.
// ════════════════════════════════════════════════════════════════
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Book } from '@/data/books';
import {
  fabricProps,
  brassProps,
  darkBrassProps,
  lacquerProps,
  darkWoodSolidProps,
} from '@/lib/materials';
import { pageEdgeTexture, titleSlipTexture } from '@/lib/textures';
import { PALETTE } from '@/lib/constants';

interface Props {
  book: Book;
  hovered?: boolean;
}

// One slipcase footprint
interface CaseSpec {
  x: number;
  z: number;
  y: number; // center height of the case body
  w: number; // width (x) — book spine width axis
  d: number; // depth (z) — page depth axis
  h: number; // case body height (y)
  rot: number; // yaw jitter
  slip: boolean; // show 제첨 on the open face
}

// front-face corner signs: [sx, sy]
const FACE_CORNERS = [
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
] as const;

export default function VolumeSet({ book, hovered = false }: Props) {
  // ── shared textures / materials (cache-shared) ───────────────
  // fabricProps is pure in (base, repeat): texture is cache-shared by key,
  // so memoizing on coverColor yields an identical props object every render.
  const cloth = useMemo(() => fabricProps(book.coverColor, 1), [book.coverColor]);
  const clothLid = useMemo(
    () =>
      fabricProps(
        new THREE.Color(book.coverColor).multiplyScalar(1.12).getHex(),
        1
      ),
    [book.coverColor]
  );
  const pageTex = useMemo(() => pageEdgeTexture(book.pageColor), [book.pageColor]);
  const slipTex = useMemo(() => titleSlipTexture(book.title), [book.title]);
  const spineColor = book.spineColor;

  const precious = book.unescoRegistered || !!book.nationalTreasureNo;
  const emiss = hovered ? 0.05 : 0.0;

  // ── stepped pyramid of slipcases (계단식/병렬) ─────────────────
  //  Footprint kept within ~0.7 × ~0.6; total height ~0.5.
  //  Bottom tier: 2 wide cases side by side. Mid: 2 staggered.
  //  Top: 1 crowning case turned 90° (병렬 변주).
  const cases = useMemo<CaseSpec[]>(() => {
    const baseY = 0.055; // sits on the plinth top
    return [
      // ── bottom tier (the broad foundation) ──
      { x: -0.155, z: 0.0, y: baseY + 0.075, w: 0.27, d: 0.5, h: 0.15, rot: 0.04, slip: true },
      { x: 0.16, z: 0.02, y: baseY + 0.075, w: 0.27, d: 0.46, h: 0.15, rot: -0.05, slip: false },
      // ── middle tier (staggered, slightly recessed) ──
      { x: -0.085, z: -0.04, y: baseY + 0.225, w: 0.25, d: 0.42, h: 0.14, rot: -0.03, slip: false },
      { x: 0.135, z: -0.02, y: baseY + 0.225, w: 0.23, d: 0.4, h: 0.13, rot: 0.06, slip: true },
      // ── crown (single case rotated, 병렬 변주) ──
      { x: 0.01, z: -0.01, y: baseY + 0.355, w: 0.34, d: 0.22, h: 0.12, rot: Math.PI / 2 + 0.03, slip: false },
    ];
  }, []);

  return (
    <group>
      {/* ════ 옻칠 받침 plinth (lacquer + brass band) ════ */}
      <group position={[0, 0, 0]}>
        {/* dark wood core */}
        <mesh position={[0, 0.022, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.7, 0.044, 0.62]} />
          <meshStandardMaterial {...darkWoodSolidProps} />
        </mesh>
        {/* lacquer top tray (주칠) */}
        <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.64, 0.018, 0.56]} />
          <meshStandardMaterial {...lacquerProps} />
        </mesh>
        {/* brass band around the plinth */}
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[0.71, 0.012, 0.63]} />
          <meshStandardMaterial {...darkBrassProps} />
        </mesh>
      </group>

      {/* ════ stacked cloth slipcases (책갑 무더기) ════ */}
      {cases.map((c, ci) => (
        <Slipcase
          key={ci}
          ci={ci}
          spec={c}
          cloth={cloth}
          clothLid={clothLid}
          coverColor={book.coverColor}
          spineColor={spineColor}
          pageTex={pageTex}
          slipTex={slipTex}
          precious={precious}
          emiss={emiss}
        />
      ))}
    </group>
  );
}

// ════════════════════════════════════════════════════════════════
//  Slipcase — one cloth case wrapping ~12 thread-bound volumes.
//  Open face = +z (local). Volumes' fore-edges + spines protrude.
// ════════════════════════════════════════════════════════════════
function Slipcase({
  ci,
  spec,
  cloth,
  clothLid,
  coverColor,
  spineColor,
  pageTex,
  slipTex,
  precious,
  emiss,
}: {
  ci: number;
  spec: CaseSpec;
  cloth: ReturnType<typeof fabricProps>;
  clothLid: ReturnType<typeof fabricProps>;
  coverColor: number;
  spineColor: number;
  pageTex: THREE.Texture;
  slipTex: THREE.Texture;
  precious: boolean;
  emiss: number;
}) {
  const { x, z, y, w, d, h, rot, slip } = spec;
  const wallT = 0.012; // cloth wall thickness
  const half = { w: w / 2, d: d / 2, h: h / 2 };

  // ── inner volumes: many thin spines stacked along x (10+ 암시) ──
  // Per-volume hex colors are derived from constant inputs (shade + base/spine
  // colors), so precompute them here instead of re-allocating THREE.Color in
  // the render body for every volume on every render. Identical hex values.
  const volumes = useMemo(() => {
    const innerW = w - wallT * 2 - 0.006;
    const n = Math.max(9, Math.round(innerW / 0.022)); // ~12 volumes
    const gap = innerW / n;
    const arr: {
      vx: number;
      vt: number;
      depth: number;
      shade: number;
      pageHex: number;
      spineHex: number;
    }[] = [];
    let seed = ci * 1013 + 17;
    const rand = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return (seed >>> 8) / 0x7fffff;
    };
    for (let i = 0; i < n; i++) {
      const vx = -innerW / 2 + gap * (i + 0.5);
      // Preserve original rand() call order: vt → depth → shade.
      const vt = gap * (0.62 + rand() * 0.26); // spine thickness
      const depth = d - wallT - 0.01 - rand() * 0.018; // slight uneven fore-edge
      const shade = 0.86 + rand() * 0.26;
      arr.push({
        vx,
        vt,
        depth,
        shade,
        pageHex: new THREE.Color(0xe8dcc0).multiplyScalar(shade).getHex(),
        spineHex: new THREE.Color(spineColor).multiplyScalar(shade).getHex(),
      });
    }
    return arr;
  }, [ci, w, d, wallT, spineColor]);

  const innerH = h - wallT * 2 - 0.004;

  return (
    <group position={[x, y, z]} rotation={[0, rot, 0]}>
      {/* ── cloth case shell: bottom, back, left, right, top lid ── */}
      {/* bottom */}
      <mesh position={[0, -half.h + wallT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, wallT, d]} />
        <meshStandardMaterial {...cloth} />
      </mesh>
      {/* back wall (-z, the closed spine-facing side… volumes open toward +z) */}
      <mesh position={[0, 0, -half.d + wallT / 2]} castShadow receiveShadow>
        <boxGeometry args={[w, h, wallT]} />
        <meshStandardMaterial {...cloth} emissive={coverColor} emissiveIntensity={emiss} />
      </mesh>
      {/* left wall */}
      <mesh position={[-half.w + wallT / 2, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[wallT, h, d]} />
        <meshStandardMaterial {...cloth} />
      </mesh>
      {/* right wall */}
      <mesh position={[half.w - wallT / 2, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[wallT, h, d]} />
        <meshStandardMaterial {...cloth} />
      </mesh>
      {/* top lid (slightly lighter cloth, with overhang for the wrap look) */}
      <mesh position={[0, half.h - wallT / 2, -wallT * 0.5]} castShadow receiveShadow>
        <boxGeometry args={[w + 0.01, wallT, d + 0.008]} />
        <meshStandardMaterial {...clothLid} emissive={coverColor} emissiveIntensity={emiss} />
      </mesh>
      {/* lid front lip that folds down over the open face (책갑 덮개 자락) */}
      <mesh position={[0, half.h - 0.02, half.d - 0.004]} castShadow>
        <boxGeometry args={[w + 0.008, 0.045, wallT]} />
        <meshStandardMaterial {...clothLid} />
      </mesh>

      {/* ── inner book spines (첩첩 다권) ── */}
      <group position={[0, -half.h + wallT + innerH / 2 + 0.002, wallT * 0.5]}>
        {volumes.map((v, i) => (
          <group key={i} position={[v.vx, 0, 0]}>
            {/* page block (fore-edge faces +z, protrudes from the case) */}
            <mesh position={[0, 0, v.depth / 2 - half.d + wallT + 0.002]} castShadow>
              <boxGeometry args={[v.vt * 0.92, innerH, v.depth]} />
              <meshStandardMaterial
                map={pageTex}
                color={v.pageHex}
                roughness={0.95}
                metalness={0}
                envMapIntensity={0.25}
              />
            </mesh>
            {/* spine cap (천 책등) on the open +z fore-edge top — thin colored band */}
            <mesh position={[0, innerH / 2 - 0.006, v.depth - half.d + wallT - 0.002]}>
              <boxGeometry args={[v.vt * 0.94, 0.014, 0.01]} />
              <meshStandardMaterial
                color={v.spineHex}
                roughness={0.8}
                metalness={0.04}
              />
            </mesh>
            {/* tiny stitch knot near the top of each spine (오침 암시) */}
            <mesh position={[0, innerH * 0.28, v.depth - half.d + wallT - 0.004]}>
              <boxGeometry args={[v.vt * 0.5, 0.006, 0.006]} />
              <meshStandardMaterial color={0x241812} roughness={0.7} metalness={0.05} />
            </mesh>
            <mesh position={[0, -innerH * 0.24, v.depth - half.d + wallT - 0.004]}>
              <boxGeometry args={[v.vt * 0.5, 0.006, 0.006]} />
              <meshStandardMaterial color={0x241812} roughness={0.7} metalness={0.05} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ── brass corner protectors (모서리쇠) on the 4 front-face corners ── */}
      {FACE_CORNERS.map(([sx, sy], idx) => {
        return (
          <group
            key={`corner-${idx}`}
            position={[sx * (half.w - 0.004), sy * (half.h - 0.004), half.d - 0.004]}
          >
            {/* horizontal arm */}
            <mesh position={[-sx * 0.026, 0, 0]}>
              <boxGeometry args={[0.052, 0.014, 0.012]} />
              <meshStandardMaterial {...brassProps} />
            </mesh>
            {/* vertical arm */}
            <mesh position={[0, -sy * 0.022, 0]}>
              <boxGeometry args={[0.014, 0.044, 0.012]} />
              <meshStandardMaterial {...brassProps} />
            </mesh>
          </group>
        );
      })}

      {/* ── brass clasp band wrapping the case (걸쇠) ── */}
      <group>
        {/* strap across the lid + down the open face */}
        <mesh position={[w * 0.04, half.h + 0.001, 0]}>
          <boxGeometry args={[0.026, 0.004, d * 0.92]} />
          <meshStandardMaterial {...brassProps} />
        </mesh>
        {/* clasp plate biting onto the open face */}
        <mesh position={[w * 0.04, half.h - 0.03, half.d + 0.004]}>
          <boxGeometry args={[0.034, 0.058, 0.006]} />
          <meshStandardMaterial {...brassProps} />
        </mesh>
        {/* clasp pin/boss */}
        <mesh
          position={[w * 0.04, half.h - 0.04, half.d + 0.008]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.009, 0.009, 0.006, 12]} />
          <meshStandardMaterial {...brassProps} />
        </mesh>
      </group>

      {/* ── 제첨 (title slip) glued to the open face, upper-left ── */}
      {slip && (
        <mesh position={[-w * 0.24, h * 0.06, half.d + 0.003]}>
          <planeGeometry args={[w * 0.3, h * 0.62]} />
          <meshStandardMaterial
            map={slipTex}
            roughness={0.85}
            metalness={0}
            envMapIntensity={0.3}
            polygonOffset
            polygonOffsetFactor={-2}
          />
        </mesh>
      )}

      {/* ── precious sets: extra gilt edge piping along the lid rim ── */}
      {precious && (
        <>
          <mesh position={[0, half.h - 0.001, half.d - 0.002]}>
            <boxGeometry args={[w + 0.004, 0.006, 0.006]} />
            <meshStandardMaterial {...brassProps} />
          </mesh>
          <mesh position={[-half.w + 0.002, half.h - 0.001, 0]}>
            <boxGeometry args={[0.006, 0.006, d - 0.01]} />
            <meshStandardMaterial color={PALETTE.brassBright} metalness={0.95} roughness={0.22} />
          </mesh>
          <mesh position={[half.w - 0.002, half.h - 0.001, 0]}>
            <boxGeometry args={[0.006, 0.006, d - 0.01]} />
            <meshStandardMaterial color={PALETTE.brassBright} metalness={0.95} roughness={0.22} />
          </mesh>
        </>
      )}
    </group>
  );
}

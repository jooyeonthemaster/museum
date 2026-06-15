'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — 인쇄의 기원 (Printing) 세트피스  [PALETTE: 적색/주칠]
//  setPieces 구현:
//   ① woodblock-rack   — 세워진 목판이 꽂힌 원목 보관대(슬롯 선반) + 음각 판면
//   ② movable-type-tray — 황동/목활자 격자 쟁반(좌탁 위 활자판, 거꾸로 글자)
//   ③ ink-stones        — 좌탁 위 검은 벼루(연지·연당) + 먹 + 붓걸이/붓
//   ④ hanging-scrolls   — 측벽 세로 족자/탁본 3폭(한지 + 목축 + 영자/주칠 띠)
//  계약: room.position(rx,_,rz) 기준 월드좌표. 중앙 받침대 줄(z≈rz)·
//        남쪽 통로(open wall=south, z=rz+9)는 비운다. 측벽·뒷벽(북)·모서리에 배치.
//  품질 기준: SeonjangBook / RoomShell / ArtifactPedestal. 성능 절제(그림자 라이트 0).
// ════════════════════════════════════════════════════════════════
import { useMemo, useLayoutEffect, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { Float } from '@react-three/drei';
import {
  ROOM_THEMES, PALETTE, ROOM_WIDTH, ROOM_DEPTH,
} from '@/lib/constants';
import {
  woodProps, brassProps, darkBrassProps, hanjiProps,
  stoneProps, lacquerProps, darkWoodSolidProps,
} from '@/lib/materials';
import { dancheongTexture } from '@/lib/textures';
import { getQuality } from '@/lib/quality';
import type { RoomConfig } from '@/data/rooms';

type ThemeValue = (typeof ROOM_THEMES)[keyof typeof ROOM_THEMES];

const RW = ROOM_WIDTH;   // 18
const RD = ROOM_DEPTH;   // 18
const HX = RW / 2;       // 9 — wall half-span (x)
const HZ = RD / 2;       // 9 — wall half-span (z)

// hoisted constant — rubbing-scroll normal map scale (was re-allocated per render)
const RUBBING_NORMAL_SCALE = new THREE.Vector2(0.4, 0.4);

// ──────────────────────────────────────────────────────────────
//  Instancing helpers — collapse repeated sub-meshes into one
//  InstancedMesh per (geometry, material) group. Pixel-identical:
//  uses a UNIT box base + per-instance matrix (Translation·Rotation·
//  Scale) so a unit box scaled by (w,h,d) equals boxGeometry(w,h,d),
//  and optional per-instance color (material base = white, full color
//  baked into setColorAt). RNG/loop order is preserved by the caller.
// ──────────────────────────────────────────────────────────────
interface BoxInstance {
  /** local position of the box centre (same space as the original mesh) */
  pos: [number, number, number];
  /** box dimensions (becomes the per-instance scale of the unit box) */
  size: [number, number, number];
  /** optional Y rotation (radians) — matches original group rotation */
  ry?: number;
  /** optional per-instance color (hex). Omit for a single shared color. */
  color?: number;
}

/**
 * Renders a set of unit boxes as one InstancedMesh.
 * `materialProps` is spread onto a single shared meshStandardMaterial.
 * When any instance carries a `color`, per-instance instanceColor is used
 * (caller must set the material base color to white via materialProps so the
 * shader multiply reproduces the exact original color).
 */
function InstancedBoxes({
  instances, materialProps, castShadow = false, receiveShadow = false,
}: {
  instances: BoxInstance[];
  materialProps: Record<string, unknown>;
  castShadow?: boolean;
  receiveShadow?: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = instances.length;
  const useColor = useMemo(() => instances.some((b) => b.color !== undefined), [instances]);

  useLayoutEffect(() => {
    const inst = ref.current;
    if (!inst) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    const euler = new THREE.Euler();
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const b = instances[i];
      pos.set(b.pos[0], b.pos[1], b.pos[2]);
      euler.set(0, b.ry ?? 0, 0);
      q.setFromEuler(euler);
      scl.set(b.size[0], b.size[1], b.size[2]);
      m.compose(pos, q, scl);
      inst.setMatrixAt(i, m);
      if (useColor) {
        col.set(b.color ?? 0xffffff);
        inst.setColorAt(i, col);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    if (useColor && inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }, [instances, count, useColor]);

  if (count === 0) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[undefined as unknown as THREE.BufferGeometry, undefined as unknown as THREE.Material, count]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial {...materialProps} />
    </instancedMesh>
  );
}

// ──────────────────────────────────────────────────────────────
//  ① 목판 (single carved woodblock — slotted upright into the rack)
//  실제 목판: 양면 음각 판면 + 손잡이(마구리) 양끝 돌출 + 가장자리 변란.
//  carving relief는 가는 음·양각 막대 격자로 "판각된 글자 칸" 인상을 준다.
// ──────────────────────────────────────────────────────────────
function Woodblock({
  w, h, t, wood, glyphSeed, detail = 1,
}: {
  w: number; h: number; t: number;
  wood: ReturnType<typeof woodProps>; glyphSeed: number;
  /** 1 = full carving density (high). mid/low pass <1 to thin columns+rows. */
  detail?: number;
}) {
  // deterministic per-block carved column pattern (no flicker)
  const cols = useMemo(() => {
    const out: { x: number; rows: number }[] = [];
    // high: 6 columns. mid/low: fewer carved columns (form kept, detail trimmed)
    const n = Math.max(2, Math.round(6 * detail));
    let a = (glyphSeed * 2654435761) >>> 0;
    const rnd = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < n; i++) {
      const baseRows = 5 + Math.floor(rnd() * 3);
      out.push({ x: -w / 2 + (w / (n + 1)) * (i + 1), rows: Math.max(3, Math.round(baseRows * detail)) });
    }
    return out;
  }, [w, glyphSeed, detail]);

  // 변란 frame bars + 판각 glyph rows collapsed into per-material instance
  // sets (matrices in the block's local space; face z-offset baked in).
  // frame: shared woodLight material (roughness 0.55 / metalness 0.04).
  // glyphs: shared woodDark material (roughness 0.7 / metalness 0.03).
  const { frameInstances, glyphInstances } = useMemo(() => {
    const frame: BoxInstance[] = [];
    const glyph: BoxInstance[] = [];
    const faces = detail <= 0.5 ? [1] : [1, -1];
    for (const s of faces) {
      const faceZ = (s * t) / 2 + s * 0.004;
      // 4 border bars
      ([[0, h / 2 - 0.018, w - 0.05, 0.02], [0, -h / 2 + 0.018, w - 0.05, 0.02],
        [-w / 2 + 0.018, 0, 0.02, h - 0.05], [w / 2 - 0.018, 0, 0.02, h - 0.05]] as const).forEach(
        ([px, py, bw, bh]) => {
          frame.push({ pos: [px, py, faceZ], size: [bw, bh, 0.008] });
        }
      );
      // carved glyph columns (thin incised tick marks)
      for (const c of cols) {
        for (let r = 0; r < c.rows; r++) {
          const gy = h / 2 - 0.09 - (r * (h - 0.2)) / c.rows;
          glyph.push({
            pos: [c.x, gy, faceZ - 0.003],
            size: [w / 9, (h - 0.2) / c.rows - 0.012, 0.006],
          });
        }
      }
    }
    return { frameInstances: frame, glyphInstances: glyph };
  }, [cols, w, h, t, detail]);

  return (
    <group>
      {/* 판목 본체 (the plank body) */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, t]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      {/* 변란 (carved border frame, raised) — front & back, instanced.
          low(detail≤0.5): back face hidden (never seen against rack/wall) → front only. */}
      <InstancedBoxes
        instances={frameInstances}
        materialProps={{ color: PALETTE.woodLight, roughness: 0.55, metalness: 0.04 }}
      />
      {/* 판각된 글자 칸 (carved glyph columns: thin incised tick marks), instanced */}
      <InstancedBoxes
        instances={glyphInstances}
        materialProps={{ color: PALETTE.woodDark, roughness: 0.7, metalness: 0.03 }}
      />
      {/* 마구리 (end handles — protrude past the print area on both sides) */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * (w / 2 + 0.05)), 0, 0]} castShadow>
          <boxGeometry args={[0.1, h + 0.06, t + 0.03]} />
          <meshStandardMaterial color={PALETTE.woodDark} roughness={0.5} metalness={0.05} />
        </mesh>
      ))}
    </group>
  );
}

// ──────────────────────────────────────────────────────────────
//  ① 목판 보관대 (woodblock storage rack) — slotted shelf of uprights
// ──────────────────────────────────────────────────────────────
function WoodblockRack({
  wood, blockCount = 9, detail = 1,
}: {
  wood: ReturnType<typeof woodProps>;
  /** how many upright blocks fill the rack (high 9, mid/low fewer, evenly spaced) */
  blockCount?: number;
  /** carving density forwarded to each Woodblock */
  detail?: number;
}) {
  const W = 2.7, H = 1.9, D = 1.0;
  const post = 0.1;
  const blocks = useMemo(() => {
    const n = Math.max(2, Math.min(9, Math.round(blockCount)));
    // keep the rack span filled regardless of count (spacing stretches across W)
    const step = n > 1 ? (W - 0.68) / (n - 1) : 0;
    return Array.from({ length: n }).map((_, i) => ({
      x: -W / 2 + 0.34 + i * step,
      tilt: ((i * 37) % 7 - 3) * 0.006,
      seed: i * 13 + 5,
    }));
  }, [blockCount]);

  return (
    <group>
      {/* side posts */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (W / 2 - post / 2), H / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[post, H, D]} />
          <meshStandardMaterial {...wood} />
        </mesh>
      ))}
      {/* back panel */}
      <mesh position={[0, H / 2, -D / 2 + 0.03]} receiveShadow>
        <boxGeometry args={[W - post, H, 0.06]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      {/* top crown + base sill */}
      <mesh position={[0, H + 0.05, 0]} castShadow>
        <boxGeometry args={[W + 0.1, 0.12, D + 0.08]} />
        <meshStandardMaterial color={PALETTE.woodDark} roughness={0.5} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
        <boxGeometry args={[W + 0.06, 0.18, D + 0.04]} />
        <meshStandardMaterial color={PALETTE.woodDark} roughness={0.55} metalness={0.05} />
      </mesh>
      {/* mid shelf + slotting divider rail */}
      <mesh position={[0, 0.2, D / 2 - 0.18]}>
        <boxGeometry args={[W - 0.22, 0.05, 0.07]} />
        <meshStandardMaterial color={PALETTE.woodLight} roughness={0.5} metalness={0.04} />
      </mesh>
      {/* dancheong-toned brass plaque on the crown */}
      <mesh position={[0, H + 0.05, D / 2 + 0.045]}>
        <boxGeometry args={[0.62, 0.09, 0.012]} />
        <meshStandardMaterial {...darkBrassProps} />
      </mesh>

      {/* upright woodblocks slotted in */}
      {blocks.map((b, i) => (
        <group key={i} position={[b.x, 0.18 + 0.78, 0.02]} rotation={[0, 0, b.tilt]}>
          <Woodblock w={0.62} h={1.42} t={0.072} wood={wood} glyphSeed={b.seed} detail={detail} />
        </group>
      ))}
    </group>
  );
}

// ──────────────────────────────────────────────────────────────
//  좌탁 (low table) — shared base for the type-tray and ink set
// ──────────────────────────────────────────────────────────────
function LowTable({
  w, d, h, wood,
}: { w: number; d: number; h: number; wood: ReturnType<typeof woodProps> }) {
  const apron = 0.07;
  return (
    <group>
      {/* top */}
      <mesh position={[0, h, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.06, d]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      {/* lacquered edge bead */}
      <mesh position={[0, h + 0.035, 0]}>
        <boxGeometry args={[w + 0.02, 0.012, d + 0.02]} />
        <meshStandardMaterial {...lacquerProps} />
      </mesh>
      {/* aprons */}
      {[[0, h - 0.07, d / 2 - apron / 2, w - 0.1, apron, apron],
        [0, h - 0.07, -d / 2 + apron / 2, w - 0.1, apron, apron]].map((a, i) => (
        <mesh key={i} position={[a[0], a[1], a[2]]}>
          <boxGeometry args={[a[3], a[4], a[5]]} />
          <meshStandardMaterial {...darkWoodSolidProps} />
        </mesh>
      ))}
      {/* legs (slightly splayed 호족형) */}
      {([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([sx, sz], i) => (
        <mesh key={i} position={[sx * (w / 2 - 0.08), (h - 0.05) / 2, sz * (d / 2 - 0.08)]} castShadow>
          <boxGeometry args={[0.06, h - 0.05, 0.06]} />
          <meshStandardMaterial color={PALETTE.woodDark} roughness={0.5} metalness={0.05} />
        </mesh>
      ))}
    </group>
  );
}

// ──────────────────────────────────────────────────────────────
//  ② 활자판 (movable-type tray) — brass grid tray packed with type sorts
//  실제 활자: 작은 직육면체, 윗면에 거꾸로 새긴 글자. 금속활자(황동)+목활자 혼합.
// ──────────────────────────────────────────────────────────────
function MovableTypeTray({
  wood, cols = 11, rows = 7,
}: {
  wood: ReturnType<typeof woodProps>;
  /** grid resolution. high 11×7 (77 cells). mid/low coarser → fewer, larger sorts. */
  cols?: number;
  rows?: number;
}) {
  const W = 0.96, D = 0.66, wall = 0.03, rim = 0.05;
  const cw = (W - wall * 2) / cols, cd = (D - wall * 2) / rows;

  const sorts = useMemo(() => {
    const out: { x: number; z: number; metal: boolean; h: number; r: number }[] = [];
    let a = 0x9e3779b9 >>> 0;
    const rnd = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        if (rnd() < 0.12) continue; // a few empty cells (being composed)
        out.push({
          x: -W / 2 + wall + cw * (i + 0.5),
          z: -D / 2 + wall + cd * (j + 0.5),
          metal: rnd() < 0.55,
          h: 0.05 + rnd() * 0.012,
          r: (rnd() - 0.5) * 0.08,
        });
      }
    }
    return out;
  }, [cw, cd, cols, rows]);

  // The type sorts collapsed into 4 InstancedMeshes grouped by MATERIAL:
  //  • brass body  (darkBrassProps)     — castShadow, height-scaled box
  //  • wood  body  (woodLight)          — castShadow, height-scaled box
  //  • brass face  (brassBright glyph)  — raised ridge cross on top
  //  • wood  face  (woodDark glyph)
  // Per-instance Y rotation (s.r) + height scale baked into the matrix.
  // Body local centre = [s.x, s.h/2+0.02, s.z]; face is offset +[0,s.h/2+0.002,0]
  // (vertical offset, unaffected by the Y rotation) → world [s.x, s.h+0.022, s.z].
  const sortGroups = useMemo(() => {
    const brassBody: BoxInstance[] = [];
    const woodBody: BoxInstance[] = [];
    const brassFace: BoxInstance[] = [];
    const woodFace: BoxInstance[] = [];
    for (const s of sorts) {
      const body: BoxInstance = {
        pos: [s.x, s.h / 2 + 0.02, s.z], size: [cw * 0.82, s.h, cd * 0.82], ry: s.r,
      };
      const face: BoxInstance = {
        pos: [s.x, s.h / 2 + 0.02 + s.h / 2 + 0.002, s.z], size: [cw * 0.4, 0.004, cd * 0.5], ry: s.r,
      };
      if (s.metal) { brassBody.push(body); brassFace.push(face); }
      else { woodBody.push(body); woodFace.push(face); }
    }
    return { brassBody, woodBody, brassFace, woodFace };
  }, [sorts, cw, cd]);

  return (
    <group>
      {/* tray base */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[W, 0.04, D]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      {/* tray rim walls (4) */}
      {[[0, (D - wall) / 2, W, wall], [0, -(D - wall) / 2, W, wall]].map((r, i) => (
        <mesh key={`h${i}`} position={[r[0], rim / 2, r[1]]}>
          <boxGeometry args={[r[2], rim, r[3]]} />
          <meshStandardMaterial color={PALETTE.woodDark} roughness={0.5} metalness={0.05} />
        </mesh>
      ))}
      {[[(W - wall) / 2, 0, wall, D], [-(W - wall) / 2, 0, wall, D]].map((r, i) => (
        <mesh key={`v${i}`} position={[r[0], rim / 2, r[1]]}>
          <boxGeometry args={[r[2], rim, r[3]]} />
          <meshStandardMaterial color={PALETTE.woodDark} roughness={0.5} metalness={0.05} />
        </mesh>
      ))}
      {/* brass corner mounts */}
      {([[1, 1], [-1, 1], [1, -1], [-1, -1]] as const).map(([sx, sz], i) => (
        <mesh key={i} position={[sx * (W / 2 - 0.02), rim, sz * (D / 2 - 0.02)]}>
          <boxGeometry args={[0.05, 0.012, 0.05]} />
          <meshStandardMaterial {...brassProps} />
        </mesh>
      ))}
      {/* the type sorts — metal (brass) + wood, packed in the grid.
          collapsed into 4 InstancedMeshes grouped by material (body vs glyph
          face, brass vs wood). bodies cast shadow; glyph faces do not. */}
      <InstancedBoxes
        instances={sortGroups.brassBody}
        materialProps={{ ...darkBrassProps }}
        castShadow
      />
      <InstancedBoxes
        instances={sortGroups.woodBody}
        materialProps={{ color: PALETTE.woodLight, roughness: 0.62, metalness: 0.05 }}
        castShadow
      />
      <InstancedBoxes
        instances={sortGroups.brassFace}
        materialProps={{ color: PALETTE.brassBright, metalness: 0.9, roughness: 0.3 }}
      />
      <InstancedBoxes
        instances={sortGroups.woodFace}
        materialProps={{ color: PALETTE.woodDark, metalness: 0.05, roughness: 0.7 }}
      />
    </group>
  );
}

// ──────────────────────────────────────────────────────────────
//  ③ 벼루·먹·붓 (ink set) — black inkstone + ink stick + brush rest
// ──────────────────────────────────────────────────────────────
function InkSet() {
  // near-black slate inkstone — preset builder hoisted into useMemo (constant inputs)
  const stone = useMemo(() => stoneProps(0x1a1714, 2), []);

  return (
    <group>
      {/* 벼루 (inkstone slab) */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.34, 0.05, 0.22]} />
        <meshStandardMaterial {...stone} />
      </mesh>
      {/* 연지 (the ink well — a darkened recess with a glossy ink pool) */}
      <mesh position={[0.07, 0.026, 0]}>
        <cylinderGeometry args={[0.06, 0.07, 0.02, 24]} />
        <meshStandardMaterial color={PALETTE.ink} roughness={0.2} metalness={0.1} />
      </mesh>
      {/* 연당 (grinding flat — subtle raised lip around it) */}
      <mesh position={[-0.06, 0.027, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.04, 0.1, 24]} />
        <meshStandardMaterial color={0x0d0a07} roughness={0.35} metalness={0.05} side={THREE.DoubleSide} />
      </mesh>
      {/* wet ink sheen pool */}
      <mesh position={[0.07, 0.037, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.052, 20]} />
        <meshStandardMaterial color={0x05040a} roughness={0.08} metalness={0.2} envMapIntensity={1.2} />
      </mesh>

      {/* 먹 (ink stick) resting on the stone, lacquered with gilt end */}
      <group position={[-0.06, 0.062, 0.02]} rotation={[0, 0.4, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.13, 0.024, 0.03]} />
          <meshStandardMaterial color={0x100c08} roughness={0.45} metalness={0.08} />
        </mesh>
        <mesh position={[0.065, 0, 0]}>
          <boxGeometry args={[0.006, 0.024, 0.03]} />
          <meshStandardMaterial {...brassProps} />
        </mesh>
      </group>

      {/* 붓걸이 (brush rest) — a small ridged wooden bridge */}
      <group position={[-0.05, 0.0, -0.14]}>
        <mesh position={[0, 0.05, 0]} castShadow>
          <boxGeometry args={[0.28, 0.012, 0.03]} />
          <meshStandardMaterial color={PALETTE.woodDark} roughness={0.5} metalness={0.05} />
        </mesh>
        {[-0.1, 0, 0.1].map((rx, i) => (
          <mesh key={i} position={[rx, 0.028, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.044, 10]} />
            <meshStandardMaterial color={PALETTE.woodMid} roughness={0.55} metalness={0.05} />
          </mesh>
        ))}
      </group>

      {/* 붓 (two writing brushes laid flat across the brush rest) */}
      {[{ z: -0.105, len: 0.3, tip: PALETTE.ink }, { z: -0.155, len: 0.26, tip: 0x2a1d12 }].map((br, i) => (
        <group key={`b${i}`} position={[0.0, 0.07, br.z]} rotation={[Math.PI / 2, 0, (i === 0 ? 0.04 : -0.05)]}>
          {/* handle (bamboo) */}
          <mesh castShadow>
            <cylinderGeometry args={[0.0085, 0.0095, br.len, 12]} />
            <meshStandardMaterial color={PALETTE.woodLight} roughness={0.5} metalness={0.04} />
          </mesh>
          {/* brass ferrule */}
          <mesh position={[0, -br.len / 2 + 0.018, 0]}>
            <cylinderGeometry args={[0.011, 0.011, 0.02, 12]} />
            <meshStandardMaterial {...brassProps} />
          </mesh>
          {/* bristle tuft (tapered cone) */}
          <mesh position={[0, -br.len / 2 - 0.03, 0]}>
            <coneGeometry args={[0.012, 0.07, 14]} />
            <meshStandardMaterial color={br.tip} roughness={0.85} metalness={0} />
          </mesh>
        </group>
      ))}

      {/* 연적 (water dropper) — small celadon-toned vessel */}
      <mesh position={[0.22, 0.05, -0.05]} castShadow>
        <sphereGeometry args={[0.045, 18, 14]} />
        <meshStandardMaterial color={PALETTE.dcTeal} roughness={0.25} metalness={0.1} envMapIntensity={0.9} />
      </mesh>
    </group>
  );
}

// ──────────────────────────────────────────────────────────────
//  ④ 족자 / 탁본 (hanging scroll) — wall-mounted vertical hanji panel
//  목축(roller) 상하 + 한지 본지(탁본 검은 바탕에 음각 흰 글자 인상)
//  + 주칠/단청 띠(천두 川頭) + 풍대(끈).
// ──────────────────────────────────────────────────────────────
function HangingScroll({
  w, h, paper, dcTex, rubbing = false, detail = 1,
}: {
  w: number; h: number;
  paper: ReturnType<typeof hanjiProps>;
  dcTex: THREE.Texture;
  rubbing?: boolean;
  /** faux-text density. 1 = high (5 cols × 9 rows). mid/low thin it. */
  detail?: number;
}) {
  // faux carved/rubbed columns of text on the paper face
  const lines = useMemo(() => {
    const arr: { x: number; n: number }[] = [];
    const nCols = Math.max(2, Math.round(5 * detail));
    const nRows = Math.max(4, Math.round(9 * detail));
    for (let i = 0; i < nCols; i++) arr.push({ x: -w / 2 + (w / (nCols + 1)) * (i + 1), n: nRows });
    return arr;
  }, [w, detail]);

  return (
    <group>
      {/* 본지 (the paper field) */}
      <mesh receiveShadow>
        <planeGeometry args={[w, h]} />
        {rubbing ? (
          // 탁본: dark inked ground, hanji fibre normal map kept as subtle relief
          <meshStandardMaterial
            color={0x1c1712}
            normalMap={paper.normalMap}
            normalScale={RUBBING_NORMAL_SCALE}
            roughness={0.92}
            metalness={0}
            envMapIntensity={0.25}
          />
        ) : (
          <meshStandardMaterial {...paper} />
        )}
      </mesh>

      {/* vertical text columns (incised marks) */}
      {lines.map((c, ci) => (
        <group key={ci} position={[c.x, 0, 0.004]}>
          {Array.from({ length: c.n }).map((_, r) => {
            const gy = h / 2 - h * 0.12 - (r * (h * 0.76)) / c.n;
            return (
              <mesh key={r} position={[0, gy, 0]}>
                <planeGeometry args={[w * 0.07, (h * 0.76) / c.n - h * 0.012]} />
                <meshStandardMaterial
                  color={rubbing ? PALETTE.hanjiDim : PALETTE.ink}
                  roughness={0.9}
                  metalness={0}
                  transparent
                  opacity={rubbing ? 0.55 : 0.78}
                />
              </mesh>
            );
          })}
        </group>
      ))}

      {/* 천두 (dancheong silk band) at the top of the mounting */}
      <mesh position={[0, h / 2 - 0.06, 0.006]}>
        <planeGeometry args={[w, 0.12]} />
        <meshStandardMaterial map={dcTex} roughness={0.6} metalness={0.05} />
      </mesh>

      {/* 목축 (top & bottom wooden rollers) with brass end caps */}
      {[h / 2 + 0.02, -h / 2 - 0.02].map((ry, i) => (
        <group key={i} position={[0, ry, 0.01]} rotation={[0, 0, Math.PI / 2]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.028, 0.028, w + 0.18, 16]} />
            <meshStandardMaterial color={PALETTE.woodDark} roughness={0.5} metalness={0.05} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * (w / 2 + 0.09), 0, 0]}>
              <cylinderGeometry args={[0.034, 0.034, 0.04, 16]} />
              <meshStandardMaterial {...brassProps} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 풍대 (hanging cords from the top roller) */}
      {[-w * 0.25, w * 0.25].map((cx, i) => (
        <mesh key={i} position={[cx, h / 2 + 0.16, 0.01]}>
          <cylinderGeometry args={[0.004, 0.004, 0.26, 6]} />
          <meshStandardMaterial color={PALETTE.lacquer} roughness={0.7} metalness={0.05} />
        </mesh>
      ))}
    </group>
  );
}

// ──────────────────────────────────────────────────────────────
//  MaybeFloat — Float on high/mid, static passthrough group on low.
//  (drops a useFrame subscriber per scroll on low without moving geometry.)
// ──────────────────────────────────────────────────────────────
function MaybeFloat({
  animate, speed, floatIntensity, floatingRange, children,
}: {
  animate: boolean;
  speed: number;
  floatIntensity: number;
  floatingRange: [number, number];
  children: ReactNode;
}) {
  if (!animate) return <group>{children}</group>;
  return (
    <Float
      speed={speed}
      rotationIntensity={0}
      floatIntensity={floatIntensity}
      floatingRange={floatingRange}
    >
      {children}
    </Float>
  );
}

// ════════════════════════════════════════════════════════════════
//  PrintingSet — assembles the room dressing in world space
// ════════════════════════════════════════════════════════════════
export default function PrintingSet({ room, theme }: { room: RoomConfig; theme: ThemeValue }) {
  const [rx, , rz] = room.position;

  // ── adaptive cost levers (high = identical to before; mid/low trim detail) ──
  const q = getQuality();
  // carving/text density forwarded to dense sub-meshes
  const detail = q.tier === 'high' ? 1 : q.tier === 'mid' ? 0.7 : 0.5;
  // upright woodblocks per rack: high 9, mid 6, low 4
  const rackBlocks = q.tier === 'high' ? 9 : q.tier === 'mid' ? 6 : 4;
  // movable-type grid resolution (high 11×7=77 cells → coarser on mobile)
  const trayCols = q.tier === 'high' ? 11 : q.tier === 'mid' ? 8 : 6;
  const trayRows = q.tier === 'high' ? 7 : q.tier === 'mid' ? 5 : 4;
  // Float (useFrame) kept on high/mid; static on low to drop per-frame work
  const animate = q.tier !== 'low';

  // warm reddish woodblock-grade wood (cherry/pear printing block tone)
  const blockWood = useMemo(
    () => woodProps(PALETTE.woodMid, PALETTE.woodDark, 1, 4),
    []
  );
  const trayWood = useMemo(
    () => woodProps(PALETTE.woodLight, PALETTE.woodMid, 1, 3),
    []
  );
  const paper = useMemo(() => hanjiProps(PALETTE.hanji, 1), []);

  const dcTex = useMemo(
    () => dancheongTexture(theme.dancheong, PALETTE.hanji, PALETTE.dcGold, 3),
    [theme.dancheong]
  );

  // inset distances from walls
  const wallInset = 0.5;

  return (
    <group>
      {/* ─────────────── ① 목판 보관대 — NORTH wall, left of center ─────────────── */}
      <group position={[rx - 4.6, 0, rz - HZ + wallInset + 0.5]} rotation={[0, 0, 0]}>
        <WoodblockRack wood={blockWood} blockCount={rackBlocks} detail={detail} />
        {/* warm low accent (cheap, no shadow, short range) — gated on mid/low */}
        {q.setPieceLights && (
          <pointLight position={[0, 2.0, 1.0]} intensity={0.9} distance={4.2} color={theme.light} />
        )}
      </group>

      {/* ─────────────── ①(b) second smaller rack — NORTH wall, right of center ── */}
      <group position={[rx + 4.8, 0, rz - HZ + wallInset + 0.6]}>
        <WoodblockRack wood={blockWood} blockCount={rackBlocks} detail={detail} />
      </group>

      {/* ─────────────── ② 활자판 (좌탁 위) — WEST wall ─────────────── */}
      <group position={[rx - HX + wallInset + 0.5, 0, rz - 2.2]} rotation={[0, Math.PI / 2, 0]}>
        <LowTable w={1.5} d={0.95} h={0.52} wood={trayWood} />
        <group position={[0, 0.55, 0]}>
          <MovableTypeTray wood={trayWood} cols={trayCols} rows={trayRows} />
        </group>
        {/* a single composed block leaning against the table */}
        <group position={[0.62, 0.78, 0.18]} rotation={[0, 0, -0.18]}>
          <Woodblock w={0.5} h={1.1} t={0.06} wood={blockWood} glyphSeed={91} detail={detail} />
        </group>
        {q.setPieceLights && (
          <pointLight position={[0, 1.5, 0.8]} intensity={0.8} distance={3.6} color={theme.light} />
        )}
      </group>

      {/* ─────────────── ③ 벼루·먹·붓 (좌탁 위) — EAST wall ─────────────── */}
      <group position={[rx + HX - wallInset - 0.5, 0, rz + 2.0]} rotation={[0, -Math.PI / 2, 0]}>
        <LowTable w={1.35} d={0.85} h={0.5} wood={trayWood} />
        <group position={[-0.1, 0.532, 0]}>
          <InkSet />
        </group>
        {/* a few stacked sheets of fresh hanji to print on */}
        <group position={[0.42, 0.55, -0.05]} rotation={[0, 0.12, 0]}>
          {[0, 1, 2, 3].map((k) => (
            <mesh key={k} position={[0, k * 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
              <planeGeometry args={[0.28, 0.38]} />
              <meshStandardMaterial {...paper} side={THREE.DoubleSide} />
            </mesh>
          ))}
        </group>
        {q.setPieceLights && (
          <pointLight position={[0, 1.4, 0.8]} intensity={0.8} distance={3.6} color={theme.light} />
        )}
      </group>

      {/* ─────────────── ④ 족자/탁본 — WEST & EAST side walls + NORTH ─────────────── */}
      {/* WEST wall, two scrolls flanking the type table */}
      <group position={[rx - HX + 0.12, 3.3, rz + 3.2]} rotation={[0, Math.PI / 2, 0]}>
        <MaybeFloat animate={animate} speed={1.1} floatIntensity={0.12} floatingRange={[-0.01, 0.01]}>
          <HangingScroll w={1.0} h={2.6} paper={paper} dcTex={dcTex} detail={detail} />
        </MaybeFloat>
      </group>
      <group position={[rx - HX + 0.12, 3.1, rz - 1.0]} rotation={[0, Math.PI / 2, 0]}>
        <HangingScroll w={0.9} h={2.3} paper={paper} dcTex={dcTex} rubbing detail={detail} />
      </group>

      {/* EAST wall, one tall rubbing (탁본) */}
      <group position={[rx + HX - 0.12, 3.3, rz - 3.0]} rotation={[0, -Math.PI / 2, 0]}>
        <MaybeFloat animate={animate} speed={1.0} floatIntensity={0.1} floatingRange={[-0.008, 0.008]}>
          <HangingScroll w={1.05} h={2.7} paper={paper} dcTex={dcTex} rubbing detail={detail} />
        </MaybeFloat>
      </group>

      {/* NORTH wall center — a wide rubbing between the two racks */}
      <group position={[rx, 3.5, rz - HZ + 0.12]} rotation={[0, 0, 0]}>
        <HangingScroll w={1.2} h={2.4} paper={paper} dcTex={dcTex} rubbing detail={detail} />
      </group>

      {/* subtle lacquer accent strip on the floor along the north display line */}
      <mesh position={[rx, 0.02, rz - HZ + 1.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[RW - 3.5, 0.06]} />
        <meshStandardMaterial {...lacquerProps} />
      </mesh>
    </group>
  );
}

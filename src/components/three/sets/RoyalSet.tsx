'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — 왕실 기록 (Royal / 군청) 세트피스  [REBUILD — 견본 등급]
//  setPieces 4종:
//   ① archive-cabinets — 서고 책장(키 큰 원목, 권질 빼곡: 실록의 방대함)
//   ② royal-banner     — 어진/왕실 깃발(군청 비단 + 금자수 세로 현수막)
//   ③ lacquer-chests   — 주칠 함(붉은 옻칠 + 황동 장석)
//   ④ throne-dais      — 낮은 단(군청 융단 + 황동 모서리)
//  무드: 군청·금 위엄. 계약 — 중앙 받침대 줄(local x≈-1.6)·동쪽 통로(open=east)
//  비우고, 서벽(back, local x=-9)/측벽(±z)/모서리에 배치. rx,rz 오프셋.
//  견본 품질: SeonjangBook / RoomShell. 공용 엔진만 사용(새 API 금지).
// ════════════════════════════════════════════════════════════════
import { useMemo, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  ROOM_WIDTH, ROOM_HEIGHT, ROOM_DEPTH, PALETTE, ROOM_THEMES,
} from '@/lib/constants';
import {
  woodProps, fabricProps, brassProps, darkBrassProps,
  lacquerProps, hanjiProps, darkWoodSolidProps,
} from '@/lib/materials';
import { titleSlipTexture } from '@/lib/textures';
import { getQuality } from '@/lib/quality';
import type { RoomConfig } from '@/data/rooms';

type ThemeValue = (typeof ROOM_THEMES)[keyof typeof ROOM_THEMES];

const RW = ROOM_WIDTH, RH = ROOM_HEIGHT, RD = ROOM_DEPTH;
const HALF_W = RW / 2;   // 9  — local west wall at -HALF_W
const HALF_D = RD / 2;   // 9
const NAVY = PALETTE.dcNavy;          // 군청 액센트
const NAVY_DEEP = 0x223a6a;           // 깊은 군청(theme.fabric 계열)

// deterministic prng for filling shelves naturally
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ────────────────────────────────────────────────────────────────
//  ① 서고 책장 — tall wood cabinet packed with bound-volume blocks
//     실록 1,893권의 위용을 권질 스택으로 표현. 4단 선반.
// ────────────────────────────────────────────────────────────────
// detail 2 = high(5 meshes, 기존 동일) · 1 = mid(3 meshes) · 0 = low(2 meshes)
// high는 시각 동일. mid/low는 얇은 장식 메시(스파인 wrap·제목 슬립·하단 cover)를
// 떨궈 권질당 드로우콜을 5→3→2로 감축. 형태(권질 스택)·색(cover/tone)은 유지.
//
// ★ INSTANCED REBUILD: 한 책장의 모든 선반 권질을 모아 sub-mesh-type 별로 단일
// InstancedMesh 1개씩(pageBlock/coverTop/coverBottom/spineWrap/titleSlip)으로 그린다.
// per-instance: matrix(unit geom × box dims, + h 의존 local offset) + setColorAt(cover/tone).
// material base color = white(0xffffff)로 두면 shader가 material.color × instanceColor 라
// 원본 solid color(맵 없음)와 픽셀 동일. transparent 없음·rotation 없음(순수 translate+scale).

// 한 책장의 권질 1개 (cabinet-local base 위치 + 치수 + 색).
interface VolInstance {
  bx: number; by: number; bz: number;     // cabinet-local base center of the volume <group>
  w: number; h: number; d: number;
  cover: number; tone: number;
}

// 공유 unit geometry — (1,1,1) 박스를 box dims로 스케일하면 boxGeometry(w,h,d)와 동일.
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
// titleSlip 은 planeGeometry(w,h) — XY 평면. unit plane(1,1)을 (sw,sh,1)로 스케일.
const UNIT_PLANE = new THREE.PlaneGeometry(1, 1);

// 하나의 sub-mesh-type 을 InstancedMesh 1개로 렌더. 각 인스턴스의 색은 colorOf(v).
function VolumeSubInstanced({
  vols, geometry, colorOf,
  scaleOf, offsetOf, roughness, envMapIntensity, castShadow, receiveShadow,
}: {
  vols: VolInstance[];
  geometry: THREE.BufferGeometry;
  colorOf: (v: VolInstance) => number;
  scaleOf: (v: VolInstance) => [number, number, number];
  offsetOf: (v: VolInstance) => [number, number, number];   // local offset added on top of base
  roughness: number;
  envMapIntensity: number;
  castShadow: boolean;
  receiveShadow: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const count = vols.length;

  useLayoutEffect(() => {
    const inst = ref.current;
    if (!inst) return;
    const m = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();   // identity — 원본에 sub-mesh rotation 없음
    const scl = new THREE.Vector3();
    const col = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const v = vols[i];
      const [ox, oy, oz] = offsetOf(v);
      const [sx, sy, sz] = scaleOf(v);
      pos.set(v.bx + ox, v.by + oy, v.bz + oz);
      scl.set(sx, sy, sz);
      m.compose(pos, quat, scl);
      inst.setMatrixAt(i, m);
      inst.setColorAt(i, col.set(colorOf(v)));
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }, [vols, count, colorOf, scaleOf, offsetOf]);

  if (count === 0) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, undefined as unknown as THREE.Material, count]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    >
      {/* base color white → instanceColor 가 곧 원본 solid color (맵 없음, 픽셀 동일) */}
      <meshStandardMaterial color={0xffffff} roughness={roughness} metalness={0} envMapIntensity={envMapIntensity} />
    </instancedMesh>
  );
}

// 한 책장의 전체 권질(모든 선반)을 sub-mesh-type 별 InstancedMesh 로 렌더.
// volDetail: high 2(5 type) · mid 1(3 type) · low 0(2 type) — 원본 detail 게이팅과 동일.
function VolumeBlocksInstanced({ vols, detail }: { vols: VolInstance[]; detail: number }) {
  return (
    <>
      {/* page block (한지 단면) — tone, castShadow+receiveShadow */}
      <VolumeSubInstanced
        vols={vols}
        geometry={UNIT_BOX}
        colorOf={(v) => v.tone}
        scaleOf={(v) => [v.w * 0.97, v.h * 0.84, v.d * 0.97]}
        offsetOf={() => [0, 0, 0]}
        roughness={0.95}
        envMapIntensity={0.22}
        castShadow
        receiveShadow={true}
      />
      {/* cloth cover top — cover, castShadow only */}
      <VolumeSubInstanced
        vols={vols}
        geometry={UNIT_BOX}
        colorOf={(v) => v.cover}
        scaleOf={(v) => [v.w, v.h * 0.16, v.d]}
        offsetOf={(v) => [0, v.h * 0.5 - v.h * 0.08, 0]}
        roughness={0.82}
        envMapIntensity={0.3}
        castShadow
        receiveShadow={false}
      />
      {/* cloth cover bottom (mid/high) — cover, no shadow */}
      {detail >= 1 && (
        <VolumeSubInstanced
          vols={vols}
          geometry={UNIT_BOX}
          colorOf={(v) => v.cover}
          scaleOf={(v) => [v.w, v.h * 0.16, v.d]}
          offsetOf={(v) => [0, -v.h * 0.5 + v.h * 0.08, 0]}
          roughness={0.82}
          envMapIntensity={0.3}
          castShadow={false}
          receiveShadow={false}
        />
      )}
      {/* spine wrap on the visible (+z) fore-edge (high only) — cover, no shadow */}
      {detail >= 2 && (
        <VolumeSubInstanced
          vols={vols}
          geometry={UNIT_BOX}
          colorOf={(v) => v.cover}
          scaleOf={(v) => [v.w, v.h * 0.9, 0.012]}
          offsetOf={(v) => [0, 0, v.d / 2 + 0.004]}
          roughness={0.8}
          envMapIntensity={0.3}
          castShadow={false}
          receiveShadow={false}
        />
      )}
      {/* tiny cream title slip on the spine (high only) — PALETTE.hanji(상수), plane, no shadow */}
      {detail >= 2 && (
        <VolumeSubInstanced
          vols={vols}
          geometry={UNIT_PLANE}
          colorOf={() => PALETTE.hanji}
          scaleOf={(v) => [v.w * 0.22, v.h * 0.62, 1]}
          offsetOf={(v) => [v.w * 0.18, 0, v.d / 2 + 0.012]}
          roughness={0.85}
          envMapIntensity={0.3}
          castShadow={false}
          receiveShadow={false}
        />
      )}
    </>
  );
}

function ArchiveCabinet({
  position, rot, slipTex, shelfCount, volDetail, volStep,
}: {
  position: [number, number, number]; rot: number; slipTex: THREE.Texture;
  // tier knobs — high: 4/2/0.018 (기존 동일) · mid/low: 단 수·디테일·간격을 키워 권질 감축
  shelfCount: number; volDetail: number; volStep: number;
}) {
  const frame = useMemo(() => woodProps(PALETTE.woodMid, PALETTE.woodDark, 1, 4), []);
  const back = useMemo(() => woodProps(PALETTE.woodDark, PALETTE.ink, 1, 3), []);

  const CW = 2.6;        // cabinet width (along local z when rot=0 faces +x... handled by rot)
  const CH = RH - 1.0;   // tall, near ceiling
  const CD = 0.62;       // depth from wall
  // carcass는 항상 4단 비율로 그려 위용 유지. 권질은 shelfCount 만큼만 채운다.
  const SHELVES = 4;
  const wallT = 0.07;
  const innerW = CW - wallT * 2;
  const innerH = CH - 0.5;
  const shelfGap = innerH / SHELVES;

  // pre-roll volume rows per shelf (packed 권질)
  const shelves = useMemo(() => {
    const rand = rng(Math.floor(position[2] * 53 + 17));
    const out: { y: number; vols: { x: number; w: number; h: number; d: number; cover: number; tone: number }[] }[] = [];
    const covers = [NAVY, NAVY_DEEP, 0x2a2a5a, 0x2e3858, PALETTE.lacquer];
    const tones = [0xd0c8b8, 0xccc4b4, 0xd4ccbc, 0xd8d0c0];
    for (let s = 0; s < SHELVES; s++) {
      const baseY = -innerH / 2 + shelfGap * s + 0.02;
      const stackH = shelfGap * 0.62;
      const vols: { x: number; w: number; h: number; d: number; cover: number; tone: number }[] = [];
      // mid/low: 상단 선반부터 권질을 비워 드로우콜 감축(아래 선반 위용은 유지).
      const filled = s >= SHELVES - shelfCount;
      let cx = -innerW / 2 + 0.12;
      let guard = 0;
      while (filled && cx < innerW / 2 - 0.18 && guard < 40) {
        const w = 0.18 + rand() * 0.14;     // stack footprint along shelf
        const h = stackH * (0.7 + rand() * 0.3);
        const d = CD * (0.62 + rand() * 0.2);
        vols.push({
          x: cx + w / 2,
          w, h, d,
          cover: covers[Math.floor(rand() * covers.length)],
          tone: tones[Math.floor(rand() * tones.length)],
        });
        // volStep 가산 간격: mid/low에서 권질 폭을 키워 선반당 권 수 감소
        cx += w + volStep;
        guard++;
      }
      out.push({ y: baseY, vols });
    }
    return out;
  }, [position, innerW, innerH, shelfGap, shelfCount, volStep]);

  // ── flatten all shelves' 권질 into one instance list (cabinet-local base) ──
  // 원본 nesting: shelf group [0, CH/2 + sh.y, 0] · volume group
  //   [v.x, -shelfGap*0.31 + v.h/2 + 0.02, 0.02] · sub-mesh local offset.
  // 회전 없음(순수 translate) → base center 를 cabinet-local 로 합산해 두면
  // InstancedMesh 를 같은 cabinet <group> 아래 둘 때 원본 world 변환과 동일.
  // 순회 순서는 shelves → vols 그대로(색은 instance index 와 무관, RNG 영향 없음).
  const volInstances = useMemo<VolInstance[]>(() => {
    const list: VolInstance[] = [];
    for (const sh of shelves) {
      const shelfY = CH / 2 + sh.y;
      for (const v of sh.vols) {
        list.push({
          bx: v.x,
          by: shelfY + (-shelfGap * 0.31 + v.h / 2 + 0.02),
          bz: 0.02,
          w: v.w, h: v.h, d: v.d,
          cover: v.cover, tone: v.tone,
        });
      }
    }
    return list;
  }, [shelves, CH, shelfGap]);

  return (
    <group position={position} rotation={[0, rot, 0]}>
      {/* ── carcass: back panel + sides + top + base ── */}
      <mesh position={[0, CH / 2, -CD / 2 + wallT / 2]} castShadow receiveShadow>
        <boxGeometry args={[CW, CH, wallT]} />
        <meshStandardMaterial {...back} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (CW / 2 - wallT / 2), CH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[wallT, CH, CD]} />
          <meshStandardMaterial {...frame} />
        </mesh>
      ))}
      {/* crown + base plinth */}
      <mesh position={[0, CH + 0.05, 0]} castShadow>
        <boxGeometry args={[CW + 0.14, 0.16, CD + 0.1]} />
        <meshStandardMaterial {...darkWoodSolidProps} />
      </mesh>
      <mesh position={[0, CH + 0.16, CD / 2 - 0.02]}>
        <boxGeometry args={[CW + 0.06, 0.04, 0.03]} />
        <meshStandardMaterial {...brassProps} />
      </mesh>
      <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
        <boxGeometry args={[CW + 0.08, 0.18, CD + 0.06]} />
        <meshStandardMaterial {...darkWoodSolidProps} />
      </mesh>

      {/* ── shelf boards + brass label strips (per-shelf carcass, few) ── */}
      {shelves.map((sh, si) => (
        <group key={si} position={[0, CH / 2 + sh.y, 0]}>
          {/* shelf board */}
          <mesh position={[0, -shelfGap * 0.31, 0]} castShadow receiveShadow>
            <boxGeometry args={[innerW, 0.04, CD - 0.06]} />
            <meshStandardMaterial {...frame} />
          </mesh>
          {/* shelf brass label strip */}
          <mesh position={[-innerW / 2 + 0.22, -shelfGap * 0.31 - 0.025, CD / 2 - 0.04]}>
            <boxGeometry args={[0.18, 0.05, 0.006]} />
            <meshStandardMaterial {...darkBrassProps} />
          </mesh>
        </group>
      ))}

      {/* ── packed 권질 — all shelves collapsed into instanced sub-meshes ──
          픽셀 동일: instance base 가 cabinet-local 이라 같은 cabinet <group> 아래
          렌더하면 원본 nested world 변환과 일치. detail 게이팅도 원본과 동일. */}
      <VolumeBlocksInstanced vols={volInstances} detail={volDetail} />

      {/* ── slim brass pull handles on the stiles (장식 장석) ── */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (CW / 2 - 0.02), CH * 0.5, CD / 2 - 0.02]}>
          <boxGeometry args={[0.03, 0.5, 0.02]} />
          <meshStandardMaterial {...brassProps} />
        </mesh>
      ))}

      {/* ── 제목 명패 on the crown (군청 바탕 금자) ── */}
      <mesh position={[0, CH - 0.22, CD / 2 + 0.002]}>
        <planeGeometry args={[CW * 0.5, 0.34]} />
        <meshStandardMaterial map={slipTex} roughness={0.7} metalness={0.15} envMapIntensity={0.5} />
      </mesh>
    </group>
  );
}

// ────────────────────────────────────────────────────────────────
//  ② 어진/왕실 깃발 — 군청 비단 세로 현수막 + 금테 + 봉/술
// ────────────────────────────────────────────────────────────────
function RoyalBanner({
  position, height, slipTex, accent,
}: { position: [number, number, number]; height: number; slipTex: THREE.Texture; accent: number }) {
  const silk = useMemo(() => fabricProps(NAVY_DEEP, 1), []);
  const bw = 0.86;
  return (
    <group position={position}>
      {/* top rod (황동) */}
      <mesh position={[0, height / 2 + 0.04, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, bw + 0.34, 14]} />
        <meshStandardMaterial {...brassProps} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (bw / 2 + 0.17), height / 2 + 0.04, 0]}>
          <sphereGeometry args={[0.055, 16, 12]} />
          <meshStandardMaterial {...darkBrassProps} />
        </mesh>
      ))}
      {/* silk field (slight catenary via tapered planes — kept simple/flat) */}
      <mesh castShadow receiveShadow>
        <planeGeometry args={[bw, height]} />
        <meshStandardMaterial {...silk} side={THREE.DoubleSide} emissive={accent} emissiveIntensity={0.04} />
      </mesh>
      {/* gold border frame */}
      {([[0, height / 2 - 0.02, bw, 0.035], [0, -height / 2 + 0.02, bw, 0.035],
         [-bw / 2 + 0.02, 0, 0.035, height], [bw / 2 - 0.02, 0, 0.035, height]] as const).map(
        ([px, py, fw, fh], i) => (
          <mesh key={i} position={[px, py, 0.004]}>
            <planeGeometry args={[fw, fh]} />
            <meshStandardMaterial {...brassProps} side={THREE.DoubleSide} />
          </mesh>
        )
      )}
      {/* 금자수 세로 제목 (titleSlip canvas, reads as gold-on-navy at distance) */}
      <mesh position={[0, height * 0.04, 0.008]}>
        <planeGeometry args={[bw * 0.46, height * 0.72]} />
        <meshStandardMaterial
          map={slipTex} transparent roughness={0.7} metalness={0.1}
          envMapIntensity={0.4} polygonOffset polygonOffsetFactor={-2}
        />
      </mesh>
      {/* tassels (술) */}
      {[-1, 0, 1].map((s) => (
        <group key={s} position={[s * 0.3, -height / 2 - 0.02, 0]}>
          <mesh position={[0, -0.06, 0]} castShadow>
            <coneGeometry args={[0.03, 0.16, 10]} />
            <meshStandardMaterial color={PALETTE.dcGold} roughness={0.6} metalness={0.2} envMapIntensity={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ────────────────────────────────────────────────────────────────
//  ③ 주칠 함 — red-lacquer chest with brass 장석(corner straps, lock, ring)
// ────────────────────────────────────────────────────────────────
function LacquerChest({
  position, rot, scale = 1,
}: { position: [number, number, number]; rot: number; scale?: number }) {
  const W = 1.0 * scale, H = 0.5 * scale, D = 0.62 * scale;
  return (
    <group position={position} rotation={[0, rot, 0]}>
      {/* feet */}
      {([[1, 1], [-1, 1], [1, -1], [-1, -1]] as const).map(([sx, sz], i) => (
        <mesh key={i} position={[sx * (W / 2 - 0.07), 0.05, sz * (D / 2 - 0.07)]} castShadow>
          <boxGeometry args={[0.1, 0.1, 0.1]} />
          <meshStandardMaterial {...darkWoodSolidProps} />
        </mesh>
      ))}
      {/* body (주칠) */}
      <mesh position={[0, H / 2 + 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, H, D]} />
        <meshStandardMaterial {...lacquerProps} />
      </mesh>
      {/* domed lid */}
      <mesh position={[0, H + 0.12, 0]} castShadow>
        <boxGeometry args={[W + 0.03, 0.1, D + 0.03]} />
        <meshStandardMaterial {...lacquerProps} />
      </mesh>
      {/* brass corner straps (장석) — vertical edge bands */}
      {([[1, 1], [-1, 1], [1, -1], [-1, -1]] as const).map(([sx, sz], i) => (
        <group key={i}>
          <mesh position={[sx * (W / 2 - 0.005), H / 2 + 0.1, sz * (D / 2 - 0.04)]}>
            <boxGeometry args={[0.02, H + 0.02, 0.09]} />
            <meshStandardMaterial {...brassProps} />
          </mesh>
          <mesh position={[sx * (W / 2 - 0.04), H / 2 + 0.1, sz * (D / 2 - 0.005)]}>
            <boxGeometry args={[0.09, H + 0.02, 0.02]} />
            <meshStandardMaterial {...brassProps} />
          </mesh>
        </group>
      ))}
      {/* horizontal brass band + lock plate (front +z) */}
      <mesh position={[0, H * 0.55 + 0.1, D / 2 + 0.004]}>
        <boxGeometry args={[W - 0.02, 0.05, 0.01]} />
        <meshStandardMaterial {...brassProps} />
      </mesh>
      <mesh position={[0, H * 0.55 + 0.1, D / 2 + 0.012]}>
        <boxGeometry args={[0.16, 0.18, 0.02]} />
        <meshStandardMaterial {...darkBrassProps} />
      </mesh>
      {/* drop-ring handle */}
      <mesh position={[0, H * 0.4 + 0.1, D / 2 + 0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.06, 0.012, 10, 24]} />
        <meshStandardMaterial {...brassProps} />
      </mesh>
      {/* lid stud rivets */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * W * 0.3, H + 0.17, 0]}>
          <sphereGeometry args={[0.022, 12, 10]} />
          <meshStandardMaterial {...darkBrassProps} />
        </mesh>
      ))}
    </group>
  );
}

// ────────────────────────────────────────────────────────────────
//  ④ 낮은 단 — low ceremonial dais (군청 융단 + 황동 모서리 + 계단)
// ────────────────────────────────────────────────────────────────
function ThroneDais({
  position, w, d, fabric,
}: { position: [number, number, number]; w: number; d: number; fabric: number }) {
  const wood = useMemo(() => woodProps(PALETTE.woodMid, PALETTE.woodDark, 1, 5), []);
  const H = 0.26;
  return (
    <group position={position}>
      {/* lower step */}
      <mesh position={[0, 0.07, 0.18]} castShadow receiveShadow>
        <boxGeometry args={[w + 0.7, 0.14, d * 0.45]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      {/* main platform */}
      <mesh position={[0, H / 2 + 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, H, d]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      {/* 군청 융단 carpet on top */}
      <mesh position={[0, H + 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[w - 0.18, d - 0.18]} />
        <meshStandardMaterial color={fabric} roughness={0.97} metalness={0} envMapIntensity={0.2} />
      </mesh>
      {/* gold carpet border */}
      <mesh position={[0, H + 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[Math.min(w, d) / 2 - 0.28, Math.min(w, d) / 2 - 0.22, 4, 1]} />
        <meshStandardMaterial {...brassProps} side={THREE.DoubleSide} />
      </mesh>
      {/* brass edge trim around the platform top */}
      {([[0, (d / 2), w, 0.04], [0, -(d / 2), w, 0.04],
         [-(w / 2), 0, 0.04, d], [(w / 2), 0, 0.04, d]] as const).map(([px, pz, ew, ed], i) => (
        <mesh key={i} position={[px, H + 0.045, pz]}>
          <boxGeometry args={[ew, 0.03, ed]} />
          <meshStandardMaterial {...brassProps} />
        </mesh>
      ))}
      {/* corner finial posts */}
      {([[1, 1], [-1, 1], [1, -1], [-1, -1]] as const).map(([sx, sz], i) => (
        <group key={i} position={[sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.05)]}>
          <mesh position={[0, H + 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.05, 0.3, 12]} />
            <meshStandardMaterial {...darkWoodSolidProps} />
          </mesh>
          <mesh position={[0, H + 0.34, 0]}>
            <sphereGeometry args={[0.055, 16, 12]} />
            <meshStandardMaterial {...brassProps} />
          </mesh>
        </group>
      ))}
      {/* incense bowls flanking (의례 분위기) */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (w / 2 - 0.45), H + 0.04, d / 2 - 0.35]}>
          <mesh position={[0, 0.08, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.08, 0.12, 18]} />
            <meshStandardMaterial {...darkBrassProps} />
          </mesh>
          <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.1, 0.012, 8, 20]} />
            <meshStandardMaterial {...brassProps} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ════════════════════════════════════════════════════════════════
//  ROOT — 군청·금 위엄. 서벽(back)을 서고로 채우고, 측벽에 함, 단은 뒤편 중앙.
//  중앙 받침대 줄(local x≈-1.6)·동쪽 문 통로(local x→+9)는 비운다.
// ════════════════════════════════════════════════════════════════
export default function RoyalSet({ room, theme }: { room: RoomConfig; theme: ThemeValue }) {
  const [rx, , rz] = room.position;
  const fabric = theme.fabric ?? NAVY_DEEP;

  // ── 품질 티어 게이팅 (★최대 드로우콜 — 책장 권질) ──────────────────
  // high: 기존 그대로(4단 가득·5메시 권질·5기 책장). mid/low: 권질 밀도·단 수·
  // 권질 내부 메시·코너 책장 수를 단계적으로 감축. 위용/배치/색은 유지.
  const q = getQuality();
  // 선반당 권질을 채우는 단 수(아래 단부터): high 4 · mid 3 · low 2
  const shelfCount = q.tier === 'high' ? 4 : q.tier === 'mid' ? 3 : 2;
  // 권질 내부 메시 디테일: high 2(5메시) · mid 1(3메시) · low 0(2메시)
  const volDetail = q.tier === 'high' ? 2 : q.tier === 'mid' ? 1 : 0;
  // 선반 방향 권질 간격(클수록 권 수↓): high 0.018(기존) · mid 0.06 · low 0.12
  const volStep = q.tier === 'high' ? 0.018 : q.tier === 'mid' ? 0.06 : 0.12;
  // 코너 리턴 책장 2기: low에서만 생략(서벽 3기로 위용 유지)
  const cornerCabinets = q.tier !== 'low';

  // shared lantern body material (constant inputs; memoized once)
  const lanternHanji = useMemo(() => hanjiProps(PALETTE.hanji, 1), []);

  // shared canvas textures (cache-keyed in the engine; built once)
  const slipSillok = useMemo(() => titleSlipTexture('朝鮮王朝實錄'), []);
  const slipSeung = useMemo(() => titleSlipTexture('承政院日記'), []);
  const slipUigwe = useMemo(() => titleSlipTexture('儀軌'), []);
  const slipRoyal = useMemo(() => titleSlipTexture('御眞'), []);

  // local interior: x∈[-9,9] (west=-9 back wall, east=+9 open door), z∈[-9,9]
  const WEST = -HALF_W + 0.42;   // cabinets sit just off the back (west) wall
  const NORTH = -HALF_D + 0.5;   // -z side wall
  const SOUTH = HALF_D - 0.5;    // +z side wall

  return (
    <group position={[rx, 0, rz]}>
      {/* ════ ① 서고 책장 — 서벽(west) 따라 3기 + 측벽 모서리 2기 ════ */}
      {/* west wall row (faces +x, into the room) */}
      <ArchiveCabinet position={[WEST, 0, -5.4]} rot={Math.PI / 2} slipTex={slipSillok} shelfCount={shelfCount} volDetail={volDetail} volStep={volStep} />
      <ArchiveCabinet position={[WEST, 0, -2.0]} rot={Math.PI / 2} slipTex={slipSeung} shelfCount={shelfCount} volDetail={volDetail} volStep={volStep} />
      <ArchiveCabinet position={[WEST, 0, 5.4]} rot={Math.PI / 2} slipTex={slipUigwe} shelfCount={shelfCount} volDetail={volDetail} volStep={volStep} />
      {/* corner returns on the side walls near the back (low: 생략) */}
      {cornerCabinets && (
        <ArchiveCabinet position={[-5.6, 0, NORTH]} rot={0} slipTex={slipSeung} shelfCount={shelfCount} volDetail={volDetail} volStep={volStep} />
      )}
      {cornerCabinets && (
        <ArchiveCabinet position={[-5.6, 0, SOUTH]} rot={Math.PI} slipTex={slipUigwe} shelfCount={shelfCount} volDetail={volDetail} volStep={volStep} />
      )}

      {/* ════ ② 어진/왕실 깃발 — 서벽 상단 빈 폭 + 측벽 한 쌍 ════ */}
      {/* big 어진 banner centered on west wall (plane normal → +x into room) */}
      <group position={[WEST + 0.06, RH * 0.5, 1.6]} rotation={[0, Math.PI / 2, 0]}>
        <RoyalBanner position={[0, 0, 0]} height={RH * 0.58} slipTex={slipRoyal} accent={theme.accent} />
      </group>
      {/* flanking title banners on the side walls (face into the room) */}
      <RoyalBanner
        position={[-1.6, RH * 0.52, NORTH - 0.02]}
        height={RH * 0.46}
        slipTex={slipSillok}
        accent={theme.accent}
      />
      <group position={[-1.6, RH * 0.52, SOUTH + 0.02]} rotation={[0, Math.PI, 0]}>
        <RoyalBanner position={[0, 0, 0]} height={RH * 0.46} slipTex={slipSeung} accent={theme.accent} />
      </group>

      {/* ════ ③ 주칠 함 — 측벽(±z) 바닥, 단 위 1점 ════ */}
      <LacquerChest position={[-2.2, 0, NORTH + 0.3]} rot={0} />
      <LacquerChest position={[1.0, 0, NORTH + 0.3]} rot={0} scale={0.82} />
      <LacquerChest position={[-2.2, 0, SOUTH - 0.3]} rot={Math.PI} />
      <LacquerChest position={[1.0, 0, SOUTH - 0.3]} rot={Math.PI} scale={0.82} />

      {/* ════ ④ 낮은 단 — 서벽 앞 중앙(받침대 줄보다 뒤, z=±0 비켜 +1.6) ════ */}
      <ThroneDais position={[WEST + 1.5, 0, 1.6]} w={3.2} d={2.4} fabric={fabric} />
      {/* a 주칠 함 displayed on the dais as a ceremonial focus */}
      <LacquerChest position={[WEST + 1.5, 0.3, 1.6]} rot={0} scale={0.78} />

      {/* ════ 군청 액센트 한지 등롱 (저비용, 그림자 없음) ════ */}
      {([[-6.4, NORTH + 0.6], [-6.4, SOUTH - 0.6]] as const).map(([lx, lz], i) => (
        <group key={i} position={[lx, RH - 1.3, lz]}>
          <mesh>
            <cylinderGeometry args={[0.16, 0.18, 0.34, 12]} />
            <meshStandardMaterial
              {...lanternHanji}
              emissive={PALETTE.lightLantern}
              emissiveIntensity={0.5}
            />
          </mesh>
          {/* brass cap + cord */}
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.06, 0.1, 0.08, 12]} />
            <meshStandardMaterial {...brassProps} />
          </mesh>
          {/* 액센트 라이트 — high/mid 유지, low 생략(등롱 본체 emissive로 무드 보존) */}
          {q.setPieceLights && (
            <pointLight position={[0, -0.1, 0]} intensity={0.55} distance={4.2} color={PALETTE.lightLantern} />
          )}
        </group>
      ))}
    </group>
  );
}

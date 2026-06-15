'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — 의학과 과학 (Science, 황) 세트피스  [팬아웃 완성]
//  setPieces:
//   ① 혼천의/천구의(celestial-globe) — 황동 교차 천체 링 + 천구의, 목재 받침대
//   ② 약장(herb-cabinet)          — 수십 칸 약서랍 격자 원목장 + 황동 손잡이·제첨
//   ③ 앙부일구(sundial)           — 반구 청동 그릇 해시계 + 영침(gnomon), 십자 받침
//   ④ 천문도 벽판(star-chart-wall) — 측벽 starMapTexture 석판 + 황동 액자
//  계약: room.position(rx,_,rz) 기준 월드 배치. 문(open=north, z≈rz-RD/2)·중앙
//  받침대 줄(z≈rz+1.6, x 스프레드) 통로는 비운다. 측벽/뒷벽(남)/모서리만 점유.
//  품질 기준: SeonjangBook / RoomShell. PBR 텍스처·황동 IBL·절제된 발광.
// ════════════════════════════════════════════════════════════════
import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import {
  ROOM_WIDTH, ROOM_DEPTH, ROOM_HEIGHT, PALETTE, ROOM_THEMES,
} from '@/lib/constants';
import {
  woodProps, brassProps, stoneProps, hanjiProps, fabricProps,
  darkBrassProps, darkWoodSolidProps,
} from '@/lib/materials';
import { starMapTexture, titleSlipTexture } from '@/lib/textures';
import { getQuality, scaleCount } from '@/lib/quality';
import type { RoomConfig } from '@/data/rooms';

type ThemeValue = (typeof ROOM_THEMES)[keyof typeof ROOM_THEMES];

const RW = ROOM_WIDTH;   // 18  → x ∈ [-9, 9] (local)
const RD = ROOM_DEPTH;   // 18  → z ∈ [-9, 9] (local)
const RH = ROOM_HEIGHT;  // 6.5

// 황동(brass) 미세 발광 — DESIGN_BIBLE: 금속만 ≤0.12
const BRASS_EMI = { emissive: PALETTE.brassDeep, emissiveIntensity: 0.06 } as const;

// 곡면 세그먼트 티어 스케일 — high는 원본 그대로(scale=1), mid/low만 감축.
// segmentScale(high=1, mid=0.75, low=0.5)을 적용하되 형태 붕괴 방지 하한(min) 보장.
function seg(n: number, scale: number, min = 6): number {
  return scale >= 1 ? n : Math.max(min, Math.round(n * scale));
}

// ════════════════════════════════════════════════════════════════
//  ① 혼천의 / 천구의 — armillary sphere (황동 교차 천체 링)
//     수직 메리디안 링 · 수평 지평 링 · 황도/적도 경사 링 + 천구의 + 십자 받침대
// ════════════════════════════════════════════════════════════════
function CelestialGlobe({ s }: { s: number }) {
  const ringsRef = useRef<THREE.Group>(null);
  const R = 0.62;             // armillary radius
  const tube = 0.022;         // ring section
  const stand = 1.18;         // pillar height

  // 받침대 PBR 프리셋 — 입력 상수, 렌더마다 재생성할 필요 없음 (값 동일).
  const baseStone = useMemo(() => stoneProps(0x4a4038, 1), []);
  const pillarWood = useMemo(() => woodProps(PALETTE.woodMid, PALETTE.woodDark, 1, 3), []);

  useFrame((state) => {
    // 거의 멈춘 듯 아주 느린 천체 운행 (학술 모형의 위엄)
    if (ringsRef.current) ringsRef.current.rotation.y = state.clock.elapsedTime * 0.06;
  });

  return (
    <group>
      {/* ── 목재 받침대: 주춧 + 기둥 + 갓 ── */}
      <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.5, 0.6, 0.18, 32]} />
        <meshStandardMaterial {...baseStone} />
      </mesh>
      <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.13, 0.18, 0.92, 24]} />
        <meshStandardMaterial {...pillarWood} />
      </mesh>
      {/* 기둥 황동 띠 */}
      {[0.34, 0.9].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.155, 0.02, 10, 28]} />
          <meshStandardMaterial {...brassProps} {...BRASS_EMI} />
        </mesh>
      ))}
      <mesh position={[0, stand - 0.02, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.16, 0.08, 24]} />
        <meshStandardMaterial {...darkWoodSolidProps} />
      </mesh>

      {/* ── 사방 받침 다리 (십자 브래킷) ── */}
      {([0, 1, 2, 3] as const).map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.34, 0.28, Math.sin(a) * 0.34]}
            rotation={[0, -a, 0.42]}
            castShadow
          >
            <boxGeometry args={[0.05, 0.5, 0.07]} />
            <meshStandardMaterial {...darkBrassProps} />
          </mesh>
        );
      })}

      {/* ── 천체 링 (혼천의 본체) ── */}
      <group ref={ringsRef} position={[0, stand + R + 0.04, 0]}>
        {/* 천구의 (inner celestial sphere) */}
        <mesh castShadow>
          <sphereGeometry args={[R * 0.36, seg(28, s, 14), seg(22, s, 10)]} />
          <meshStandardMaterial
            color={PALETTE.dcNavy}
            roughness={0.45}
            metalness={0.25}
            emissive={PALETTE.dcNavy}
            emissiveIntensity={0.08}
          />
        </mesh>
        {/* 별 점각 (작은 황동 박힘) */}
        <Stars radius={R * 0.36} s={s} />

        {/* 메리디안 (수직 자오환) */}
        <mesh rotation={[0, 0, 0]}>
          <torusGeometry args={[R, tube, seg(14, s, 8), seg(80, s, 32)]} />
          <meshStandardMaterial {...brassProps} {...BRASS_EMI} />
        </mesh>
        {/* 두 번째 수직 환 (직교) */}
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[R, tube, seg(14, s, 8), seg(80, s, 32)]} />
          <meshStandardMaterial {...brassProps} {...BRASS_EMI} />
        </mesh>
        {/* 적도환 (수평) */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[R, tube * 1.15, seg(14, s, 8), seg(80, s, 32)]} />
          <meshStandardMaterial color={PALETTE.brassBright} metalness={0.95} roughness={0.22} {...BRASS_EMI} />
        </mesh>
        {/* 황도환 (23.5° 경사) */}
        <mesh rotation={[Math.PI / 2 - 0.41, 0, 0]}>
          <torusGeometry args={[R * 0.99, tube, seg(14, s, 8), seg(80, s, 32)]} />
          <meshStandardMaterial {...brassProps} {...BRASS_EMI} />
        </mesh>
        {/* 외곽 지평환 (살짝 큼, 두꺼움) */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[R * 1.16, tube * 1.6, seg(16, s, 10), seg(90, s, 36)]} />
          <meshStandardMaterial color={PALETTE.brassBright} metalness={0.95} roughness={0.2} {...BRASS_EMI} />
        </mesh>
        {/* 극축 (polar axis) */}
        <mesh rotation={[0.41, 0, 0]}>
          <cylinderGeometry args={[tube * 0.7, tube * 0.7, R * 2.5, 12]} />
          <meshStandardMaterial {...brassProps} {...BRASS_EMI} />
        </mesh>
      </group>
    </group>
  );
}

// 천구의 표면 별점 — 결정적 배치 (SSR-safe, useMemo 좌표만)
// 개수는 scaleCount(별점=고밀도 요소)로 티어 감축. high=46(원본 동일), mid=23, low=12.
// 모든 별점은 동일 geometry(반지름 0.008 구) + 동일 material을 공유하고 위치/반지름만
// 다르므로 단일 InstancedMesh로 합친다(반지름차 = per-instance uniform scale).
// 원본은 i%3로 반지름 0.008/0.012/0.016을 썼다 → 인스턴스 행렬 scale = 1/1.5/2.
// 균등 스케일 구는 해당 반지름 구와 형상 동일 → 픽셀 동일. 드로우콜 ~46→1.
const STAR_BASE_R = 0.008;
function Stars({ radius, s }: { radius: number; s: number }) {
  const instances = useMemo(() => {
    const out: { pos: [number, number, number]; scale: number }[] = [];
    const n = scaleCount(46);
    let seed = 1395;
    const rand = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    for (let i = 0; i < n; i++) {
      const u = rand() * 2 - 1;
      const t = rand() * Math.PI * 2;
      const r = Math.sqrt(1 - u * u);
      out.push({
        pos: [Math.cos(t) * r * radius * 1.01, u * radius * 1.01, Math.sin(t) * r * radius * 1.01],
        // 원본 반지름 0.008+(i%3)*0.004 ÷ 기준 반지름 0.008 = uniform scale
        scale: (STAR_BASE_R + (i % 3) * 0.004) / STAR_BASE_R,
      });
    }
    return out;
  }, [radius, s]);

  const meshRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = meshRef.current;
    if (!m) return;
    const mat = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    for (let i = 0; i < instances.length; i++) {
      const ins = instances[i];
      pos.set(ins.pos[0], ins.pos[1], ins.pos[2]);
      scl.set(ins.scale, ins.scale, ins.scale);
      mat.compose(pos, q, scl);
      m.setMatrixAt(i, mat);
    }
    m.instanceMatrix.needsUpdate = true;
    m.count = instances.length;
  }, [instances]);

  if (instances.length === 0) return null;
  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, instances.length]}>
      <sphereGeometry args={[STAR_BASE_R, 6, 5]} />
      <meshStandardMaterial color={PALETTE.brassBright} metalness={0.9} roughness={0.3} emissive={PALETTE.brassBright} emissiveIntensity={0.18} />
    </instancedMesh>
  );
}

// 서랍 서브메시 로컬 오프셋/회전 — 셀 위치(d.x,d.y)에 더해지는 상수 변환.
const DRAWER_FACE_OFFSET: [number, number, number] = [0, 0, 0.004];
const DRAWER_GROOVE_OFFSET: [number, number, number] = [0, 0, 0.001];
const DRAWER_HANDLE_ROT: [number, number, number] = [Math.PI / 2, 0, 0];

// 반복 서랍 서브메시 — 동일 geometry+material, per-instance 변환만 다른 N개를
// 단일 InstancedMesh로 합친다(드로우콜 N→1). 각 셀(d.x,d.y) × 서브메시 로컬변환을
// 행렬에 베이크 → 깊이/형상 픽셀 동일. (children: <xGeometry/> + <meshStandardMaterial/>)
function InstancedDrawerPart({
  cells,
  offset,
  rotation,
  castShadow = false,
  children,
}: {
  cells: { x: number; y: number }[];
  offset: [number, number, number];
  rotation?: [number, number, number];
  castShadow?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const mat = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const scl = new THREE.Vector3(1, 1, 1);
    const e = new THREE.Euler(rotation?.[0] ?? 0, rotation?.[1] ?? 0, rotation?.[2] ?? 0);
    q.setFromEuler(e);
    for (let i = 0; i < cells.length; i++) {
      pos.set(cells[i].x + offset[0], cells[i].y + offset[1], offset[2]);
      mat.compose(pos, q, scl);
      m.setMatrixAt(i, mat);
    }
    m.instanceMatrix.needsUpdate = true;
    m.count = cells.length;
  }, [cells, offset, rotation]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, cells.length]} castShadow={castShadow}>
      {children}
    </instancedMesh>
  );
}

// ════════════════════════════════════════════════════════════════
//  ② 약장 — herb medicine cabinet (수십 칸 약서랍 격자 원목장)
//     원목 몸체 + COLS×ROWS 서랍면 + 황동 손잡이/모서리쇠 + 제첨 라벨
// ════════════════════════════════════════════════════════════════
function HerbCabinet({ tier }: { tier: 'high' | 'mid' | 'low' }) {
  const W = 2.6, H = 2.5, D = 0.62;
  // high: 7×8=56칸(원본 동일). mid/low: 행수만 감축(7×6=42 / 7×5=35) — 서랍군 드로우콜 절감,
  // 격자 형태·세로 비례는 유지(셀 높이 fH가 ROWS로 재계산되어 면이 균등 분할됨).
  const COLS = 7;
  const ROWS = tier === 'high' ? 8 : tier === 'mid' ? 6 : 5;
  const legH = 0.16;
  const bodyY = legH + H / 2;
  const wood = useMemo(() => woodProps(PALETTE.woodMid, PALETTE.woodDark, 1, ROWS), [ROWS]);
  const slip = useMemo(() => titleSlipTexture('藥'), []);

  const fW = (W - 0.1) / COLS;          // drawer face cell
  const fH = (H - 0.16) / ROWS;
  const drawers = useMemo(() => {
    const arr: { x: number; y: number }[] = [];
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        arr.push({
          x: -W / 2 + 0.05 + fW * (c + 0.5),
          y: H / 2 - 0.08 - fH * (r + 0.5),
        });
    return arr;
  }, [fW, fH]);

  // fH 의존 서브메시 오프셋 — 안정 참조로 메모 (InstancedDrawerPart 이펙트 재실행 억제).
  const handleOffset = useMemo<[number, number, number]>(() => [0, -fH * 0.04, 0.03], [fH]);
  const knobOffset = useMemo<[number, number, number]>(() => [0, fH * 0.12, 0.026], [fH]);

  return (
    <group>
      {/* ── 몸체 ── */}
      <mesh position={[0, bodyY, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, H, D]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      {/* 천판(갓) + 받침 굽 */}
      <mesh position={[0, legH + H + 0.05, 0]} castShadow>
        <boxGeometry args={[W + 0.16, 0.1, D + 0.14]} />
        <meshStandardMaterial {...darkWoodSolidProps} />
      </mesh>
      <mesh position={[0, legH / 2, 0]} castShadow>
        <boxGeometry args={[W + 0.1, legH, D + 0.06]} />
        <meshStandardMaterial {...darkWoodSolidProps} />
      </mesh>
      {/* 다리 4 */}
      {([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([sx, sz], i) => (
        <mesh key={i} position={[sx * (W / 2 - 0.1), 0.05, sz * (D / 2 - 0.08)]} castShadow>
          <boxGeometry args={[0.12, 0.1, 0.12]} />
          <meshStandardMaterial {...darkWoodSolidProps} />
        </mesh>
      ))}

      {/* ── 서랍 격자 (전면) ──
          반복 서브메시 4종(면/골/손잡이/꼭지)을 각각 단일 InstancedMesh로 합침.
          드로우콜 (셀수×4)→4. 라벨만 조건부라 개별 메시 유지. 형상/깊이 픽셀 동일. */}
      <group position={[0, bodyY, D / 2]}>
        {/* 서랍면 (약간 함입) */}
        <InstancedDrawerPart cells={drawers} offset={DRAWER_FACE_OFFSET} castShadow>
          <boxGeometry args={[fW - 0.022, fH - 0.022, 0.03]} />
          <meshStandardMaterial color={PALETTE.woodLight} roughness={0.6} metalness={0.05} />
        </InstancedDrawerPart>
        {/* 면 테두리 음각 (어두운 골) */}
        <InstancedDrawerPart cells={drawers} offset={DRAWER_GROOVE_OFFSET}>
          <boxGeometry args={[fW - 0.006, fH - 0.006, 0.012]} />
          <meshStandardMaterial color={PALETTE.woodDark} roughness={0.7} metalness={0.05} />
        </InstancedDrawerPart>
        {/* 황동 손잡이 (원형 고리쇠) */}
        <InstancedDrawerPart cells={drawers} offset={handleOffset} rotation={DRAWER_HANDLE_ROT}>
          <torusGeometry args={[0.026, 0.006, 8, 18]} />
          <meshStandardMaterial {...brassProps} {...BRASS_EMI} />
        </InstancedDrawerPart>
        <InstancedDrawerPart cells={drawers} offset={knobOffset}>
          <cylinderGeometry args={[0.016, 0.016, 0.012, 12]} />
          <meshStandardMaterial {...brassProps} />
        </InstancedDrawerPart>
        {/* 제첨 약명 라벨 (상단 행에만 — 절제, 조건부라 개별 유지) */}
        {drawers.map((d, i) =>
          i % COLS === 0 && i < COLS * 2 ? (
            <mesh key={i} position={[d.x + fW * 0.28, d.y + fH * 0.18, 0.022]}>
              <planeGeometry args={[fW * 0.3, fH * 0.42]} />
              <meshStandardMaterial map={slip} roughness={0.85} metalness={0} polygonOffset polygonOffsetFactor={-2} />
            </mesh>
          ) : null,
        )}
      </group>

      {/* ── 모서리 황동 보강쇠 ── */}
      {([[-1, 1], [1, 1], [-1, -1], [1, -1]] as const).map(([sx, sy], i) => (
        <mesh
          key={i}
          position={[sx * (W / 2 - 0.04), bodyY + sy * (H / 2 - 0.04), D / 2 + 0.005]}
        >
          <boxGeometry args={[0.1, 0.1, 0.02]} />
          <meshStandardMaterial {...darkBrassProps} />
        </mesh>
      ))}

      {/* ── 약장 위 약재 항아리 (백자/청자 분위기) ── */}
      {[-0.7, 0, 0.7].map((x, i) => (
        <group key={i} position={[x, legH + H + 0.1, -0.02]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.13, 0.1, 0.26, 18]} />
            <meshStandardMaterial
              color={i === 1 ? PALETTE.dcTeal : PALETTE.hanji}
              roughness={0.32}
              metalness={0.08}
              emissive={i === 1 ? PALETTE.dcTeal : PALETTE.hanjiDim}
              emissiveIntensity={0.04}
            />
          </mesh>
          {/* 뚜껑 */}
          <mesh position={[0, 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.13, 0.06, 18]} />
            <meshStandardMaterial color={PALETTE.woodDark} roughness={0.5} metalness={0.05} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <sphereGeometry args={[0.02, 10, 8]} />
            <meshStandardMaterial {...brassProps} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ════════════════════════════════════════════════════════════════
//  ③ 앙부일구 — hemispherical sundial (반구 청동 그릇 + 영침)
//     석재 받침 + 십자 다리 + 오목 반구 그릇(내면 시각선) + 영침 gnomon
// ════════════════════════════════════════════════════════════════
function Sundial({ s, tier }: { s: number; tier: 'high' | 'mid' | 'low' }) {
  const bowlR = 0.46;
  const standH = 0.86;

  // 석재 PBR 프리셋 — 입력 상수, 렌더마다 재생성 불필요 (값 동일).
  const baseStone = useMemo(() => stoneProps(0x5a5048, 1), []);
  const legStone = useMemo(() => stoneProps(0x6b6258, 1), []);

  // 내면 시각선 (절기/시각 격자) — LineSegments로 음각 느낌.
  // high: 원본 분할(세로호 16분할·라인 11, 가로호 16스텝·라인 4) 그대로.
  // low: 라인 수·호 분할을 절반으로 줄여 라인 정점 감축(형태 유지, 디테일만 절감).
  const lineGeo = useMemo(() => {
    const verts: number[] = [];
    const r = bowlR * 0.985;
    const detail = tier === 'low' ? 0.5 : 1;          // 호 분할/라인 밀도 배수
    const arcN = Math.max(8, Math.round(16 * detail)); // 세로호 분할
    const lonStep = tier === 'low' ? 2 : 1;           // 시각선(세로) 간격 — low는 격행
    // 위도(시각)선 — 세로 호
    for (let m = -5; m <= 5; m += lonStep) {
      const lon = (m / 6) * (Math.PI * 0.42);
      let prev: THREE.Vector3 | null = null;
      for (let i = 0; i <= arcN; i++) {
        const lat = -Math.PI / 2 + (i / arcN) * (Math.PI / 2);
        const v = new THREE.Vector3(
          Math.cos(lat) * Math.sin(lon) * r,
          Math.sin(lat) * r,
          Math.cos(lat) * Math.cos(lon) * r,
        );
        if (prev) { verts.push(prev.x, prev.y, prev.z, v.x, v.y, v.z); }
        prev = v;
      }
    }
    // 절기선 — 가로 위도 호
    const latStep = tier === 'low' ? 2 : 1;           // 절기선 간격 — low는 격행
    const lonHalf = Math.max(4, Math.round(8 * detail));
    for (let n = 1; n <= 4; n += latStep) {
      const lat = -(n / 5) * (Math.PI / 2);
      let prev: THREE.Vector3 | null = null;
      for (let i = -lonHalf; i <= lonHalf; i++) {
        const lon = (i / lonHalf) * (Math.PI * 0.42);
        const v = new THREE.Vector3(
          Math.cos(lat) * Math.sin(lon) * r,
          Math.sin(lat) * r,
          Math.cos(lat) * Math.cos(lon) * r,
        );
        if (prev) { verts.push(prev.x, prev.y, prev.z, v.x, v.y, v.z); }
        prev = v;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    return g;
  }, [tier]);

  return (
    <group>
      {/* ── 석재 받침 + 십자 다리 ── */}
      <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.46, 0.56, 0.18, 24]} />
        <meshStandardMaterial {...baseStone} />
      </mesh>
      {([0, 1] as const).map((i) => (
        <mesh key={i} position={[0, standH / 2 + 0.16, 0]} rotation={[0, (i * Math.PI) / 2, 0]} castShadow>
          <boxGeometry args={[0.7, standH, 0.1]} />
          <meshStandardMaterial {...legStone} />
        </mesh>
      ))}
      {/* 십자 교차 상단 황동 띠 */}
      <mesh position={[0, standH + 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.3, 0.018, 10, seg(32, s, 16)]} />
        <meshStandardMaterial {...brassProps} {...BRASS_EMI} />
      </mesh>

      {/* ── 청동 반구 그릇 (오목 — 안쪽이 보이도록 윗면 개방 반구) ── */}
      <group position={[0, standH + 0.16, 0]}>
        {/* 외피 (아래 반구) */}
        <mesh castShadow>
          <sphereGeometry args={[bowlR + 0.04, seg(36, s, 18), seg(24, s, 12), 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color={PALETTE.brassDeep} metalness={0.88} roughness={0.42} {...BRASS_EMI} side={THREE.DoubleSide} />
        </mesh>
        {/* 내피 (오목면 — 안쪽이 밝은 광택 청동) */}
        <mesh>
          <sphereGeometry args={[bowlR, seg(36, s, 18), seg(24, s, 12), 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color={PALETTE.brass} metalness={0.9} roughness={0.32} side={THREE.BackSide} {...BRASS_EMI} />
        </mesh>
        {/* 테두리 림 */}
        <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[bowlR + 0.02, 0.028, 14, seg(48, s, 24)]} />
          <meshStandardMaterial color={PALETTE.brassBright} metalness={0.95} roughness={0.22} {...BRASS_EMI} />
        </mesh>
        {/* 내면 음각 시각선 */}
        <lineSegments geometry={lineGeo}>
          <lineBasicMaterial color={PALETTE.ink} transparent opacity={0.55} />
        </lineSegments>
        {/* 영침 (gnomon) — 중심을 향한 바늘 + 끝 황동 구슬 */}
        <mesh position={[0, -bowlR * 0.5, -bowlR * 0.42]} rotation={[0.6, 0, 0]}>
          <cylinderGeometry args={[0.006, 0.012, bowlR * 1.1, 8]} />
          <meshStandardMaterial color={PALETTE.brassBright} metalness={0.95} roughness={0.25} {...BRASS_EMI} />
        </mesh>
        <mesh position={[0, -bowlR * 0.02, 0]}>
          <sphereGeometry args={[0.018, 12, 10]} />
          <meshStandardMaterial color={PALETTE.brassBright} metalness={0.95} roughness={0.2} emissive={PALETTE.brassBright} emissiveIntensity={0.12} />
        </mesh>
      </group>
    </group>
  );
}

// ════════════════════════════════════════════════════════════════
//  ④ 천문도 벽판 — star chart wall panel (측벽 starMapTexture 석판)
//     석판 + starMapTexture(원형 천문도) + 황동 액자 + 표제 띠 + 스폿
// ════════════════════════════════════════════════════════════════
function StarChartWall({ s, lights }: { s: number; lights: boolean }) {
  const starTex = useMemo(() => starMapTexture(), []);
  // 석판/한지 PBR 프리셋 — 입력 상수, 렌더마다 재생성 불필요 (값 동일).
  const slabStone = useMemo(() => stoneProps(0x4a4236, 1), []);
  const captionHanji = useMemo(() => hanjiProps(PALETTE.hanji, 1), []);
  const PW = 2.7, PH = 2.7;
  const spotRef = useRef<THREE.SpotLight>(null);
  const tgtRef = useRef<THREE.Object3D>(null);
  // 스폿 타깃은 정적 object3D → 매 프레임 재할당 불필요. 마운트(또는 lights 토글) 시
  // 1회만 연결 (exemplar 패턴). 게이팅으로 빠지면 ref가 null → no-op.
  useLayoutEffect(() => {
    if (spotRef.current && tgtRef.current) spotRef.current.target = tgtRef.current;
  }, [lights]);

  return (
    <group>
      {/* 뒷 석판 (탁본 느낌 화강암 슬랩) */}
      <mesh position={[0, 0, -0.06]} castShadow receiveShadow>
        <boxGeometry args={[PW + 0.34, PH + 0.34, 0.12]} />
        <meshStandardMaterial {...slabStone} />
      </mesh>
      {/* 황동 액자 (4변) */}
      {([
        [0, PH / 2 + 0.1, PW + 0.34, 0.14],
        [0, -PH / 2 - 0.1, PW + 0.34, 0.14],
        [-PW / 2 - 0.1, 0, 0.14, PH + 0.1],
        [PW / 2 + 0.1, 0, 0.14, PH + 0.1],
      ] as const).map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0.02]} castShadow>
          <boxGeometry args={[w, h, 0.08]} />
          <meshStandardMaterial {...brassProps} {...BRASS_EMI} />
        </mesh>
      ))}
      {/* 모서리 황동 장식 못 */}
      {([[-1, 1], [1, 1], [-1, -1], [1, -1]] as const).map(([sx, sy], i) => (
        <mesh key={i} position={[sx * (PW / 2 + 0.1), sy * (PH / 2 + 0.1), 0.08]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.05, seg(16, s, 10)]} />
          <meshStandardMaterial color={PALETTE.brassBright} metalness={0.95} roughness={0.22} {...BRASS_EMI} />
        </mesh>
      ))}
      {/* 천문도 원판 (음각 별자리 텍스처) */}
      <mesh position={[0, 0.05, 0.04]}>
        <circleGeometry args={[Math.min(PW, PH) / 2 - 0.06, seg(64, s, 32)]} />
        <meshStandardMaterial map={starTex} roughness={0.78} metalness={0.12} envMapIntensity={0.5} />
      </mesh>
      {/* 천문도 외곽 황동 링 */}
      <mesh position={[0, 0.05, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[Math.min(PW, PH) / 2 - 0.05, 0.022, 12, seg(80, s, 36)]} />
        <meshStandardMaterial color={PALETTE.brassBright} metalness={0.95} roughness={0.2} {...BRASS_EMI} />
      </mesh>
      {/* 하단 표제 띠 (한지 명문) */}
      <mesh position={[0, -PH / 2 + 0.16, 0.05]}>
        <planeGeometry args={[PW * 0.55, 0.26]} />
        <meshStandardMaterial {...captionHanji} />
      </mesh>

      {/* 벽판 전용 워시 스폿 (그림자 없음, 저비용) — set-piece 액센트, low에서 제거 */}
      {lights && (
        <spotLight
          ref={spotRef}
          position={[0, 1.6, 1.6]}
          intensity={3.2}
          angle={Math.PI / 5}
          penumbra={0.85}
          distance={5}
          color={PALETTE.lightLantern}
        />
      )}
      {lights && <object3D ref={tgtRef} position={[0, 0, 0]} />}
    </group>
  );
}

// ════════════════════════════════════════════════════════════════
//  한지 등롱 — warm hanging lantern (저비용 액센트, RoomShell 보완)
// ════════════════════════════════════════════════════════════════
function Lantern({ y = RH - 1.4, light = true }: { y?: number; light?: boolean }) {
  return (
    <group position={[0, y, 0]}>
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.004, 0.004, 1.1, 6]} />
        <meshStandardMaterial color={PALETTE.woodDark} />
      </mesh>
      {/* 한지 몸체 (발광) */}
      <mesh castShadow>
        <cylinderGeometry args={[0.16, 0.16, 0.32, 16]} />
        <meshStandardMaterial
          {...fabricProps(PALETTE.hanji, 1)}
          emissive={PALETTE.lightLantern}
          emissiveIntensity={0.55}
          transparent
          opacity={0.95}
        />
      </mesh>
      {/* 상·하 황동 테 */}
      {[0.16, -0.16].map((dy) => (
        <mesh key={dy} position={[0, dy, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.16, 0.012, 8, 22]} />
          <meshStandardMaterial {...brassProps} />
        </mesh>
      ))}
      {/* 발광 한지 몸체는 유지(무드 보존), 동적 포인트라이트만 set-piece 게이팅 */}
      {light && <pointLight position={[0, -0.1, 0]} intensity={1.0} distance={4.2} color={PALETTE.lightLantern} />}
    </group>
  );
}

// ════════════════════════════════════════════════════════════════
//  ScienceSet — 월드 배치 (room.position 기준, 통로/중앙 회피)
// ════════════════════════════════════════════════════════════════
export default function ScienceSet({ room, theme }: { room: RoomConfig; theme: ThemeValue }) {
  // 품질 티어 단일 출처 — high면 모든 값 원본 그대로, mid/low만 비용 축소.
  const q = getQuality();
  const s = q.segmentScale;        // 곡면 세그먼트 배수 (high=1)
  const tier = q.tier;             // 약장 행수·시각선 밀도 분기
  const lights = q.setPieceLights; // 액센트 라이트 게이팅 (low=false)

  const [rx, , rz] = room.position;
  // 입구(open=north)는 z = rz - RD/2 쪽(원점/로비 방향). 중앙 받침대 줄은 z≈rz+1.6.
  // → 세트는 측벽(±x)·뒷벽(남, +z)·뒷모서리에만 배치한다.
  const wallX = RW / 2 - 0.55;   // 측벽 근접 x
  const backZ = RD / 2 - 0.7;    // 뒷벽(남) 근접 z

  // 황 테마 먼지 — 따뜻한 광선 속 미세 입자 (성능 절제: 적은 수)
  const dustColor = useMemo(() => new THREE.Color(PALETTE.lightLantern), []);

  // 보조 소반 PBR 프리셋 — 입력 상수, 렌더마다 재생성 불필요 (값 동일).
  const sobanWood = useMemo(() => woodProps(PALETTE.woodMid, PALETTE.woodDark, 1, 3), []);
  const sachepHanji = useMemo(() => hanjiProps(PALETTE.hanjiDim, 1), []);

  return (
    <group position={[rx, 0, rz]}>
      {/* ── ② 약장: 동측 벽 (정면이 -x 실내를 향하도록 회전) ── */}
      <group position={[wallX, 0, -1.4]} rotation={[0, -Math.PI / 2, 0]}>
        <HerbCabinet tier={tier} />
      </group>

      {/* ── ④ 천문도 벽판: 서측 벽 (정면이 +x 실내를 향하도록) ── */}
      <group position={[-RW / 2 + 0.12, 2.05, 0]} rotation={[0, Math.PI / 2, 0]}>
        <StarChartWall s={s} lights={lights} />
      </group>

      {/* ── ① 혼천의: 남동 뒷모서리 ── */}
      <group position={[wallX - 0.6, 0, backZ - 0.4]}>
        <Float speed={1.1} rotationIntensity={0} floatIntensity={0.18} floatingRange={[-0.02, 0.05]}>
          <CelestialGlobe s={s} />
        </Float>
        {/* 받침 강조 스폿 보완용 따뜻한 포인트 — set-piece 액센트, low에서 제거 */}
        {lights && <pointLight position={[0, 2.3, 0.4]} intensity={1.4} distance={4.5} color={theme.light} />}
      </group>

      {/* ── ③ 앙부일구: 남서 뒷모서리 ── */}
      <group position={[-wallX + 0.5, 0, backZ - 0.3]}>
        <Sundial s={s} tier={tier} />
        {lights && <pointLight position={[0.2, 2.0, 0.4]} intensity={1.2} distance={4} color={PALETTE.lightWarm} />}
      </group>

      {/* ── 보조 약재 좌식 소반 (동측, 약장 옆) ── */}
      <group position={[wallX - 0.5, 0, 1.9]}>
        {/* 낮은 소반 */}
        <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.42, 0.42, 0.05, 24]} />
          <meshStandardMaterial {...sobanWood} />
        </mesh>
        {([0, 1, 2] as const).map((i) => {
          const a = (i / 3) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.32, 0.18, Math.sin(a) * 0.32]} rotation={[0, -a, 0.06]} castShadow>
              <boxGeometry args={[0.05, 0.36, 0.06]} />
              <meshStandardMaterial {...darkWoodSolidProps} />
            </mesh>
          );
        })}
        {/* 약연 (약 가는 청동 절구) */}
        <mesh position={[0.08, 0.43, 0.05]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.12, 0.05, 12, 24]} />
          <meshStandardMaterial color={PALETTE.brassDeep} metalness={0.85} roughness={0.4} {...BRASS_EMI} />
        </mesh>
        <mesh position={[0.08, 0.41, 0.05]}>
          <cylinderGeometry args={[0.13, 0.1, 0.04, 20]} />
          <meshStandardMaterial color={PALETTE.brassDeep} metalness={0.8} roughness={0.45} />
        </mesh>
        {/* 약첩 한지 묶음 */}
        <mesh position={[-0.18, 0.41, -0.06]} rotation={[0, 0.4, 0]} castShadow>
          <boxGeometry args={[0.18, 0.06, 0.13]} />
          <meshStandardMaterial {...sachepHanji} />
        </mesh>
      </group>

      {/* ── 한지 등롱: 뒷모서리 두 곳 (따뜻한 액센트) — 동적 라이트만 게이팅 ── */}
      <Lantern y={RH - 1.5} light={lights} />
      <group position={[wallX - 0.6, 0, backZ - 0.4]}><Lantern y={RH - 1.2} light={lights} /></group>

      {/* ── 천체 먼지 (god-ray 속 미세 입자) — count는 scaleCount로 티어 감축 ── */}
      <Sparkles
        count={scaleCount(26)}
        scale={[RW - 3, RH - 1.5, RD - 3]}
        position={[0, RH / 2 - 0.4, 0.6]}
        size={2.4}
        speed={0.16}
        opacity={0.32}
        color={dustColor}
      />
    </group>
  );
}

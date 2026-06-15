'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — 사상과 언어 (Thought & Language) 세트피스  [구현 완료]
//  setPieces: hangeul-wall(훈민정음 자모 음각 판각 벽) · scholar-desk(서안·붓·
//  연적·펼친 책) · calligraphy-banners(세로 서예 족자) · bamboo-grove(대나무 화분 군).
//  무드: 청록(단청 teal)·먹. 방=[O,0,0], RW=RD=18, openWalls=['west'].
//  계약: 중앙 받침대 줄(z=rz, x≈rx+back)·서쪽 문(통로) 비우고 측벽/뒷벽/모서리만.
//  견본 동급 디테일: 박스 금지 · PBR 텍스처 · 절제된 라이트(그림자 라이트 추가 금지).
// ════════════════════════════════════════════════════════════════
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Sparkles } from '@react-three/drei';
import {
  ROOM_WIDTH, ROOM_DEPTH, ROOM_HEIGHT, ROOM_THEMES, PALETTE,
} from '@/lib/constants';
import {
  woodProps, fabricProps, hanjiProps, plasterProps, brassProps, darkWoodSolidProps,
} from '@/lib/materials';
import { getQuality, scaleCount } from '@/lib/quality';
import type { RoomConfig } from '@/data/rooms';

type ThemeValue = (typeof ROOM_THEMES)[keyof typeof ROOM_THEMES];

const RW = ROOM_WIDTH, RD = ROOM_DEPTH, RH = ROOM_HEIGHT;
const WALL_T = 0.2; // matches RoomShell interior wall thickness

// ── SSR-safe local canvas helper (textures.ts 패턴 준수) ─────────
const hasDOM = typeof document !== 'undefined';
function canvasTex(
  w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void,
): THREE.Texture {
  if (!hasDOM) {
    const t = new THREE.DataTexture(new Uint8Array([180, 170, 150, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  }
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

const cssOf = (hex: number) =>
  `#${hex.toString(16).padStart(6, '0')}`;

// Hoisted bamboo colors (avoid per-frame THREE.Color allocation)
const CULM_COLOR = new THREE.Color(PALETTE.dcTeal)
  .lerp(new THREE.Color(PALETTE.dcGreen), 0.45).getHex();
const LEAF_COLOR = PALETTE.dcGreen;

// 훈민정음 자모 음각판: 먹빛 바탕에 청록·금 테, 자모를 깊게 새긴 듯한 명암.
function jamoPanelTexture(glyph: string, accent: number): THREE.Texture {
  return canvasTex(256, 320, (ctx) => {
    const W = 256, H = 320;
    // aged wood-block ground (짙은 먹빛 판목)
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#241a12');
    g.addColorStop(1, '#160f09');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // subtle grain streaks
    ctx.globalAlpha = 0.14;
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = i % 2 ? '#3a2a1a' : '#0c0805';
      ctx.lineWidth = 0.8 + Math.random() * 1.2;
      const y = Math.random() * H;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y + (Math.random() - 0.5) * 8);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // teal/gold incised border (음각 테두리)
    ctx.strokeStyle = cssOf(accent);
    ctx.lineWidth = 6;
    ctx.strokeRect(16, 16, W - 32, H - 32);
    ctx.strokeStyle = 'rgba(232,200,120,0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    // the glyph — carved: dark cut + lit upper-left bevel
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 168px "Noto Serif KR", serif`;
    // shadow (deep cut)
    ctx.fillStyle = '#0a0604';
    ctx.fillText(glyph, W / 2 + 3, H / 2 + 4);
    // bevel highlight (light catches one edge)
    ctx.fillStyle = 'rgba(143,191,127,0.30)';
    ctx.fillText(glyph, W / 2 - 2, H / 2 - 2);
    // body ink
    ctx.fillStyle = '#120c07';
    ctx.fillText(glyph, W / 2, H / 2);
  });
}

// 세로 서예 족자: 한지 바탕에 먹 행서/초서 느낌의 세로 문장.
function calligraphyTexture(lines: string[], seed: number): THREE.Texture {
  return canvasTex(220, 760, (ctx) => {
    const W = 220, H = 760;
    // warm hanji ground
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#efe6d2');
    g.addColorStop(0.5, '#e7dabd');
    g.addColorStop(1, '#ddccac');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // faint fiber/foxing
    ctx.globalAlpha = 0.10;
    for (let i = 0; i < 30; i++) {
      ctx.fillStyle = '#8a5a2a';
      const x = Math.random() * W, y = Math.random() * H, r = 2 + Math.random() * 6;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // ink columns (세로쓰기), right-to-left
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cols = lines.length;
    const colW = W / (cols + 0.5);
    lines.forEach((line, ci) => {
      const cx = W - colW * (ci + 0.75);
      const chars = Array.from(line);
      const fs = Math.min(56, (H - 90) / chars.length);
      ctx.font = `700 ${fs}px "Noto Serif KR", serif`;
      const startY = (H - (chars.length - 1) * fs * 1.18) / 2;
      chars.forEach((ch, i) => {
        // brush ink with slight tonal variation
        const ink = 18 + ((i * 37 + ci * 53 + seed) % 22);
        ctx.fillStyle = `rgb(${ink},${ink - 4},${Math.max(0, ink - 8)})`;
        ctx.fillText(ch, cx, startY + i * fs * 1.18);
      });
    });
    // red seal (낙관) bottom
    ctx.fillStyle = 'rgba(140,47,35,0.92)';
    ctx.fillRect(W / 2 - 22, H - 70, 44, 44);
    ctx.fillStyle = '#efe6d2';
    ctx.font = `700 26px "Noto Serif KR", serif`;
    ctx.fillText('印', W / 2, H - 47);
  });
}

// 현판: 주칠 바탕에 금니 가로 편액 (horizontal lacquer name-board)
function headerPlateTexture(title: string): THREE.Texture {
  return canvasTex(512, 128, (ctx) => {
    const W = 512, H = 128;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#9a352a');
    g.addColorStop(1, '#6e231a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // gold inner border
    ctx.strokeStyle = 'rgba(232,200,120,0.7)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    // gilt characters
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 76px "Noto Serif KR", serif`;
    // deep cut shadow then gold face
    ctx.fillStyle = 'rgba(20,8,4,0.8)';
    ctx.fillText(title, W / 2 + 2, H / 2 + 3);
    ctx.fillStyle = '#e8c878';
    ctx.fillText(title, W / 2, H / 2);
  });
}

// ── A single carved jamo FACE (recessed engraved plane — per-glyph canvas texture) ──
// 글리프마다 고유 캔버스 텍스처 map을 쓰므로 단일 instanced material로 합칠 수 없다 → 개별 유지.
// 상수 material인 wood frame / brass ring 은 HangeulWall에서 패널 전체를 InstancedMesh로 합친다.
function JamoFace({
  glyph, accent, size,
}: { glyph: string; accent: number; size: number }) {
  const tex = useMemo(() => jamoPanelTexture(glyph, accent), [glyph, accent]);
  const w = size, h = size * 1.25;
  // recessed engraved face (음각 — pushed back into the frame). 원본 panel 그룹 내 [0,0,0.018].
  return (
    <mesh position={[0, 0, 0.018]}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial
        map={tex}
        roughness={0.82}
        metalness={0.06}
        envMapIntensity={0.4}
      />
    </mesh>
  );
}

// 패널 wood frame / brass ring 인스턴서 — 모든 패널이 동일 size(cell)라 geometry/material 상수.
// per-instance 변환은 패널 위치(평행이동)뿐 → base geometry 그대로 사용(스케일 없음), 픽셀 동일.
// frame: castShadow+receiveShadow(원본 동일). ring: 그림자 없음·DoubleSide(원본 동일).
function JamoFrames({ positions, size }: { positions: [number, number, number][]; size: number }) {
  const frameRef = useRef<THREE.InstancedMesh>(null);
  const ringRef = useRef<THREE.InstancedMesh>(null);
  const w = size, h = size * 1.25;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const fr = frameRef.current;
    if (fr) {
      for (let i = 0; i < positions.length; i++) {
        m.makeTranslation(positions[i][0], positions[i][1], positions[i][2]);
        fr.setMatrixAt(i, m);
      }
      fr.instanceMatrix.needsUpdate = true;
      fr.count = positions.length;
    }
    const rg = ringRef.current;
    if (rg) {
      for (let i = 0; i < positions.length; i++) {
        // ring sat at +0.04 inside the original panel group
        m.makeTranslation(positions[i][0], positions[i][1], positions[i][2] + 0.04);
        rg.setMatrixAt(i, m);
      }
      rg.instanceMatrix.needsUpdate = true;
      rg.count = positions.length;
    }
  }, [positions]);
  return (
    <>
      {/* outer wood frames (raised) */}
      <instancedMesh ref={frameRef} args={[undefined, undefined, positions.length]} castShadow receiveShadow>
        <boxGeometry args={[w + 0.1, h + 0.1, 0.07]} />
        <meshStandardMaterial {...darkWoodSolidProps} />
      </instancedMesh>
      {/* thin brass channels around the recess */}
      <instancedMesh ref={ringRef} args={[undefined, undefined, positions.length]}>
        <ringGeometry args={[Math.min(w, h) * 0.62, Math.min(w, h) * 0.66, 4, 1]} />
        <meshStandardMaterial {...brassProps} side={THREE.DoubleSide} />
      </instancedMesh>
    </>
  );
}

// ── Hangeul jamo wall: a panel of carved 자모 mounted on a teal-edged backing ──
function HangeulWall({ accent }: { accent: number }) {
  const q = getQuality();
  // 자음(ㄱㄴㄷㄹㅁ) 위 줄 · 모음(ㅏㅑㅓㅕㅗ) 아래 줄.
  // mid/low: 음각판은 가장 무거운 고밀도 인스턴스(패널당 3메시) → 열 수만 단계 감축.
  // high는 5열 2행=10패널 그대로. 형태(자모 격자 + 현판 + 청록 테)는 유지.
  const cols = q.tier === 'high' ? 5 : q.tier === 'mid' ? 4 : 3;
  const consonants = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ'].slice(0, cols);
  const vowels = ['ㅏ', 'ㅑ', 'ㅓ', 'ㅕ', 'ㅗ'].slice(0, cols);
  const cell = 0.92;
  const gap = 1.04;
  const startX = -((cols - 1) / 2) * gap;
  const plaster = useMemo(() => plasterProps(PALETTE.woodDark, 2), []);
  const headerTex = useMemo(() => headerPlateTexture('訓民正音'), []);
  const boardW = cols * gap + 0.5;
  const boardH = 2 * gap + 0.6;
  const trim = 0.09;
  // 자음(윗줄)·모음(아랫줄) 패널 위치 — frame/ring 인스턴스용. face 그룹 위치와 정확히 동일.
  const panelPositions = useMemo<[number, number, number][]>(() => {
    const out: [number, number, number][] = [];
    for (let i = 0; i < consonants.length; i++) out.push([startX + i * gap, gap / 2 + 0.05, 0.06]);
    for (let i = 0; i < vowels.length; i++) out.push([startX + i * gap, -gap / 2 - 0.05, 0.06]);
    return out;
  }, [consonants.length, vowels.length, startX, gap]);
  return (
    <group>
      {/* lacquered backing board */}
      <mesh position={[0, 0, -0.05]} receiveShadow castShadow>
        <boxGeometry args={[boardW, boardH, 0.09]} />
        <meshStandardMaterial {...plaster} />
      </mesh>
      {/* teal rectangular frame trim (4 bars) */}
      {([
        [0, boardH / 2, boardW + trim, trim],
        [0, -boardH / 2, boardW + trim, trim],
        [-boardW / 2, 0, trim, boardH + trim],
        [boardW / 2, 0, trim, boardH + trim],
      ] as const).map(([bx, by, bw, bh], i) => (
        <mesh key={i} position={[bx, by, 0.012]}>
          <boxGeometry args={[bw, bh, 0.05]} />
          <meshStandardMaterial color={accent} roughness={0.45} metalness={0.12} envMapIntensity={0.6} />
        </mesh>
      ))}
      {/* header plate (훈민정음 현판) */}
      <group position={[0, boardH / 2 + 0.34, 0.06]}>
        <mesh castShadow>
          <boxGeometry args={[2.3, 0.58, 0.06]} />
          <meshStandardMaterial color={PALETTE.lacquer} roughness={0.32} metalness={0.12} />
        </mesh>
        <mesh position={[0, 0, 0.032]}>
          <planeGeometry args={[2.22, 0.52]} />
          <meshStandardMaterial map={headerTex} roughness={0.4} metalness={0.14} envMapIntensity={0.5} />
        </mesh>
      </group>
      {/* 패널 wood frame + brass ring 을 전 패널 묶어 InstancedMesh로(드로우콜 2×패널 → 2).
          위치는 아래 face 그룹과 동일(자음 윗줄·모음 아랫줄, z=0.06). */}
      <JamoFrames positions={panelPositions} size={cell} />
      {/* 음각 face 만 글리프별 고유 텍스처라 개별 메시 유지 */}
      {consonants.map((g, i) => (
        <group key={`c${i}`} position={[startX + i * gap, gap / 2 + 0.05, 0.06]}>
          <JamoFace glyph={g} accent={accent} size={cell} />
        </group>
      ))}
      {vowels.map((g, i) => (
        <group key={`v${i}`} position={[startX + i * gap, -gap / 2 - 0.05, 0.06]}>
          <JamoFace glyph={g} accent={accent} size={cell} />
        </group>
      ))}
    </group>
  );
}

// ── Vertical hanging scroll 족자 (wooden rollers + hanji calligraphy) ──
function CalligraphyBanner({
  lines, seed, width = 0.86, height = 3.0,
}: { lines: string[]; seed: number; width?: number; height?: number }) {
  const tex = useMemo(() => calligraphyTexture(lines, seed), [lines, seed]);
  const hanji = useMemo(() => hanjiProps(PALETTE.hanji, 1), []);
  const rollerR = width * 0.06;
  return (
    <group>
      {/* mounting silk border (비단 장황) — slightly wider */}
      <mesh position={[0, 0, -0.012]} castShadow>
        <planeGeometry args={[width + 0.14, height + 0.3]} />
        <meshStandardMaterial {...hanji} color={PALETTE.hanjiDim} side={THREE.DoubleSide} />
      </mesh>
      {/* calligraphy field */}
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          map={tex}
          roughness={0.92}
          metalness={0}
          envMapIntensity={0.28}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* top & bottom wooden rollers (축) */}
      {[height / 2 + 0.16, -height / 2 - 0.16].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[rollerR, rollerR, width + 0.34, 14]} />
          <meshStandardMaterial {...darkWoodSolidProps} />
        </mesh>
      ))}
      {/* brass roller end caps */}
      {([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([sx, sy], i) => (
        <mesh
          key={i}
          position={[sx * (width / 2 + 0.17), sy * (height / 2 + 0.16), 0]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[rollerR * 1.25, rollerR * 1.25, 0.04, 12]} />
          <meshStandardMaterial {...brassProps} />
        </mesh>
      ))}
      {/* hanging cord at top */}
      <mesh position={[0, height / 2 + 0.34, 0]}>
        <boxGeometry args={[0.012, 0.36, 0.012]} />
        <meshStandardMaterial color={PALETTE.lacquer} roughness={0.6} metalness={0.05} />
      </mesh>
    </group>
  );
}

// ── 서안 (low scholar's writing desk) with brush, water-dropper, open book ──
function ScholarDesk({ accent }: { accent: number }) {
  const wood = useMemo(() => woodProps(PALETTE.woodMid, PALETTE.woodDark, 1, 3), []);
  const lacWood = darkWoodSolidProps;
  const cloth = useMemo(() => fabricProps(accent, 1), [accent]);
  const hanji = useMemo(() => hanjiProps(PALETTE.hanji, 1), []);
  const topW = 1.5, topD = 0.72, topY = 0.42, topT = 0.05;
  return (
    <group>
      {/* floor cushion 방석 */}
      <mesh position={[0, 0.04, 0.62]} castShadow receiveShadow>
        <boxGeometry args={[0.62, 0.08, 0.62]} />
        <meshStandardMaterial {...cloth} />
      </mesh>
      {/* desk top with curved 'horn' ends suggestion (beveled overhang) */}
      <mesh position={[0, topY, 0]} castShadow receiveShadow>
        <boxGeometry args={[topW, topT, topD]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      {/* under-apron */}
      <mesh position={[0, topY - 0.06, 0]} castShadow>
        <boxGeometry args={[topW - 0.16, 0.06, topD - 0.18]} />
        <meshStandardMaterial {...lacWood} />
      </mesh>
      {/* four legs (slightly splayed via inset) */}
      {([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([sx, sz], i) => (
        <mesh
          key={i}
          position={[sx * (topW / 2 - 0.12), topY / 2 - 0.02, sz * (topD / 2 - 0.1)]}
          castShadow
        >
          <boxGeometry args={[0.055, topY - 0.04, 0.055]} />
          <meshStandardMaterial {...lacWood} />
        </mesh>
      ))}

      {/* ── open book on the desk (한지 펼친 책) ── */}
      <group position={[-0.18, topY + topT / 2, 0.02]}>
        {/* two facing leaves with a center fold */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.2, 0.012, 0]} rotation={[-Math.PI / 2, 0, s * 0.04]} castShadow>
            <planeGeometry args={[0.38, 0.5]} />
            <meshStandardMaterial {...hanji} side={THREE.DoubleSide} />
          </mesh>
        ))}
        {/* faint ink columns on the right leaf */}
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0.08 + i * 0.07, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.008, 0.4]} />
            <meshStandardMaterial color={PALETTE.ink} roughness={0.9} transparent opacity={0.5} />
          </mesh>
        ))}
        {/* center spine fold shadow */}
        <mesh position={[0, 0.013, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.02, 0.5]} />
          <meshStandardMaterial color={PALETTE.woodDark} roughness={0.9} transparent opacity={0.4} />
        </mesh>
      </group>

      {/* ── 벼루 (ink stone) ── */}
      <mesh position={[0.42, topY + topT / 2 + 0.02, -0.16]} castShadow>
        <boxGeometry args={[0.2, 0.04, 0.14]} />
        <meshStandardMaterial color={PALETTE.ink} roughness={0.35} metalness={0.12} envMapIntensity={0.6} />
      </mesh>
      {/* wet ink pool */}
      <mesh position={[0.42, topY + topT / 2 + 0.041, -0.16]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.06, 16]} />
        <meshStandardMaterial color={0x05030a} roughness={0.1} metalness={0.2} envMapIntensity={1.1} />
      </mesh>
      {/* 먹 (ink stick) resting on the stone */}
      <mesh position={[0.42, topY + topT / 2 + 0.05, 0.0]} rotation={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[0.03, 0.03, 0.12]} />
        <meshStandardMaterial color={0x0c0a08} roughness={0.5} metalness={0.05} />
      </mesh>

      {/* ── 붓 (brush) on a small rest ── */}
      <group position={[0.34, topY + topT / 2 + 0.03, 0.22]} rotation={[0, 0, -0.06]}>
        {/* shaft */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.008, 0.008, 0.34, 10]} />
          <meshStandardMaterial color={PALETTE.woodLight} roughness={0.6} metalness={0.05} />
        </mesh>
        {/* brass ferrule */}
        <mesh position={[0.13, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.011, 0.011, 0.03, 10]} />
          <meshStandardMaterial {...brassProps} />
        </mesh>
        {/* tip (먹 묻은 호) */}
        <mesh position={[0.18, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
          <coneGeometry args={[0.013, 0.06, 10]} />
          <meshStandardMaterial color={0x0d0a07} roughness={0.7} />
        </mesh>
      </group>
      {/* brush rest 붓걸이 */}
      <mesh position={[0.34, topY + topT / 2 + 0.018, 0.22]}>
        <boxGeometry args={[0.18, 0.012, 0.02]} />
        <meshStandardMaterial {...brassProps} />
      </mesh>

      {/* ── 연적 (water dropper) — small ceramic gourd ── */}
      <group position={[0.66, topY + topT / 2 + 0.035, 0.18]}>
        <mesh castShadow>
          <sphereGeometry args={[0.045, 16, 14]} />
          <meshStandardMaterial color={accent} roughness={0.25} metalness={0.08} envMapIntensity={0.8} />
        </mesh>
        <mesh position={[0, 0.045, 0]} castShadow>
          <sphereGeometry args={[0.026, 12, 10]} />
          <meshStandardMaterial color={accent} roughness={0.25} metalness={0.08} envMapIntensity={0.8} />
        </mesh>
        {/* spout */}
        <mesh position={[0.045, 0.02, 0]} rotation={[0, 0, -0.7]}>
          <cylinderGeometry args={[0.006, 0.009, 0.04, 8]} />
          <meshStandardMaterial color={accent} roughness={0.25} metalness={0.08} />
        </mesh>
      </group>
    </group>
  );
}

// 단위 원기둥 base geometry (마디 줄기 = 절두원뿔 top 0.94 / bottom 1.0, 마디링 = 등반경 1.0).
// per-seg taper/segH 차이는 인스턴스 행렬 scale로 베이크 → 단위 형상 × scale = 원본 형상 픽셀 동일.
// radial(둘레 분할)만 티어 의존이라 컴포넌트 단위로 base geometry를 만든다(같은 그루브는 동일 radial 공유).

// ── 대나무 (bamboo culm) — segmented stalk with nodes + sparse leaves ──
// 줄기 마디는 군집×그루×마디로 곱해져 가장 무겁다. 줄기 절두원뿔(상수 material)과 마디링
// (상수 material)을 각각 단일 InstancedMesh로 합쳐 드로우콜 (마디수)→2 로 축소한다.
// per-seg taper(크기)만 다르고 색/형상은 동일 → 단위 geometry + scale 행렬로 픽셀 동일.
// 잎(DoubleSide·클러스터별 RNG 회전)은 개별 메시 유지. RNG r()은 인자만의 순수 함수라
// 호출 순서가 결과에 영향 없음(기존 r(0)/r(i)/r(i+1) 호출은 그대로 보존).
function Bamboo({ height, radius, lean, seed }: {
  height: number; radius: number; lean: number; seed: number;
}) {
  const q = getQuality();
  // 줄기 마디 인스턴스가 군집×그루×마디로 곱해져 가장 무겁다 → mid/low에서 절감.
  // high: 기존값 그대로(마디 0.4m, 라디얼 10, 잎클러스터 상위 2마디, 잎 3장).
  const segLen = q.tier === 'high' ? 0.4 : q.tier === 'mid' ? 0.55 : 0.72; // 마디 길이 ↑ → 분할 ↓
  const segs = Math.max(3, Math.round(height / segLen));
  const segH = height / segs;
  const radial = q.tier === 'high' ? 10 : q.tier === 'mid' ? 7 : 6; // 원기둥 둘레 분할
  const leafCount = q.tier === 'high' ? 3 : q.tier === 'mid' ? 2 : 1; // 클러스터당 잎 수
  const leafFrom = q.tier === 'low' ? 1 : 2; // 잎 다는 상위 마디 수(low는 끝마디만)
  // pseudo-random but stable
  const r = (n: number) => {
    const s = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453;
    return s - Math.floor(s);
  };

  // 마디별 인스턴스 행렬을 기존 루프와 동일 순서로 수집(줄기·마디링). 잎 데이터도 함께 수집.
  const built = useMemo(() => {
    const culm: THREE.Matrix4[] = [];
    const node: THREE.Matrix4[] = [];
    const leafGroups: { y: number; rotY: number; rotZ: number }[] = [];
    const q0 = new THREE.Quaternion(); // 줄기·마디링은 회전 없음(단위 사분면)
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();
    for (let i = 0; i < segs; i++) {
      const taper = 1 - (i / segs) * 0.35;
      // 줄기: per-seg group [0, segH*(i+0.5), 0] · 단위콘 scale [r*taper, segH*0.96, r*taper]
      //   단위콘(top 0.94/bottom 1.0)을 균등(x,z) scale → top r*taper*0.94 / bottom r*taper = 원본.
      const cm = new THREE.Matrix4();
      pos.set(0, segH * (i + 0.5), 0);
      scl.set(radius * taper, segH * 0.96, radius * taper);
      cm.compose(pos, q0, scl);
      culm.push(cm);
      // 마디링: 추가 로컬오프셋 [0, segH*0.48, 0] · 단위실린더 scale [r*taper*1.08, 0.015, r*taper*1.08]
      const nm = new THREE.Matrix4();
      pos.set(0, segH * (i + 0.5) + segH * 0.48, 0);
      scl.set(radius * taper * 1.08, 0.015, radius * taper * 1.08);
      nm.compose(pos, q0, scl);
      node.push(nm);
      // 상위 마디 잎 클러스터(기존과 동일 조건/회전, r() 호출 보존)
      if (i > segs - 1 - leafFrom) {
        leafGroups.push({
          y: segH * (i + 0.5) + segH * 0.4,
          rotY: r(i) * Math.PI * 2,
          rotZ: 0.5 + r(i + 1) * 0.6,
        });
      }
    }
    return { culm, node, leafGroups };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [segs, segH, radius, radial, leafFrom, seed]);

  const culmRef = useRef<THREE.InstancedMesh>(null);
  const nodeRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const cm = culmRef.current;
    if (cm) {
      for (let i = 0; i < built.culm.length; i++) cm.setMatrixAt(i, built.culm[i]);
      cm.instanceMatrix.needsUpdate = true;
      cm.count = built.culm.length;
    }
    const nm = nodeRef.current;
    if (nm) {
      for (let i = 0; i < built.node.length; i++) nm.setMatrixAt(i, built.node[i]);
      nm.instanceMatrix.needsUpdate = true;
      nm.count = built.node.length;
    }
  }, [built]);

  // 같은 root 회전 그룹 [0, r(0)*PI, lean] 아래에 InstancedMesh를 두어 인스턴스 로컬행렬이
  // 원본 메시 로컬변환과 동일 공간에 놓이게 한다(중첩 회전 합성 불필요).
  return (
    <group rotation={[0, r(0) * Math.PI, lean]}>
      {/* 줄기 절두원뿔 — castShadow(원본과 동일), 단위콘(top 0.94/bottom 1.0, height 1) */}
      <instancedMesh ref={culmRef} args={[undefined, undefined, built.culm.length]} castShadow>
        <cylinderGeometry args={[0.94, 1, 1, radial]} />
        <meshStandardMaterial color={CULM_COLOR} roughness={0.55} metalness={0.04} />
      </instancedMesh>
      {/* 마디링 — 그림자 캐스트 없음(원본과 동일), 단위실린더(top=bottom 1.0, height 1) */}
      <instancedMesh ref={nodeRef} args={[undefined, undefined, built.node.length]}>
        <cylinderGeometry args={[1, 1, 1, radial]} />
        <meshStandardMaterial color={PALETTE.woodDark} roughness={0.6} />
      </instancedMesh>
      {/* 잎 클러스터 — DoubleSide 유지(인스턴싱 제외), 위치/회전은 원본과 동일 */}
      {built.leafGroups.map((lg, gi) => (
        <group key={gi} position={[0, lg.y, 0]} rotation={[0, lg.rotY, lg.rotZ]}>
          {Array.from({ length: leafCount }, (_, k) => k).map((k) => (
            <mesh
              key={k}
              position={[radius * 2 + k * 0.06, k * 0.04, 0]}
              rotation={[0, 0, -0.3 - k * 0.25]}
              castShadow
            >
              <planeGeometry args={[0.34, 0.05]} />
              <meshStandardMaterial
                color={LEAF_COLOR}
                roughness={0.7}
                metalness={0}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

// ── Planter pot with a grove of bamboo ──
function BambooPlanter({ accent }: { accent: number }) {
  const q = getQuality();
  const stone = darkWoodSolidProps;
  // 화분당 5그루(가장 키 큰 2그루를 항상 포함해 군집 실루엣 유지) → mid/low에서 그루 수 감축.
  const allCulms: { h: number; r: number; lean: number; x: number; z: number; seed: number }[] = [
    { h: 2.9, r: 0.04, lean: -0.04, x: 0.12, z: 0.08, seed: 7 },
    { h: 2.6, r: 0.037, lean: -0.02, x: 0.06, z: -0.12, seed: 17 },
    { h: 2.4, r: 0.035, lean: 0.03, x: 0.0, z: 0.0, seed: 3 },
    { h: 2.1, r: 0.03, lean: 0.06, x: -0.13, z: 0.05, seed: 11 },
    { h: 1.8, r: 0.028, lean: 0.05, x: -0.08, z: -0.1, seed: 23 },
  ];
  const culmCount = q.tier === 'high' ? 5 : q.tier === 'mid' ? 3 : 2;
  const culms = allCulms.slice(0, culmCount);
  const potSeg = q.tier === 'high' ? 18 : q.tier === 'mid' ? 14 : 10; // 화분 둘레 분할
  const rimSeg = q.tier === 'high' ? 20 : q.tier === 'mid' ? 14 : 10;
  return (
    <group>
      {/* 청자 화분 (celadon planter) */}
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.34, 0.27, 0.4, potSeg]} />
        <meshStandardMaterial color={accent} roughness={0.3} metalness={0.08} envMapIntensity={0.7} />
      </mesh>
      {/* rim */}
      <mesh position={[0, 0.4, 0]}>
        <torusGeometry args={[0.34, 0.02, 8, rimSeg]} />
        <meshStandardMaterial color={accent} roughness={0.3} metalness={0.1} />
      </mesh>
      {/* foot */}
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.27, 0.29, 0.04, potSeg]} />
        <meshStandardMaterial {...stone} />
      </mesh>
      {/* soil */}
      <mesh position={[0, 0.39, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.31, potSeg]} />
        <meshStandardMaterial color={PALETTE.ink} roughness={1} />
      </mesh>
      {culms.map((c, i) => (
        <group key={i} position={[c.x, 0.38, c.z]}>
          <Bamboo height={c.h} radius={c.r} lean={c.lean} seed={c.seed} />
        </group>
      ))}
    </group>
  );
}

export default function ThoughtSet({ room, theme }: { room: RoomConfig; theme: ThemeValue }) {
  const q = getQuality();
  const [rx, , rz] = room.position;
  const accent = theme.dancheong; // 청록(teal) for thought room
  const inner = 0.18; // gap from interior wall face

  // World-space anchors. openWalls=['west'] (x = rx - RW/2) is the entrance → keep clear.
  // East wall (x = rx + RW/2) is the far/back wall behind pedestals.
  const eastX = rx + RW / 2 - WALL_T - inner;
  const northZ = rz - RD / 2 + WALL_T + inner; // -z side wall
  const southZ = rz + RD / 2 - WALL_T - inner; // +z side wall

  const motes = scaleCount(26); // 먼지 입자 수 — tier별 축소(high=26)

  return (
    <group>
      {/* ① 훈민정음 자모 음각/판각 벽 — NORTH side wall, mounted at eye height.
          Local +z faces interior (toward +z, into the room). */}
      <group position={[rx, RH * 0.46, northZ]}>
        <HangeulWall accent={accent} />
      </group>

      {/* ③ calligraphy banners — pair flanking the hangeul wall on the EAST back wall,
          facing -x into the room. */}
      <group position={[eastX, RH * 0.5, rz - 4.2]} rotation={[0, -Math.PI / 2, 0]}>
        <CalligraphyBanner lines={['訓民正音']} seed={1} />
      </group>
      <group position={[eastX, RH * 0.5, rz + 4.2]} rotation={[0, -Math.PI / 2, 0]}>
        <CalligraphyBanner lines={['言文一致']} seed={5} />
      </group>
      {/* a taller central banner on the SOUTH wall, facing -z into the room */}
      <group position={[rx - 5.6, RH * 0.5, southZ]} rotation={[0, Math.PI, 0]}>
        <CalligraphyBanner lines={['溫故知新']} seed={9} width={0.94} height={3.3} />
      </group>

      {/* ② 서안 (scholar's desk) — far back-east corner (+z side), out of the
          central pedestal row, facing roughly toward the room center. */}
      <group position={[rx + RW / 2 - 2.4, 0.01, rz + RD / 2 - 2.6]} rotation={[0, -2.35, 0]}>
        <ScholarDesk accent={accent} />
      </group>

      {/* ④ 대나무 화분 군 (bamboo grove) — three corners, framing the room
          without blocking the central pedestal row or the west doorway. */}
      {/* back-east + north corner */}
      <group position={[rx + RW / 2 - 1.5, 0, rz - RD / 2 + 1.7]}>
        <BambooPlanter accent={accent} />
      </group>
      {/* front-south corner (flanks the west entrance, clear of the doorway gap) */}
      <group position={[rx - RW / 2 + 2.0, 0, rz + RD / 2 - 2.0]}>
        <BambooPlanter accent={accent} />
      </group>
      {/* front-north corner (mirror, frames the entrance) — drop on low to cut a whole grove */}
      {q.tier !== 'low' && (
        <group position={[rx - RW / 2 + 2.0, 0, rz - RD / 2 + 2.0]}>
          <BambooPlanter accent={accent} />
        </group>
      )}

      {/* decorative accent lights — kept on high/mid, dropped on low (q.setPieceLights) */}
      {q.setPieceLights && (
        <>
          {/* gentle teal accent fill near the hangeul wall (cheap, no shadow, small range) */}
          <pointLight
            position={[rx, RH * 0.55, northZ + 1.4]}
            intensity={0.8}
            distance={6.5}
            color={theme.light}
          />
          {/* warm reading glow over the scholar's desk */}
          <pointLight
            position={[rx + RW / 2 - 2.4, 1.7, rz + RD / 2 - 2.6]}
            intensity={0.7}
            distance={4.2}
            color={PALETTE.lightLantern}
          />
        </>
      )}

      {/* drifting scholarly dust motes — quiet, ink-and-teal mood */}
      {motes > 0 && (
        <Sparkles
          count={motes}
          scale={[RW * 0.7, RH * 0.6, RD * 0.7]}
          position={[rx, RH * 0.5, rz]}
          size={1.6}
          speed={0.18}
          opacity={0.35}
          color={cssOf(PALETTE.hanjiDim)}
          noise={0.4}
        />
      )}
    </group>
  );
}

'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — 두루마리 (rolled scroll) — 무구정광대다라니경
//  세계 最古 목판 인쇄 두루마리. 견본(SeonjangBook) 동급 디테일.
//  ① 말린 한지 원통(두께·비대칭·끝단 말림 결) ② 양끝 목재/옥 軸(축)
//  + 손잡이 매듭/돌출 ③ 한쪽으로 펼쳐진 자락(평평 한지 + 목판 인쇄
//  세로 한자 격자 + 계선) + 자락 끝 살짝 말림. 노화감.
//  계약: x=z=0 중심, y=0 평면 위(최저점 y≈0), 위로 빌드.
// ════════════════════════════════════════════════════════════════
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Book } from '@/data/books';
import { hanjiProps, woodProps, brassProps, darkBrassProps } from '@/lib/materials';
import { PALETTE } from '@/lib/constants';

interface Props {
  book: Book;
  hovered?: boolean;
}

export default function Scroll({ book, hovered = false }: Props) {
  // ── Derive proportions from bookSize (footprint), grounded to a real scroll ──
  const [bw, , bd] = book.bookSize;
  // The scroll lies along x. Roll radius keyed to depth; total span keyed to width.
  const rollR = THREE.MathUtils.clamp(bd * 1.4, 0.085, 0.135); // paper-roll radius
  const rollLen = THREE.MathUtils.clamp(bw * 0.62, 0.3, 0.42); // hanji width (along x)
  const unfurl = THREE.MathUtils.clamp(bw * 1.05, 0.5, 0.66); // unrolled tongue length (-z)

  const hanji = hanjiProps(book.pageColor, 1);
  const axleWood = woodProps(book.coverColor, book.spineColor, 1, 2);

  // ── Slightly asymmetric, layered roll: a few telescoped paper rings so the
  //    edge reads as wound sheets rather than a clean tube. ──
  const layers = useMemo(() => {
    const rand = mulberry(0x126); // 국보 제126호 — stable seed
    const arr: { r: number; len: number; tilt: number }[] = [];
    const N = 4;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      arr.push({
        r: rollR * (1 - t * 0.16) + (rand() - 0.5) * 0.004,
        len: rollLen * (1 - t * 0.05),
        tilt: (rand() - 0.5) * 0.05, // micro-asymmetry
      });
    }
    return arr;
  }, [rollR, rollLen]);

  // ── Vertical hanja columns of woodblock print on the unrolled tongue ──
  //    Thin emboss bars (계선) + per-column glyph blocks. 3D, no new texture API.
  const print = useMemo(() => {
    const rand = mulberry(0x9a2);
    const cols = 9; // vertical text columns
    const margin = rollLen * 0.12;
    const usableW = rollLen - margin * 2;
    const colW = usableW / cols;
    const data: {
      x: number;
      glyphs: { z: number; h: number; w: number; ink: number }[];
    }[] = [];
    const zTop = -rollR - 0.02;
    const zRun = unfurl - 0.1;
    for (let c = 0; c < cols; c++) {
      const x = -usableW / 2 + colW * (c + 0.5);
      const glyphs: { z: number; h: number; w: number; ink: number }[] = [];
      const rows = 11 + Math.floor(rand() * 3);
      const step = zRun / rows;
      for (let r = 0; r < rows; r++) {
        if (rand() < 0.06) continue; // occasional gap/wear
        glyphs.push({
          z: zTop - step * (r + 0.5),
          h: step * (0.52 + rand() * 0.16),
          w: colW * (0.5 + rand() * 0.14),
          ink: 0.55 + rand() * 0.4, // ink density → faintly varied tone
        });
      }
      data.push({ x, glyphs });
    }
    return { data, colW, zTop, zRun };
  }, [rollLen, rollR, unfurl]);

  const emiss = hovered ? 0.045 : 0.0;
  const inkBase = PALETTE.ink;

  // Roll axis is along x; cylinders are built along y then rotated about z by 90°.
  const cy = rollR; // center height so lowest point sits on y=0

  return (
    <group>
      {/* ════ Unrolled tongue (자락) — flat hanji running out in -z ════ */}
      <group position={[0, 0, 0]}>
        {/* paper bed: a thin slab just above the floor, faint sag avoided */}
        <mesh
          position={[0, 0.004, -rollR - unfurl / 2 + 0.02]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
          castShadow
        >
          <planeGeometry args={[rollLen, unfurl, 1, 1]} />
          <meshStandardMaterial
            {...hanji}
            side={THREE.DoubleSide}
            emissive={book.pageColor}
            emissiveIntensity={emiss}
          />
        </mesh>

        {/* under-shadow strip to seat the sheet (no extra light) */}
        <mesh position={[0, 0.0015, -rollR - unfurl / 2 + 0.02]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[rollLen * 1.02, unfurl * 1.02]} />
          <meshStandardMaterial color={inkBase} transparent opacity={0.18} roughness={1} />
        </mesh>

        {/* top & bottom 변란 (border rules) + per-column 계선 + printed glyphs */}
        <group position={[0, 0.0065, 0]}>
          {/* outer frame rules */}
          {[print.zTop, print.zTop - print.zRun].map((z, i) => (
            <mesh key={`fr${i}`} position={[0, 0, z]}>
              <boxGeometry args={[rollLen * 0.88, 0.0016, 0.006]} />
              <meshStandardMaterial color={inkBase} roughness={0.75} metalness={0} />
            </mesh>
          ))}
          {print.data.map((col, ci) => (
            <group key={ci} position={[col.x, 0, 0]}>
              {/* 계선 (column rule) */}
              {ci > 0 && (
                <mesh position={[-print.colW / 2, 0, print.zTop - print.zRun / 2]}>
                  <boxGeometry args={[0.0015, 0.0014, print.zRun]} />
                  <meshStandardMaterial color={inkBase} roughness={0.8} metalness={0} />
                </mesh>
              )}
              {/* printed character blocks */}
              {col.glyphs.map((g, gi) => (
                <mesh key={gi} position={[0, 0, g.z]}>
                  <boxGeometry args={[g.w, 0.0012, g.h]} />
                  <meshStandardMaterial
                    color={inkBase}
                    roughness={0.85}
                    metalness={0}
                    transparent
                    opacity={g.ink}
                  />
                </mesh>
              ))}
            </group>
          ))}
        </group>

        {/* 자락 끝 살짝 말림 (curled leading edge) — a shallow rolled lip */}
        <mesh
          position={[0, rollR * 0.13, -rollR - unfurl + 0.03]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry
            args={[rollR * 0.14, rollR * 0.14, rollLen, 20, 1, true, 0, Math.PI * 1.15]}
          />
          <meshStandardMaterial {...hanji} side={THREE.DoubleSide} />
        </mesh>
        {/* tiny ink offcut / torn corner darkening near the curl */}
        <mesh position={[rollLen * 0.36, 0.006, -rollR - unfurl + 0.12]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[rollLen * 0.16, unfurl * 0.1]} />
          <meshStandardMaterial color={0x6b4a2a} transparent opacity={0.22} roughness={1} />
        </mesh>
      </group>

      {/* ════ Rolled body (말린 한지 원통) — staggered wound layers ════ */}
      {/* Cylinders are built along y, then the whole stack is tipped onto the
          x-axis (the scroll's spin axis) via the wrapper z-rotation. */}
      <group position={[0, cy, 0]} rotation={[0, 0, Math.PI / 2]}>
        {layers.map((L, i) => (
          <group key={i}>
            <mesh rotation={[L.tilt, 0, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[L.r, L.r, L.len, 44, 1, false]} />
              <meshStandardMaterial {...hanji} />
            </mesh>
          </group>
        ))}

        {/* wound-paper spiral seam on both end faces (concentric rings) */}
        {[1, -1].map((s) => (
          <group key={s} position={[0, (s * rollLen) / 2 + s * 0.001, 0]} rotation={[Math.PI / 2, 0, 0]}>
            {[0.34, 0.55, 0.74, 0.9].map((rr, k) => (
              <mesh key={k}>
                <torusGeometry args={[rollR * rr, 0.0016, 6, 40]} />
                <meshStandardMaterial color={0x8a6a42} roughness={0.85} metalness={0} />
              </mesh>
            ))}
            {/* darkened core (rolled-in hole / 축 통로) */}
            <mesh position={[0, 0.001 * s, 0]}>
              <circleGeometry args={[rollR * 0.2, 24]} />
              <meshStandardMaterial color={0x3a2a18} roughness={1} side={THREE.DoubleSide} />
            </mesh>
          </group>
        ))}

        {/* loose tail where paper leaves the roll toward the tongue */}
        <mesh rotation={[Math.PI * 0.18, 0, 0]} position={[0, 0, rollR * 0.96]} castShadow>
          <cylinderGeometry args={[rollR * 1.02, rollR * 1.02, rollLen * 0.99, 40, 1, true, Math.PI * 0.05, Math.PI * 0.4]} />
          <meshStandardMaterial {...hanji} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* ════ 軸 (end axles) — wood shaft + jade/brass finial knobs ════ */}
      {[-1, 1].map((s) => {
        const axleX = (s * rollLen) / 2; // align to paper width end
        return (
          <group key={s} position={[axleX, cy, 0]} rotation={[0, 0, Math.PI / 2]}>
            {/* protruding wood shaft beyond the paper edge */}
            <mesh position={[0, s * 0.06, 0]} castShadow>
              <cylinderGeometry args={[rollR * 0.2, rollR * 0.2, 0.12, 18]} />
              <meshStandardMaterial {...axleWood} />
            </mesh>
            {/* brass collar ferrule where shaft meets the roll */}
            <mesh position={[0, s * 0.012, 0]} castShadow>
              <cylinderGeometry args={[rollR * 0.24, rollR * 0.24, 0.018, 18]} />
              <meshStandardMaterial {...brassProps} />
            </mesh>
            {/* jade/brass knob finial (손잡이) — 옥 jade tone */}
            <mesh position={[0, s * 0.14, 0]} castShadow>
              <sphereGeometry args={[rollR * 0.34, 18, 14]} />
              <meshStandardMaterial
                color={0x6f8f72}
                roughness={0.35}
                metalness={0.12}
                envMapIntensity={0.9}
                emissive={0x223524}
                emissiveIntensity={hovered ? 0.06 : 0.02}
              />
            </mesh>
            {/* thin brass band around the knob base */}
            <mesh position={[0, s * 0.108, 0]}>
              <torusGeometry args={[rollR * 0.3, 0.005, 8, 22]} />
              <meshStandardMaterial {...darkBrassProps} />
            </mesh>
          </group>
        );
      })}

      {/* ════ tie ribbon (한지 매듭 끈) wrapping the roll cross-section ════ */}
      {/* Roll axis = x, so the ribbon ring lies in the y-z plane (around x). */}
      <group position={[rollLen * 0.06, cy, 0]} rotation={[0, Math.PI / 2, Math.PI * 0.55]}>
        <mesh>
          <torusGeometry args={[rollR * 1.03, 0.006, 8, 30, Math.PI * 1.15]} />
          <meshStandardMaterial color={PALETTE.lacquer} roughness={0.55} metalness={0.1} />
        </mesh>
      </group>
      {/* small knot bump on top of the roll */}
      <mesh position={[rollLen * 0.06, cy + rollR * 1.02, 0]}>
        <sphereGeometry args={[0.012, 10, 8]} />
        <meshStandardMaterial color={PALETTE.lacquer} roughness={0.5} metalness={0.1} />
      </mesh>
    </group>
  );
}

// ── Local deterministic PRNG (mulberry32) — stable geometry, no flicker ──
function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

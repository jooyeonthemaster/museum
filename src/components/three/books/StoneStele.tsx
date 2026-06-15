'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — 석각 (engraved stone stele) — EXEMPLAR ASSET
//  천상열차분야지도(국보 제228호) — 동양 最古 석각 천문도.
//  화강암/대리석 슬랩(비신) + 받침 대석 + 앞면 원형 천문도 음각(탁본 느낌)
//  + 가장자리 음각 테두리 + 제액(題額) 음각 + 풍화/이끼/모깎기.
//  계약: x=z=0 중심, y=0 위, 위로 빌드. 견본(SeonjangBook) 품질 기준.
// ════════════════════════════════════════════════════════════════
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Book } from '@/data/books';
import { stoneProps, marbleProps, brassProps, darkBrassProps } from '@/lib/materials';
import { starMapTexture } from '@/lib/textures';
import { PALETTE } from '@/lib/constants';

interface Props {
  book: Book;
  hovered?: boolean;
}

export default function StoneStele({ book, hovered = false }: Props) {
  const [w, h] = book.bookSize;

  // ── Slab geometry (비신) — honor bookSize as the gallery scale source ──
  // The real stele is tall; we keep a dignified upright slab while letting
  // book.bookSize drive overall footprint.
  const slabW = Math.max(0.7, w * 1.35);                 // face width
  const slabH = Math.max(1.35, Math.max(w, h) * 1.95);   // upright height
  const slabT = Math.max(0.16, w * 0.22);                // slab thickness (depth, +z front)

  // Stone presets — granite slab (warm grey) + colder marble core for the
  // polished engraved face. darker veined edge implied by the normal map.
  const granite = useMemo(() => stoneProps(0x6f665b, 2), []);
  const graniteBase = useMemo(() => stoneProps(0x5d564c, 2), []);
  const faceStone = useMemo(
    () => marbleProps(0x736a5d, new THREE.Color(0x4a4338).getHex(), 2),
    []
  );

  const starTex = useMemo(() => starMapTexture(), []);

  // Engraved disc sizing on the face
  const discR = Math.min(slabW, slabH * 0.72) * 0.46;
  const faceZ = slabT / 2;                 // front plane of the slab
  const discY = slabH * 0.56;              // chart centered on upper-mid
  const baseTopY = 0.0;                    // slab sits on top of base plinth

  // Pedestal (대석) dims
  const baseW = slabW + Math.max(0.34, w * 0.5);
  const baseD = slabT + Math.max(0.5, w * 0.7);
  const plinthH = Math.max(0.26, slabH * 0.16);
  const capH = plinthH * 0.32;             // thin upper cap of the base

  // Intaglio ink tone (탁본처럼 음각 어둡게) — near-ink, not pure black
  const inkColor = useMemo(() => new THREE.Color(PALETTE.ink).lerp(new THREE.Color(0x000000), 0.25).getHex(), []);

  // Hover: faint warm rim on the chart only (절제 — ≤0.06)
  const faceEmiss = hovered ? 0.04 : 0.0;

  // Engraved border frame (가장자리 음각 테두리) — recessed channel rectangle
  const borderInset = slabW * 0.085;
  const fw = slabW - borderInset * 2;       // inner frame width
  const fh = slabH - borderInset * 2;       // inner frame height
  const grooveT = Math.max(0.012, slabW * 0.018);

  // Title cartouche (題額) at the very top — small engraved plate
  const titleW = slabW * 0.5;
  const titleH = slabH * 0.1;
  const titleY = slabH - borderInset - titleH * 0.7;

  // 28-수 (lunar lodge) tick marks around the chart rim — incised radial ticks
  const ticks = useMemo(() => {
    const arr: number[] = [];
    for (let i = 0; i < 28; i++) arr.push((i / 28) * Math.PI * 2);
    return arr;
  }, []);

  // Weathering chips at corners (모깎기·풍화) — small recessed dark facets
  const chips = useMemo(
    () =>
      ([
        [-1, 1], [1, 1], [-1, -1], [1, -1],
      ] as const).map(([sx, sy]) => ({
        x: sx * (slabW / 2 - 0.02),
        y: discY + sy * (slabH * 0.34),
      })),
    [slabW, slabH, discY]
  );

  return (
    <group>
      {/* ════ 받침 대석 (pedestal base) ════ */}
      {/* lower bevel block */}
      <mesh position={[0, plinthH * 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[baseW, plinthH * 0.84, baseD]} />
        <meshStandardMaterial {...graniteBase} />
      </mesh>
      {/* chamfered skirt (wider foot) */}
      <mesh position={[0, plinthH * 0.07, 0]} castShadow receiveShadow>
        <boxGeometry args={[baseW + 0.1, plinthH * 0.16, baseD + 0.1]} />
        <meshStandardMaterial {...graniteBase} />
      </mesh>
      {/* upper cap (polished tenon shoulder the slab seats into) */}
      <mesh position={[0, plinthH * 0.84 + capH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[slabW + 0.16, capH, slabT + 0.2]} />
        <meshStandardMaterial {...granite} />
      </mesh>
      {/* dark seating shadow line under the slab */}
      <mesh position={[0, plinthH * 0.84 + capH + 0.004, faceZ - 0.001]}>
        <boxGeometry args={[slabW * 0.96, 0.012, 0.004]} />
        <meshStandardMaterial color={inkColor} roughness={1} metalness={0} />
      </mesh>
      {/* incised inscription band on the base front (대석 명문) */}
      <mesh position={[0, plinthH * 0.4, baseD / 2 + 0.001]}>
        <planeGeometry args={[baseW * 0.7, plinthH * 0.34]} />
        <meshStandardMaterial color={inkColor} roughness={0.95} metalness={0} transparent opacity={0.5} />
      </mesh>
      {/* brass dedication stud on the base */}
      <mesh position={[0, plinthH * 0.4, baseD / 2 + 0.006]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[plinthH * 0.08, plinthH * 0.08, 0.01, 18]} />
        <meshStandardMaterial {...brassProps} />
      </mesh>

      {/* slab origin group sits on top of base cap */}
      <group position={[0, plinthH * 0.84 + capH, 0]}>
        {/* ════ 비신 (standing slab) ════ */}
        {/* main granite body */}
        <mesh position={[0, slabH / 2 + baseTopY, 0]} castShadow receiveShadow>
          <boxGeometry args={[slabW, slabH, slabT]} />
          <meshStandardMaterial {...granite} />
        </mesh>
        {/* chamfer frame on the front rim (모깎기) — four thin beveled bars */}
        {([
          { p: [0, slabH - 0.01, faceZ - 0.012], s: [slabW, 0.04, 0.05], rot: [-0.5, 0, 0] },
          { p: [0, 0.01, faceZ - 0.012], s: [slabW, 0.04, 0.05], rot: [0.5, 0, 0] },
          { p: [-slabW / 2 + 0.01, slabH / 2, faceZ - 0.012], s: [0.04, slabH, 0.05], rot: [0, 0.5, 0] },
          { p: [slabW / 2 - 0.01, slabH / 2, faceZ - 0.012], s: [0.04, slabH, 0.05], rot: [0, -0.5, 0] },
        ] as const).map((c, i) => (
          <mesh key={`chf-${i}`} position={c.p as unknown as [number, number, number]} rotation={c.rot as unknown as [number, number, number]} castShadow>
            <boxGeometry args={c.s as unknown as [number, number, number]} />
            <meshStandardMaterial {...granite} />
          </mesh>
        ))}

        {/* ════ 가장자리 음각 테두리 (engraved border frame) ════ */}
        {/* outer incised channel rectangle — four dark recessed grooves */}
        {([
          { p: [0, slabH - borderInset, faceZ + 0.001], s: [fw, grooveT, 0.004] },
          { p: [0, borderInset, faceZ + 0.001], s: [fw, grooveT, 0.004] },
          { p: [-fw / 2, slabH / 2, faceZ + 0.001], s: [grooveT, fh, 0.004] },
          { p: [fw / 2, slabH / 2, faceZ + 0.001], s: [grooveT, fh, 0.004] },
        ] as const).map((g, i) => (
          <mesh key={`brd-${i}`} position={g.p as unknown as [number, number, number]}>
            <boxGeometry args={g.s as unknown as [number, number, number]} />
            <meshStandardMaterial color={inkColor} roughness={1} metalness={0} />
          </mesh>
        ))}
        {/* inner thin double-line (이중 테두리) */}
        {([
          { p: [0, slabH - borderInset - grooveT * 2.2, faceZ + 0.001], s: [fw * 0.96, grooveT * 0.5, 0.003] },
          { p: [0, borderInset + grooveT * 2.2, faceZ + 0.001], s: [fw * 0.96, grooveT * 0.5, 0.003] },
        ] as const).map((g, i) => (
          <mesh key={`brd2-${i}`} position={g.p as unknown as [number, number, number]}>
            <boxGeometry args={g.s as unknown as [number, number, number]} />
            <meshStandardMaterial color={inkColor} roughness={1} metalness={0} transparent opacity={0.7} />
          </mesh>
        ))}

        {/* ════ 題額 — engraved title cartouche (top) ════ */}
        {/* recessed plate */}
        <mesh position={[0, titleY, faceZ + 0.0015]}>
          <planeGeometry args={[titleW, titleH]} />
          <meshStandardMaterial color={inkColor} roughness={0.95} metalness={0} transparent opacity={0.45} />
        </mesh>
        {/* cartouche incised outline */}
        {([
          { p: [0, titleY + titleH / 2, faceZ + 0.002], s: [titleW, grooveT * 0.5, 0.003] },
          { p: [0, titleY - titleH / 2, faceZ + 0.002], s: [titleW, grooveT * 0.5, 0.003] },
          { p: [-titleW / 2, titleY, faceZ + 0.002], s: [grooveT * 0.5, titleH, 0.003] },
          { p: [titleW / 2, titleY, faceZ + 0.002], s: [grooveT * 0.5, titleH, 0.003] },
        ] as const).map((g, i) => (
          <mesh key={`ttl-${i}`} position={g.p as unknown as [number, number, number]}>
            <boxGeometry args={g.s as unknown as [number, number, number]} />
            <meshStandardMaterial color={inkColor} roughness={1} metalness={0} />
          </mesh>
        ))}

        {/* ════ 앞면 음각 천문도 (engraved star chart) ════ */}
        {/* polished recessed disc seat (slightly darker marble, intaglio) */}
        <mesh position={[0, discY, faceZ + 0.0012]}>
          <circleGeometry args={[discR * 1.08, 64]} />
          <meshStandardMaterial {...faceStone} color={0x4f483d} roughness={0.55} metalness={0.05} />
        </mesh>
        {/* the star map itself — dark engraving, rubbing (탁본) tone */}
        <mesh position={[0, discY, faceZ + 0.0024]}>
          <circleGeometry args={[discR, 64]} />
          <meshStandardMaterial
            map={starTex}
            color={0x3a342b}
            roughness={0.72}
            metalness={0.04}
            emissive={PALETTE.brassDeep}
            emissiveIntensity={faceEmiss}
            envMapIntensity={0.35}
          />
        </mesh>
        {/* incised outer ring (각인 외곽 원) — brass-dark for read */}
        <mesh position={[0, discY, faceZ + 0.0028]} rotation={[0, 0, 0]}>
          <ringGeometry args={[discR * 1.0, discR * 1.05, 96]} />
          <meshStandardMaterial color={inkColor} roughness={1} metalness={0} side={THREE.DoubleSide} />
        </mesh>
        {/* thin gilt accent ring (희미한 금니) */}
        <mesh position={[0, discY, faceZ + 0.0029]}>
          <ringGeometry args={[discR * 1.05, discR * 1.065, 96]} />
          <meshStandardMaterial {...darkBrassProps} side={THREE.DoubleSide} />
        </mesh>
        {/* 28-수 incised tick marks around the rim */}
        {ticks.map((a, i) => {
          const r0 = discR * 1.07;
          const r1 = discR * (i % 7 === 0 ? 1.14 : 1.105);
          const tx = Math.cos(a) * (r0 + r1) / 2;
          const ty = Math.sin(a) * (r0 + r1) / 2;
          const len = r1 - r0;
          return (
            <mesh key={`tk-${i}`} position={[tx, discY + ty, faceZ + 0.0026]} rotation={[0, 0, a]}>
              <boxGeometry args={[len, grooveT * 0.45, 0.003]} />
              <meshStandardMaterial color={inkColor} roughness={1} metalness={0} />
            </mesh>
          );
        })}

        {/* ════ 하단 명문 (lower inscription columns — 세로 음각 바) ════ */}
        {([-0.32, -0.11, 0.11, 0.32] as const).map((fx, i) => (
          <mesh key={`col-${i}`} position={[fx * fw, slabH * 0.2, faceZ + 0.0014]}>
            <planeGeometry args={[fw * 0.075, slabH * 0.16]} />
            <meshStandardMaterial color={inkColor} roughness={0.95} metalness={0} transparent opacity={0.4} />
          </mesh>
        ))}

        {/* ════ 풍화·이끼·세월 (weathering) ════ */}
        {/* corner chips — small recessed dark facets */}
        {chips.map((cp, i) => (
          <mesh key={`chip-${i}`} position={[cp.x, cp.y, faceZ - 0.004]} rotation={[0, 0, (i + 1) * 0.7]}>
            <boxGeometry args={[slabW * 0.07, slabW * 0.05, 0.012]} />
            <meshStandardMaterial color={0x564f44} roughness={0.95} metalness={0} />
          </mesh>
        ))}
        {/* faint moss/patina wash near the base of the slab */}
        <mesh position={[0, slabH * 0.07, faceZ + 0.0009]}>
          <planeGeometry args={[slabW * 0.92, slabH * 0.12]} />
          <meshStandardMaterial color={0x3c4434} roughness={1} metalness={0} transparent opacity={0.22} />
        </mesh>
        {/* dark age-wash streak down one side */}
        <mesh position={[slabW * 0.34, slabH * 0.55, faceZ + 0.0008]}>
          <planeGeometry args={[slabW * 0.1, slabH * 0.6]} />
          <meshStandardMaterial color={0x2a241b} roughness={1} metalness={0} transparent opacity={0.16} />
        </mesh>
      </group>
    </group>
  );
}

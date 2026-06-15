'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — 선장본 (thread-bound Korean book) — EXEMPLAR ASSET
//  품질 기준선. 박스 금지: 한지 페이지 블록 + 천 표지 + 오침안정법 5침
//  실 스티치 + 제첨(세로쓰기 제목) + 귀싸개(귀중본). 모든 에셋이 이 완성도.
// ════════════════════════════════════════════════════════════════
import { useMemo } from 'react';
import * as THREE from 'three';
import type { Book } from '@/data/books';
import { fabricProps, brassProps } from '@/lib/materials';
import { pageEdgeTexture, titleSlipTexture } from '@/lib/textures';

interface Props {
  book: Book;
  hovered?: boolean;
}

export default function SeonjangBook({ book, hovered = false }: Props) {
  const [w, h, thick] = book.bookSize;
  const coverThk = Math.max(0.006, thick * 0.09);
  const over = 0.014; // cover overhang
  const cover = fabricProps(book.coverColor, 1);
  const pageTex = useMemo(() => pageEdgeTexture(book.pageColor), [book.pageColor]);
  const slipTex = useMemo(() => titleSlipTexture(book.title), [book.title]);
  const precious = book.unescoRegistered || !!book.nationalTreasureNo;

  // five-hole stitch positions along the spine (z), near the -x binding edge
  const stitches = useMemo(() => [-0.36, -0.18, 0, 0.18, 0.36].map((t) => t * h), [h]);
  const bindX = -w / 2 + Math.max(0.03, w * 0.06); // stitch line offset from spine

  const emiss = hovered ? 0.05 : 0.0;

  return (
    <group>
      {/* ── Page block (stacked hanji leaves) ── */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w * 0.97, thick * 0.86, h * 0.97]} />
        <meshStandardMaterial
          map={pageTex}
          color={book.pageColor}
          roughness={0.95}
          metalness={0}
          envMapIntensity={0.25}
        />
      </mesh>

      {/* ── Front cover (top) ── */}
      <mesh position={[0, thick / 2 - coverThk / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + over, coverThk, h + over]} />
        <meshStandardMaterial {...cover} emissive={book.coverColor} emissiveIntensity={emiss} />
      </mesh>

      {/* ── Back cover (bottom) ── */}
      <mesh position={[0, -thick / 2 + coverThk / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w + over, coverThk, h + over]} />
        <meshStandardMaterial {...cover} />
      </mesh>

      {/* ── Spine wrap (folded cloth over the binding edge) ── */}
      <mesh position={[-w / 2 - coverThk / 2, 0, 0]} castShadow>
        <boxGeometry args={[coverThk * 1.4, thick + over, h + over]} />
        <meshStandardMaterial {...cover} />
      </mesh>

      {/* ── 오침안정법: 5 thread stitches (front + back) + entry knots ── */}
      {stitches.map((sz, i) => (
        <group key={i}>
          {/* thread crossing the front cover near the spine */}
          <mesh position={[bindX, thick / 2 + 0.001, sz]}>
            <boxGeometry args={[Math.max(0.05, w * 0.1), 0.004, 0.012]} />
            <meshStandardMaterial color={0x241812} roughness={0.7} metalness={0.05} />
          </mesh>
          {/* matching on the back */}
          <mesh position={[bindX, -thick / 2 - 0.001, sz]}>
            <boxGeometry args={[Math.max(0.05, w * 0.1), 0.004, 0.012]} />
            <meshStandardMaterial color={0x241812} roughness={0.7} metalness={0.05} />
          </mesh>
          {/* tiny knot bump */}
          <mesh position={[bindX, thick / 2 + 0.006, sz]}>
            <sphereGeometry args={[0.011, 8, 6]} />
            <meshStandardMaterial color={0x1a110a} roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* ── 제첨 (title slip) — upper area of the front cover ── */}
      <mesh
        position={[-w * 0.06, thick / 2 + 0.003, -h * 0.16]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[w * 0.26, h * 0.56]} />
        <meshStandardMaterial
          map={slipTex}
          roughness={0.85}
          metalness={0}
          envMapIntensity={0.3}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>

      {/* ── 귀싸개 (brass corner protectors) — precious volumes only ── */}
      {precious &&
        ([[1, 1], [-1, 1], [1, -1], [-1, -1]] as const).map(([sx, sz], i) => (
          <group key={i} position={[sx * (w / 2 - 0.005), thick / 2 + 0.002, sz * (h / 2 - 0.005)]}>
            <mesh position={[-sx * 0.035, 0, 0]}>
              <boxGeometry args={[0.07, 0.006, 0.018]} />
              <meshStandardMaterial {...brassProps} />
            </mesh>
            <mesh position={[0, 0, -sz * 0.035]}>
              <boxGeometry args={[0.018, 0.006, 0.07]} />
              <meshStandardMaterial {...brassProps} />
            </mesh>
          </group>
        ))}
    </group>
  );
}

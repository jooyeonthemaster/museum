'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — ArtifactPedestal (EXEMPLAR)
//  받침대(석/목/황동) + 진열장(Vitrine) + 유물 디스패처(form별) + 명패(음각)
//  + 인터랙션(hover 강조 / click → 시네마틱 인스펙트: 유물 부양·회전, 유리 페이드).
// ════════════════════════════════════════════════════════════════
import { useRef, useState, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { Book } from '@/data/books';
import type { ROOM_THEMES } from '@/lib/constants';
import { useAuctionStore } from '@/stores/auctionStore';
import { stoneProps, woodProps, brassProps, darkBrassProps } from '@/lib/materials';
import { nameplateTexture } from '@/lib/textures';
import { useQuality } from '@/lib/quality';
import Vitrine from '../arch/Vitrine';
import SeonjangBook from './SeonjangBook';
import Scroll from './Scroll';
import StoneStele from './StoneStele';
import VolumeSet from './VolumeSet';

type ThemeValue = (typeof ROOM_THEMES)[keyof typeof ROOM_THEMES];

const PAD_TOP = 1.085;
const CAP_TOP = 1.06;

function SpotFromAbove({
  target, intensity, color,
}: { target: [number, number, number]; intensity: number; color: number }) {
  const lightRef = useRef<THREE.SpotLight>(null);
  const tgtRef = useRef<THREE.Object3D>(null);
  // The target object3D is static, so bind it ONCE on mount instead of every
  // frame (this ran per-pedestal × ~12 = a useFrame storm). Identical result.
  useEffect(() => {
    if (lightRef.current && tgtRef.current) lightRef.current.target = tgtRef.current;
  }, []);
  return (
    <>
      <spotLight
        ref={lightRef}
        position={[0, 4.6, 0.01]}
        intensity={intensity}
        angle={Math.PI / 7}
        penumbra={0.8}
        distance={9}
        color={color}
      />
      <object3D ref={tgtRef} position={target} />
    </>
  );
}

function ArtifactModel({ book, hovered }: { book: Book; hovered: boolean }) {
  switch (book.form) {
    case 'scroll': return <Scroll book={book} hovered={hovered} />;
    case 'stele': return <StoneStele book={book} hovered={hovered} />;
    case 'set': return <VolumeSet book={book} hovered={hovered} />;
    default: return <SeonjangBook book={book} hovered={hovered} />;
  }
}

// per-form rest height (artifact origin offset above the pad) + vitrine size
function formGeom(book: Book): { restY: number; caseSize: [number, number, number] } {
  const [w, h, thick] = book.bookSize;
  switch (book.form) {
    case 'scroll': return { restY: 0, caseSize: [1.0, 0.5, 0.72] };
    case 'stele': return { restY: 0, caseSize: [Math.max(0.7, w + 0.4), Math.max(0.95, h + 0.45), 0.5] };
    case 'set': return { restY: 0, caseSize: [0.86, 0.86, 0.72] };
    default: return { restY: thick / 2, caseSize: [w + 0.5, Math.max(0.5, thick + 0.42), h + 0.5] };
  }
}

interface Props {
  book: Book;
  position: [number, number, number];
  roomTheme: ThemeValue;
  index: number;
  facing: [number, number]; // unit horizontal dir the front (viewer side) faces
}

export default function ArtifactPedestal({ book, position, roomTheme, index, facing }: Props) {
  const q = useQuality();
  const [hovered, setHovered] = useState(false);
  const selectBook = useAuctionStore((s) => s.selectBook);
  const setHoveredBook = useAuctionStore((s) => s.setHoveredBook);
  const selectedId = useAuctionStore((s) => s.selectedBook?.id);
  const inspecting = useAuctionStore((s) => s.inspecting);
  const focused = inspecting && selectedId === book.id;

  const { restY, caseSize } = useMemo(() => formGeom(book), [book]);
  const baseY = PAD_TOP + restY;

  const artifactRef = useRef<THREE.Group>(null);
  const plate = useMemo(
    () => nameplateTexture(book.title, book.titleEn, book.nationalTreasureNo),
    [book.title, book.titleEn, book.nationalTreasureNo]
  );

  useFrame((state, dt) => {
    const g = artifactRef.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const lift = focused ? 0.2 : hovered ? 0.035 : 0;
    const idle = Math.sin(t * 0.7 + index * 1.3) * 0.006;
    const targetY = baseY + lift + idle;
    g.position.y += (targetY - g.position.y) * Math.min(1, dt * 6);
    if (focused) {
      g.rotation.y += dt * 0.5;
    } else {
      const rest = (index % 2 === 0 ? 1 : -1) * 0.12;
      g.rotation.y += (rest - g.rotation.y) * Math.min(1, dt * 4);
    }
  });

  const onOver = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setHovered(true);
    setHoveredBook(book.id);
    if (typeof document !== 'undefined') document.body.style.cursor = 'pointer';
  };
  const onOut = () => {
    setHovered(false);
    setHoveredBook(null);
    if (typeof document !== 'undefined') document.body.style.cursor = 'default';
  };
  const onClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    const aw: [number, number, number] = [position[0], baseY + 0.2, position[2]];
    const cam: [number, number, number] = [
      position[0] + facing[0] * 1.75,
      aw[1] + 0.06,
      position[2] + facing[1] * 1.75,
    ];
    selectBook(book, { cam, look: aw });
  };

  const stone = useMemo(() => stoneProps(0x4a4038, 2), []);
  const wood = useMemo(() => woodProps(0x5a3f28, 0x2e2016, 1, 4), []);
  const plateAngle = Math.atan2(facing[0], facing[1]);

  // When the focus spotlight is dropped (low tier), the artifact loses its key
  // light, so lean on global light + a small emissive lift for legibility.
  // high/mid (pedestalSpot=true) → boost is 0, nameplate identical to before.
  const plateBoost = !q.pedestalSpot && (hovered || focused) ? 0.12 : 0;

  return (
    <group position={position}>
      {/* ── Plinth: base / column / cap ── */}
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.5, 0.58, 0.16, 48]} />
        <meshStandardMaterial {...stone} />
      </mesh>
      <mesh position={[0, 0.57, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.23, 0.3, 0.82, 32]} />
        <meshStandardMaterial {...stone} />
      </mesh>
      <mesh position={[0, 1.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.46, 0.36, 0.1, 48]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      {/* brass ring trim */}
      <mesh position={[0, CAP_TOP - 0.005, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.45, 0.012, 10, 56]} />
        <meshStandardMaterial {...brassProps} />
      </mesh>
      {/* velvet pad */}
      <mesh position={[0, PAD_TOP - 0.012, 0]}>
        <cylinderGeometry args={[0.4, 0.4, 0.024, 48]} />
        <meshStandardMaterial color={roomTheme.fabric} roughness={0.98} metalness={0} />
      </mesh>

      {/* ── Artifact (dispatched by form) — interactive ── */}
      <group
        ref={artifactRef}
        position={[0, baseY, 0]}
        onPointerOver={onOver}
        onPointerOut={onOut}
        onClick={onClick}
      >
        <ArtifactModel book={book} hovered={hovered} />
      </group>

      {/* ── Vitrine over the artifact ── */}
      <Vitrine size={caseSize} y={CAP_TOP} hovered={hovered || focused} />

      {/* ── Nameplate (engraved brass) on the front of the plinth ── */}
      <group position={[facing[0] * 0.49, 0.64, facing[1] * 0.49]} rotation={[-0.32, plateAngle, 0]}>
        <mesh>
          <planeGeometry args={[0.62, 0.31]} />
          <meshStandardMaterial
            map={plate}
            emissiveMap={plate}
            emissive={0xffffff}
            emissiveIntensity={(hovered ? 0.35 : 0.16) + plateBoost}
            roughness={0.5}
            metalness={0.4}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, 0, -0.01]}>
          <boxGeometry args={[0.66, 0.35, 0.02]} />
          <meshStandardMaterial {...darkBrassProps} />
        </mesh>
      </group>

      {/* ── Lighting: focused museum spot + warm rim ── */}
      {/* high/mid keep the focus spot (per-frame target update lives inside, so it
          only runs while the spot is mounted); low drops it to save 12 spotlights. */}
      {q.pedestalSpot && (
        <SpotFromAbove
          target={[0, baseY, 0]}
          intensity={focused ? 9 : hovered ? 6.5 : 4.2}
          color={roomTheme.light}
        />
      )}
      {/* warm rim point light: high only (mid/low omit — pedestalPointLight=false) */}
      {q.pedestalPointLight && (
        <pointLight position={[0, baseY + 0.4, 0]} intensity={hovered ? 2.2 : 1.1} distance={3.2} color={roomTheme.accent} />
      )}
    </group>
  );
}

'use client';

import { useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { Book } from '@/data/books';
import { useAuctionStore } from '@/stores/auctionStore';
import type { ROOM_THEMES } from '@/lib/constants';

type ThemeValue = (typeof ROOM_THEMES)[keyof typeof ROOM_THEMES];

// SpotLight with proper target positioning
function SpotLightWithTarget({
  position,
  targetPosition,
  intensity,
  angle,
  penumbra,
  distance,
  color,
}: {
  position: [number, number, number];
  targetPosition: [number, number, number];
  intensity: number;
  angle: number;
  penumbra: number;
  distance: number;
  color: number;
}) {
  const lightRef = useRef<THREE.SpotLight>(null);
  const targetRef = useRef<THREE.Object3D>(null);

  useFrame(() => {
    if (lightRef.current && targetRef.current) {
      lightRef.current.target = targetRef.current;
    }
  });

  return (
    <>
      <spotLight
        ref={lightRef}
        position={position}
        intensity={intensity}
        angle={angle}
        penumbra={penumbra}
        distance={distance}
        color={color}
      />
      <object3D ref={targetRef} position={targetPosition} />
    </>
  );
}

// Detailed book model — NOT a box
function BookModel({
  book,
  hovered,
  index,
}: {
  book: Book;
  hovered: boolean;
  index: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const [bw, bh, bd] = book.bookSize;

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    // Gentle floating
    groupRef.current.position.y = Math.sin(t * 0.6 + index * 1.5) * 0.006;
    // Subtle rotation on hover
    if (hovered) {
      groupRef.current.rotation.y +=
        (Math.PI * 0.08 - groupRef.current.rotation.y) * 0.05;
    } else {
      const baseRot = Math.PI * 0.1 * (index % 2 === 0 ? 1 : -1);
      groupRef.current.rotation.y += (baseRot - groupRef.current.rotation.y) * 0.05;
    }
  });

  const emissiveIntensity = hovered ? 0.35 : 0.08;

  return (
    <group ref={groupRef}>
      {/* Main cover (front) */}
      <mesh castShadow>
        <boxGeometry args={[bw, bd, bh]} />
        <meshStandardMaterial
          color={book.coverColor}
          roughness={0.4}
          metalness={0.08}
          emissive={book.coverColor}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>

      {/* Spine (left edge, slightly different color) */}
      <mesh position={[-bw / 2 - 0.003, 0, 0]} castShadow>
        <boxGeometry args={[0.008, bd + 0.004, bh + 0.004]} />
        <meshStandardMaterial
          color={book.spineColor}
          roughness={0.35}
          metalness={0.1}
        />
      </mesh>

      {/* Pages (visible on right edge) */}
      <mesh position={[bw / 2 - 0.005, 0, 0]}>
        <boxGeometry args={[0.015, bd - 0.01, bh - 0.02]} />
        <meshStandardMaterial
          color={book.pageColor}
          roughness={0.95}
          metalness={0}
        />
      </mesh>

      {/* Pages bottom */}
      <mesh position={[0, 0, bh / 2 - 0.005]}>
        <boxGeometry args={[bw - 0.02, bd - 0.01, 0.01]} />
        <meshStandardMaterial
          color={book.pageColor}
          roughness={0.95}
          metalness={0}
        />
      </mesh>

      {/* Gold spine lines */}
      {[0.25, 0.5, 0.75].map((t, i) => (
        <mesh
          key={i}
          position={[-bw / 2 - 0.005, 0, -bh / 2 + bh * t]}
        >
          <boxGeometry args={[0.012, bd + 0.006, 0.008]} />
          <meshStandardMaterial
            color={0xc9a96e}
            roughness={0.25}
            metalness={0.9}
            emissive={0xc9a96e}
            emissiveIntensity={0.1}
          />
        </mesh>
      ))}

      {/* Gold border on front cover */}
      <mesh position={[0, bd / 2 + 0.002, 0]}>
        <boxGeometry args={[bw * 0.7, 0.004, bh * 0.85]} />
        <meshStandardMaterial
          color={0xc9a96e}
          roughness={0.3}
          metalness={0.85}
          emissive={0xc9a96e}
          emissiveIntensity={0.06}
        />
      </mesh>

      {/* Inner gold frame on cover */}
      <mesh position={[0, bd / 2 + 0.003, 0]}>
        <boxGeometry args={[bw * 0.5, 0.003, bh * 0.65]} />
        <meshStandardMaterial
          color={0xb89950}
          roughness={0.35}
          metalness={0.8}
        />
      </mesh>

      {/* Title emboss placeholder (subtle raised area) */}
      <mesh position={[0, bd / 2 + 0.004, -bh * 0.1]}>
        <boxGeometry args={[bw * 0.35, 0.003, bh * 0.25]} />
        <meshStandardMaterial
          color={0xc9a96e}
          roughness={0.4}
          metalness={0.7}
          emissive={0xc9a96e}
          emissiveIntensity={0.04}
        />
      </mesh>
    </group>
  );
}

// Glass dome
function GlassDome({ radius, height }: { radius: number; height: number }) {
  return (
    <group>
      {/* Cylinder body */}
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[radius, radius, height, 48, 1, true]} />
        <meshStandardMaterial
          color={0xffffff}
          transparent
          opacity={0.08}
          roughness={0.05}
          metalness={0.1}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {/* Dome top */}
      <mesh position={[0, height, 0]}>
        <sphereGeometry args={[radius, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color={0xffffff}
          transparent
          opacity={0.08}
          roughness={0.05}
          metalness={0.1}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {/* Gold base ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius + 0.01, 0.01, 8, 48]} />
        <meshStandardMaterial
          color={0xc9a96e}
          roughness={0.25}
          metalness={0.9}
        />
      </mesh>
    </group>
  );
}

interface BookPedestalProps {
  book: Book;
  position: [number, number, number];
  roomTheme: ThemeValue;
  index: number;
}

export default function BookPedestal({
  book,
  position,
  roomTheme,
  index,
}: BookPedestalProps) {
  const [hovered, setHovered] = useState(false);
  const selectBook = useAuctionStore((s) => s.selectBook);
  const setHoveredBook = useAuctionStore((s) => s.setHoveredBook);
  const pedestalColor = 0x352a20;

  const velvetColor = useMemo(() => {
    const themeAccent = roomTheme.accent;
    const c = new THREE.Color(themeAccent);
    c.multiplyScalar(0.15);
    return c.getHex();
  }, [roomTheme]);

  const handlePointerOver = () => {
    setHovered(true);
    setHoveredBook(book.id);
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = () => {
    setHovered(false);
    setHoveredBook(null);
    document.body.style.cursor = 'default';
  };

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    selectBook(book);
  };

  return (
    <group position={position}>
      {/* Pedestal base */}
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.48, 0.54, 0.12, 48]} />
        <meshStandardMaterial color={pedestalColor} roughness={0.35} metalness={0.3} />
      </mesh>

      {/* Pedestal column */}
      <mesh position={[0, 0.6, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.28, 0.96, 24]} />
        <meshStandardMaterial color={pedestalColor} roughness={0.4} metalness={0.25} />
      </mesh>

      {/* Pedestal top plate */}
      <mesh position={[0, 1.12, 0]}>
        <cylinderGeometry args={[0.45, 0.38, 0.07, 48]} />
        <meshStandardMaterial color={pedestalColor} roughness={0.35} metalness={0.3} />
      </mesh>

      {/* Gold ring on pedestal */}
      <mesh position={[0, 1.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.44, 0.008, 8, 48]} />
        <meshStandardMaterial
          color={0xc9a96e}
          roughness={0.25}
          metalness={0.9}
        />
      </mesh>

      {/* Velvet pad */}
      <mesh position={[0, 1.17, 0]}>
        <cylinderGeometry args={[0.38, 0.38, 0.018, 48]} />
        <meshStandardMaterial color={velvetColor} roughness={0.98} metalness={0} />
      </mesh>

      {/* Book */}
      <group
        position={[0, 1.19 + book.bookSize[2] / 2, 0]}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <BookModel book={book} hovered={hovered} index={index} />
      </group>

      {/* Glass dome — raycast disabled so taps reach the book */}
      <group position={[0, 1.16, 0]} raycast={() => null}>
        <GlassDome radius={0.42} height={0.75} />
      </group>

      {/* Spotlight from above */}
      <SpotLightWithTarget
        position={[0, 5, 0]}
        targetPosition={[0, 1.2, 0]}
        intensity={hovered ? 6 : 4}
        angle={Math.PI / 6}
        penumbra={0.7}
        distance={10}
        color={roomTheme.light}
      />

      {/* Warm glow near book */}
      <pointLight
        position={[0, 1.6, 0]}
        intensity={hovered ? 2 : 1}
        distance={3.5}
        color={roomTheme.accent}
      />

      {/* Name plate */}
      {/* TODO: Add HTML label with drei's Html component */}
    </group>
  );
}

'use client';

import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';

// Traditional Korean wooden plaque (현판) — 3D modeled
// Placed on the north wall of the lobby, facing the player spawn

// Gold material props
const GOLD = {
  color: 0xc9a96e,
  roughness: 0.3,
  metalness: 0.85,
  emissive: 0xc9a96e,
  emissiveIntensity: 0.06,
};

const DARK_WOOD = {
  color: 0x2a1f14,
  roughness: 0.45,
  metalness: 0.08,
};

const LIGHT_WOOD = {
  color: 0x3d2e1e,
  roughness: 0.5,
  metalness: 0.05,
};

// Ornamental bracket (斗拱 style mount)
function PlaqueMount({ position, mirror }: { position: [number, number, number]; mirror?: boolean }) {
  const sx = mirror ? -1 : 1;
  return (
    <group position={position} scale={[sx, 1, 1]}>
      {/* Vertical bracket */}
      <mesh>
        <boxGeometry args={[0.06, 0.35, 0.08]} />
        <meshStandardMaterial {...DARK_WOOD} />
      </mesh>
      {/* Curved arm */}
      <mesh position={[0.08, 0.15, 0]}>
        <boxGeometry args={[0.12, 0.05, 0.07]} />
        <meshStandardMaterial {...DARK_WOOD} />
      </mesh>
      {/* Gold cap */}
      <mesh position={[0, 0.19, 0]}>
        <boxGeometry args={[0.08, 0.03, 0.09]} />
        <meshStandardMaterial {...GOLD} emissiveIntensity={0.03} />
      </mesh>
    </group>
  );
}

export default function LobbyPlaque() {
  const groupRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.PointLight>(null);

  // Subtle glow animation
  useFrame((state) => {
    if (glowRef.current) {
      const t = state.clock.elapsedTime;
      glowRef.current.intensity = 1.5 + Math.sin(t * 0.8) * 0.3;
    }
  });

  // Plaque dimensions
  const W = 3.0;   // width
  const H = 0.85;  // height
  const D = 0.1;   // depth

  // Position: On the south wall of lobby at z = 7.9 (just off the wall at z=8),
  // facing the player who starts at z=5 looking north.
  // Actually, player looks -z (north). Place on north wall segment.
  // But north wall has opening. Place it ABOVE the north corridor entrance.
  // Since CORRIDOR_HEIGHT = ROOM_HEIGHT = 6, there's no space above.
  // Best spot: suspended from ceiling, center of lobby, facing south (+z).
  const PX = 0;
  const PY = 4.0;  // high enough to be prominent
  const PZ = 0;

  return (
    <group ref={groupRef} position={[PX, PY, PZ]}>
      {/* ─── Main board ─── */}
      <mesh castShadow>
        <boxGeometry args={[W, H, D]} />
        <meshStandardMaterial {...LIGHT_WOOD} />
      </mesh>

      {/* ─── Raised inner panel ─── */}
      <mesh position={[0, 0, D / 2 + 0.005]}>
        <boxGeometry args={[W - 0.15, H - 0.1, 0.015]} />
        <meshStandardMaterial color={0x1e150e} roughness={0.55} metalness={0.05} />
      </mesh>

      {/* ─── Outer frame ─── */}
      {/* Top */}
      <mesh position={[0, H / 2 + 0.025, D / 2 - 0.01]}>
        <boxGeometry args={[W + 0.08, 0.06, D + 0.02]} />
        <meshStandardMaterial {...DARK_WOOD} />
      </mesh>
      {/* Bottom */}
      <mesh position={[0, -H / 2 - 0.025, D / 2 - 0.01]}>
        <boxGeometry args={[W + 0.08, 0.06, D + 0.02]} />
        <meshStandardMaterial {...DARK_WOOD} />
      </mesh>
      {/* Left */}
      <mesh position={[-W / 2 - 0.025, 0, D / 2 - 0.01]}>
        <boxGeometry args={[0.06, H + 0.16, D + 0.02]} />
        <meshStandardMaterial {...DARK_WOOD} />
      </mesh>
      {/* Right */}
      <mesh position={[W / 2 + 0.025, 0, D / 2 - 0.01]}>
        <boxGeometry args={[0.06, H + 0.16, D + 0.02]} />
        <meshStandardMaterial {...DARK_WOOD} />
      </mesh>

      {/* ─── Gold edge inlay ─── */}
      {/* Top */}
      <mesh position={[0, H / 2 - 0.03, D / 2 + 0.014]}>
        <boxGeometry args={[W - 0.12, 0.012, 0.003]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      {/* Bottom */}
      <mesh position={[0, -H / 2 + 0.03, D / 2 + 0.014]}>
        <boxGeometry args={[W - 0.12, 0.012, 0.003]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      {/* Left */}
      <mesh position={[-W / 2 + 0.04, 0, D / 2 + 0.014]}>
        <boxGeometry args={[0.012, H - 0.08, 0.003]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      {/* Right */}
      <mesh position={[W / 2 - 0.04, 0, D / 2 + 0.014]}>
        <boxGeometry args={[0.012, H - 0.08, 0.003]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>

      {/* ─── Corner ornaments (gold dots) ─── */}
      {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([sx, sy], i) => (
        <mesh
          key={i}
          position={[
            sx * (W / 2 - 0.07),
            sy * (H / 2 - 0.06),
            D / 2 + 0.016,
          ]}
        >
          <sphereGeometry args={[0.018, 12, 12]} />
          <meshStandardMaterial {...GOLD} emissiveIntensity={0.1} />
        </mesh>
      ))}

      {/* ─── Main title text: 古書閣 ─── */}
      <Text
        position={[0, 0.12, D / 2 + 0.02]}
        fontSize={0.38}
        letterSpacing={0.35}
        color="#dfc07a"
        anchorX="center"
        anchorY="middle"
        font="/fonts/NotoSerifKR-Bold.ttf"
      >
        古 書 閣
      </Text>

      {/* ─── Subtitle: 고영우의 고서적 갤러리아 ─── */}
      <Text
        position={[0, -0.2, D / 2 + 0.02]}
        fontSize={0.1}
        letterSpacing={0.12}
        color="#b89a5a"
        anchorX="center"
        anchorY="middle"
        font="/fonts/NotoSerifKR-Medium.ttf"
      >
        고영우의 고서적 갤러리아
      </Text>

      {/* ─── Mounting hardware ─── */}
      {/* Left chain */}
      <mesh position={[-W / 3, H / 2 + 0.5, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 1.0, 6]} />
        <meshStandardMaterial color={0x8a7550} roughness={0.35} metalness={0.7} />
      </mesh>
      {/* Right chain */}
      <mesh position={[W / 3, H / 2 + 0.5, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 1.0, 6]} />
        <meshStandardMaterial color={0x8a7550} roughness={0.35} metalness={0.7} />
      </mesh>

      {/* Mounting brackets */}
      <PlaqueMount position={[-W / 2 - 0.06, 0, 0]} />
      <PlaqueMount position={[W / 2 + 0.06, 0, 0]} mirror />

      {/* ─── Accent spotlight ─── */}
      <pointLight
        ref={glowRef}
        position={[0, -0.3, 0.8]}
        intensity={1.5}
        distance={4}
        color={0xffe4b5}
      />
      <pointLight
        position={[0, 0.5, 0.5]}
        intensity={0.8}
        distance={3}
        color={0xc9a96e}
      />
    </group>
  );
}

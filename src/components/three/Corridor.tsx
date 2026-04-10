'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { CORRIDOR_WIDTH, CORRIDOR_HEIGHT } from '@/lib/constants';

interface CorridorProps {
  from: [number, number, number];
  to: [number, number, number];
}

export default function Corridor({ from, to }: CorridorProps) {
  const CW = CORRIDOR_WIDTH;
  const CH = CORRIDOR_HEIGHT;

  const { midPoint, length, angle, isXAxis } = useMemo(() => {
    const dx = to[0] - from[0];
    const dz = to[2] - from[2];
    const len = Math.sqrt(dx * dx + dz * dz);
    return {
      midPoint: [(from[0] + to[0]) / 2, 0, (from[2] + to[2]) / 2] as [number, number, number],
      length: len,
      angle: Math.atan2(dx, dz),
      isXAxis: Math.abs(dx) > Math.abs(dz),
    };
  }, [from, to]);

  const wallColor = 0x3e3628;
  const floorColor = 0x2a2520;
  const floorDarker = 0x201c18;

  return (
    <group>
      {/* Floor — checker pattern */}
      <group position={midPoint} rotation={[-Math.PI / 2, 0, -angle]}>
        {Array.from({ length: Math.ceil(length / 1.5) }).map((_, i) => (
          <mesh
            key={i}
            position={[
              (i % 2 === 0 ? -CW / 4 : CW / 4),
              -length / 2 + i * 1.5 + 0.75,
              0,
            ]}
            receiveShadow
          >
            <planeGeometry args={[CW / 2 - 0.01, 1.5 - 0.01]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? floorColor : floorDarker}
              roughness={0.2}
              metalness={0.25}
            />
          </mesh>
        ))}
      </group>

      {/* Ceiling */}
      <mesh
        position={[midPoint[0], CH, midPoint[2]]}
        rotation={[Math.PI / 2, -angle, 0]}
      >
        <planeGeometry args={[CW, length]} />
        <meshStandardMaterial color={wallColor} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>

      {/* Side walls */}
      {[-1, 1].map((side) => {
        const px = Math.cos(angle) * (CW / 2) * side;
        const pz = -Math.sin(angle) * (CW / 2) * side;
        return (
          <mesh
            key={side}
            position={[midPoint[0] + px, CH / 2, midPoint[2] + pz]}
            rotation={[0, angle + (side === 1 ? Math.PI / 2 : -Math.PI / 2), 0]}
            receiveShadow
          >
            <planeGeometry args={[length, CH]} />
            <meshStandardMaterial color={wallColor} roughness={0.85} metalness={0.05} side={THREE.DoubleSide} />
          </mesh>
        );
      })}

      {/* Corridor lights */}
      {Array.from({ length: Math.max(1, Math.floor(length / 5)) }).map((_, i) => {
        const t = (i + 0.5) / Math.max(1, Math.floor(length / 5));
        const lx = from[0] + (to[0] - from[0]) * t;
        const lz = from[2] + (to[2] - from[2]) * t;
        return (
          <group key={i}>
            <pointLight
              position={[lx, CH - 0.3, lz]}
              intensity={1.2}
              distance={10}
              color={0xffe4b5}
            />
            {/* Light fixture */}
            <mesh position={[lx, CH - 0.05, lz]}>
              <cylinderGeometry args={[0.08, 0.12, 0.06, 8]} />
              <meshStandardMaterial
                color={0xc9a96e}
                roughness={0.3}
                metalness={0.8}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

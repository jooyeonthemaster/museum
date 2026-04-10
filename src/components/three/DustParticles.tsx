'use client';

import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ROOM_HEIGHT } from '@/lib/constants';

const PARTICLE_COUNT = 800;

export default function DustParticles() {
  const meshRef = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(PARTICLE_COUNT * 3);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 60;
      arr[i * 3 + 1] = Math.random() * ROOM_HEIGHT;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    return arr;
  }, []);

  const sizes = useMemo(() => {
    const arr = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      arr[i] = 0.008 + Math.random() * 0.015;
    }
    return arr;
  }, []);

  useFrame((state) => {
    if (!meshRef.current) return;
    const pos = meshRef.current.geometry.attributes.position.array as Float32Array;
    const t = state.clock.elapsedTime;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const idx = i * 3;
      // Gentle drift
      pos[idx] += Math.sin(t * 0.1 + i * 0.7) * 0.0003;
      pos[idx + 1] += Math.sin(t * 0.25 + i * 0.3) * 0.0004;
      pos[idx + 2] += Math.cos(t * 0.15 + i * 0.5) * 0.0003;

      // Wrap around
      if (pos[idx + 1] > ROOM_HEIGHT) pos[idx + 1] = 0;
      if (pos[idx + 1] < 0) pos[idx + 1] = ROOM_HEIGHT;
    }
    meshRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.018}
        color={0xc9a96e}
        transparent
        opacity={0.25}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

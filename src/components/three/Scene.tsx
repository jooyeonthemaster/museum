'use client';

import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { CAMERA_FOV, CAMERA_NEAR, CAMERA_FAR, ROOM_WIDTH, ROOM_DEPTH } from '@/lib/constants';
import GalleryRoom from './GalleryRoom';
import Corridor from './Corridor';
import PlayerController from './PlayerController';
import PostProcessing from './PostProcessing';
import DustParticles from './DustParticles';
import LobbyPlaque from './LobbyPlaque';
import { rooms } from '@/data/rooms';

function GalleryContent() {
  const RW = ROOM_WIDTH;
  const RD = ROOM_DEPTH;

  return (
    <>
      {/* Ambient base */}
      <ambientLight intensity={1.0} color={0xffe4c4} />
      <hemisphereLight
        color={0xffe4b5}
        groundColor={0x3a3028}
        intensity={0.7}
      />

      {/* Directional fills from multiple angles */}
      <directionalLight position={[5, 8, 3]} intensity={0.5} color={0xffe4b5} />
      <directionalLight position={[-5, 6, -3]} intensity={0.3} color={0xffd8a8} />

      {/* Fog for atmosphere */}
      <fog attach="fog" args={[0x060504, 8, 55]} />

      {/* Rooms */}
      {rooms.map((room) => (
        <GalleryRoom key={room.id} room={room} />
      ))}

      {/* Corridors */}
      <Corridor
        from={[0, 0, -RD / 2]}
        to={[0, 0, -22 + RD / 2]}
      />
      <Corridor
        from={[0, 0, RD / 2]}
        to={[0, 0, 22 - RD / 2]}
      />
      <Corridor
        from={[-RW / 2, 0, 0]}
        to={[-22 + RW / 2, 0, 0]}
      />
      <Corridor
        from={[RW / 2, 0, 0]}
        to={[22 - RW / 2, 0, 0]}
      />

      {/* Lobby entrance plaque */}
      <LobbyPlaque />

      {/* Dust particles */}
      <DustParticles />

      {/* Player */}
      <PlayerController />

      {/* Post-processing */}
      <PostProcessing />
    </>
  );
}

export default function Scene() {
  return (
    <Canvas
      camera={{
        fov: CAMERA_FOV,
        near: CAMERA_NEAR,
        far: CAMERA_FAR,
        position: [0, 1.7, 5],
      }}
      shadows={{ type: THREE.PCFShadowMap }}
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.8,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
      style={{
        width: '100vw',
        height: '100vh',
        background: '#060504',
        touchAction: 'none',
      }}
    >
      <Suspense fallback={null}>
        <GalleryContent />
      </Suspense>
    </Canvas>
  );
}

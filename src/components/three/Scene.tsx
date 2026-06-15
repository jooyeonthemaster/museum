'use client';

import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { CAMERA_FOV, CAMERA_NEAR, CAMERA_FAR, ROOM_OFFSET, ROOM_DEPTH, PALETTE } from '@/lib/constants';
import { getQuality } from '@/lib/quality';
import { useAuctionStore } from '@/stores/auctionStore';
import Lighting from './env/Lighting';
import PostFX from './env/PostFX';
import GalleryRoom from './GalleryRoom';
import Rotunda from './arch/Rotunda';
import Corridor from './Corridor';
import PlayerController from './PlayerController';
import DustParticles from './DustParticles';
import { rooms } from '@/data/rooms';

// ── Shadow update controller ────────────────────────────────────
// The single shadow-casting key light + the architecture are static, so
// re-rendering the whole scene into the 2048² depth map every frame is pure
// waste. Freeze autoUpdate and bake the depth map only for the first few frames
// at startup, then keep it live only while a focused artifact is lifted +
// rotating during cinematic inspect. All rooms stay mounted and nothing else
// moves, so walking/looking never alters shadows — pixel-identical on HIGH.
function ShadowController() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const inspecting = useAuctionStore((s) => s.inspecting);
  const warm = useRef(0);

  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    // warm starts at 0 → the useFrame below bakes the depth map for the first
    // few frames once, then freezes it. The scene is fully static (all rooms
    // mounted, single fixed shadow caster), so there is nothing to re-bake on
    // movement — only the cinematic inspect lift retriggers it.
    if (typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).has('debug')) {
      (window as unknown as { __R3F: unknown }).__R3F = { gl, scene, camera };
      (window as unknown as { __tp: unknown }).__tp = (x: number, z: number) => {
        camera.position.set(x, 1.65, z);
      };
    }
  }, [gl, scene, camera]);

  useFrame(() => {
    if (inspecting) {
      gl.shadowMap.needsUpdate = true;
      return;
    }
    if (warm.current < 4) {
      gl.shadowMap.needsUpdate = true;
      warm.current++;
    }
  });
  return null;
}

function GalleryContent() {
  const inner = 9;
  const outer = ROOM_OFFSET - ROOM_DEPTH / 2 + 0.5;
  const q = getQuality();

  return (
    <>
      <fog attach="fog" args={[0x0a0705, 14, 70]} />

      <Lighting />
      {q.shadows && <ShadowController />}

      {/* Central domed rotunda (lobby) */}
      <Rotunda />

      {/* Themed rooms — ALL kept mounted for the whole session. Forward
          rendering bakes per-light-type counts into each material's program
          cache key, so adding/removing a room's lights would force a full-scene
          shader recompile (multi-second doorway freezes). A constant scene =
          constant light count = zero recompiles. Occluded rooms cost nothing
          at raster time (frustum-culled), so this is pixel-identical. */}
      {rooms
        .filter((r) => r.id !== 'lobby')
        .map((room) => (
          <GalleryRoom key={room.id} room={room} />
        ))}

      {/* Corridors connecting rotunda → rooms */}
      <Corridor from={[0, 0, -inner]} to={[0, 0, -outer]} />
      <Corridor from={[0, 0, inner]} to={[0, 0, outer]} />
      <Corridor from={[-inner, 0, 0]} to={[-outer, 0, 0]} />
      <Corridor from={[inner, 0, 0]} to={[outer, 0, 0]} />

      {/* Atmosphere */}
      <DustParticles />

      {/* Player */}
      <PlayerController />

      {/* Post-processing (self-gates by quality tier) */}
      <PostFX />

      {/* Adaptive DPR from measured fps — full resolution when the machine has
          headroom, steps down (cheaper reflector/AO/bloom/main fill) only when
          it can't hold frame rate, then recovers. Smoothness without giving up
          quality on capable hardware. */}
      <AdaptivePerf />

      {/* NOTE: no up-front shader pre-warm. A one-shot gl.compileAsync() here
          synchronously linked all 4 rooms' programs at startup and froze the
          loading screen for seconds. The real fix (a constant light count, so
          rooms never trigger a recompile) makes transitions flat WITHOUT any
          pre-warm; the renderer compiles each program lazily on first sight,
          spread across the opening frames — never the old multi-second freeze. */}
    </>
  );
}

// ── Adaptive performance: fps-driven DPR within the active tier's bounds ──
function AdaptivePerf() {
  const setDpr = useThree((s) => s.setDpr);
  return (
    <PerformanceMonitor
      onChange={({ factor }) => {
        const [lo, hi] = getQuality().dpr;
        setDpr(+(lo + (hi - lo) * factor).toFixed(2));
      }}
    />
  );
}

export default function Scene() {
  const q = getQuality();
  return (
    <Canvas
      camera={{
        fov: CAMERA_FOV,
        near: CAMERA_NEAR,
        far: CAMERA_FAR,
        position: [0, 1.65, 5],
      }}
      shadows={q.shadows ? { type: THREE.PCFSoftShadowMap } : false}
      dpr={q.dpr}
      performance={{ min: 0.5 }}
      gl={{
        antialias: false,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.22,
        outputColorSpace: THREE.SRGBColorSpace,
        powerPreference: 'high-performance',
      }}
      style={{
        width: '100vw',
        height: '100dvh',
        background: `#0a0705`,
        touchAction: 'none',
      }}
    >
      <color attach="background" args={[PALETTE.ink]} />
      <Suspense fallback={null}>
        <GalleryContent />
      </Suspense>
    </Canvas>
  );
}

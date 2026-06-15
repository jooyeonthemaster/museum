'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — Global lighting rig (EXEMPLAR)
//  IBL(warm studio Lightformers) + single shadow-casting key + PCSS soft
//  shadows + hemisphere ambient. 방/복도는 액센트 라이트만 더한다.
// ════════════════════════════════════════════════════════════════
import { Environment, Lightformer } from '@react-three/drei';
import { PALETTE } from '@/lib/constants';
import { getQuality } from '@/lib/quality';

export default function Lighting() {
  const q = getQuality();
  return (
    <>
      {/* Soft shadows come from the Canvas PCFSoftShadowMap (drei SoftShadows
          PCSS patch is incompatible with three 0.183 shadow shaders).
          Shadow map size + IBL resolution scale down on weaker devices. */}

      {/* Base warm ambient + hemisphere (sky warm / ground dark).
          Low tier loses shadows, so lift ambient slightly to keep forms readable. */}
      <ambientLight intensity={q.shadows ? 0.42 : 0.6} color={PALETTE.lightWarm} />
      <hemisphereLight args={[PALETTE.lightWarm, PALETTE.ink, q.shadows ? 0.55 : 0.7]} />

      {/* Hero key light — the ONLY shadow caster (perf). Reads as a warm
          shaft from the oculus / high south windows. */}
      <directionalLight
        position={[14, 26, 10]}
        intensity={2.1}
        color={PALETTE.lightWarm}
        castShadow
        shadow-mapSize-width={q.shadowMapSize}
        shadow-mapSize-height={q.shadowMapSize}
        shadow-camera-near={1}
        shadow-camera-far={90}
        shadow-camera-left={-46}
        shadow-camera-right={46}
        shadow-camera-top={46}
        shadow-camera-bottom={-46}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />

      {/* Gentle counter-fill from opposite side (no shadow) for form modeling.
          Kept warm/neutral so warm walls never drift toward purple. */}
      <directionalLight position={[-16, 14, -12]} intensity={0.28} color={0xc8c4c0} />

      {/* IBL — warm museum studio. Drives reflections on brass / glass /
          marble. background={false}: we keep our own dark fog backdrop.
          Resolution scales down on low-end (baked once, frames=1). */}
      <Environment resolution={q.tier === 'low' ? 128 : 256} frames={1} background={false}>
        {/* Overhead warm key panel (oculus glow) */}
        <Lightformer
          form="circle"
          intensity={3.2}
          color="#ffe6c0"
          position={[0, 18, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={14}
        />
        {/* Soft side fills */}
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#ffdca8"
          position={[18, 8, 0]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[12, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.8}
          color="#cdd8ff"
          position={[-18, 8, 0]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[12, 8, 1]}
        />
        {/* Warm rim from behind */}
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#ffcf8a"
          position={[0, 6, -20]}
          rotation={[0, 0, 0]}
          scale={[16, 6, 1]}
        />
        {/* Dim floor bounce */}
        <Lightformer
          form="rect"
          intensity={0.3}
          color="#5a4028"
          position={[0, -2, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={20}
        />
      </Environment>
    </>
  );
}

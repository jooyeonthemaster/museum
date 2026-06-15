'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — Post-processing stack (quality-tier gated)
//  high: N8AO + Bloom + Vignette + SMAA
//  mid : Bloom + Vignette + SMAA
//  low : Vignette + SMAA (가장 가벼운 단일 패스, AA만 유지)
//  톤매핑은 gl(ACESFilmic)에 위임. EffectComposer는 JSX.Element[]만 받으므로
//  조건부 효과는 배열로 조립한다(boolean child 타입 에러 회피).
// ════════════════════════════════════════════════════════════════
import type { ReactElement } from 'react';
import { EffectComposer, Bloom, Vignette, SMAA, N8AO } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { getQuality } from '@/lib/quality';

export default function PostFX() {
  const q = getQuality();
  const effects: ReactElement[] = [];

  if (q.ao) {
    effects.push(
      <N8AO
        key="ao"
        halfRes
        color="black"
        aoRadius={2.2}
        intensity={2.0}
        aoSamples={6}
        denoiseSamples={4}
        distanceFalloff={1.0}
      />
    );
  }
  if (q.bloom) {
    effects.push(
      <Bloom
        key="bloom"
        intensity={0.34}
        luminanceThreshold={0.78}
        luminanceSmoothing={0.9}
        mipmapBlur
      />
    );
  }
  effects.push(
    <Vignette key="vig" darkness={0.42} offset={0.32} blendFunction={BlendFunction.NORMAL} />
  );
  effects.push(<SMAA key="smaa" />);

  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {effects}
    </EffectComposer>
  );
}

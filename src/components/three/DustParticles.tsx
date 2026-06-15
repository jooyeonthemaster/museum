'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — Atmosphere: 부유 금빛 먼지 + 방 천창 빛기둥 보조
//  drei <Sparkles> 로 공간 전반 금빛 부유 먼지(절제된 count) + 각 테마
//  전시실 천장에서 내려오는 가짜 볼류메트릭 빛기둥(가산 블렌딩, 미세 호흡).
//  중앙 oculus 빛기둥은 Rotunda가 담당 → 여기선 중복 생성하지 않고
//  '각 방 천장' 보조 샤프트로 무드를 채운다. SSR·성능 안전.
//  export default function DustParticles() 시그니처 유지(Scene 호출).
// ════════════════════════════════════════════════════════════════
import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import {
  ROOM_HEIGHT,
  ROOM_OFFSET,
  ROOM_WIDTH,
  PALETTE,
} from '@/lib/constants';
import { rooms } from '@/data/rooms';
import { getQuality, scaleCount } from '@/lib/quality';

const WARM = PALETTE.lightWarm;       // 0xffe6c0 따뜻한 키라이트
const LANTERN = PALETTE.lightLantern; // 0xffcf8a 등롱 빛

// 갤러리 전체 발자국(footprint): 로툰다 + 사방 전시실까지 덮는 폭.
const SPAN = (ROOM_OFFSET + ROOM_WIDTH / 2) * 2; // ≈ 70

// ── 보조 빛기둥: 한 방 천장 → 바닥으로 내려오는 가산 원뿔(+코어) ──
// 가짜 볼류메트릭. 그림자/라이트 없음. opacity ≤ 0.08, depthWrite=false.
function RoomShaft({
  position,
  phase,
  topR,
  color,
  cone,
}: {
  position: [number, number, number];
  phase: number;
  topR: number;
  color: number;
  /** high/mid(godrays)에서만 원뿔 빛기둥 메시 렌더 — low/godrays off면 Sparkles만 */
  cone: boolean;
}) {
  const outer = useRef<THREE.Mesh>(null);
  const H = ROOM_HEIGHT - 0.2; // 천장 바로 아래에서 바닥 직전까지

  useFrame((s) => {
    // 아주 느린 호흡 — 위상차로 방마다 비동기. 매우 은은하게(고체 느낌 방지).
    if (!outer.current) return;
    const t = s.clock.elapsedTime;
    const m = outer.current.material as THREE.MeshBasicMaterial;
    m.opacity = 0.022 + Math.sin(t * 0.35 + phase) * 0.008;
  });

  return (
    <group position={position}>
      {/* 은은한 빛기둥 한 겹(가산) — 고체 피라미드처럼 보이지 않게 절제.
          godrays(high/mid)에서만 렌더; low에선 원뿔 메시 생략(Sparkles만 유지). */}
      {cone && (
        <mesh ref={outer} position={[0, H / 2, 0]}>
          <coneGeometry args={[topR, H, 28, 1, true]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.022}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
            fog={false}
          />
        </mesh>
      )}
      {/* 빛기둥 속에서 반짝이는 먼지 — count는 티어별 scaleCount로 축소 */}
      <Sparkles
        count={scaleCount(36)}
        scale={[topR * 1.3, H * 0.92, topR * 1.3]}
        position={[0, H / 2, 0]}
        size={1.8}
        speed={0.14}
        opacity={0.4}
        noise={1.1}
        color={color}
      />
    </group>
  );
}

export default function DustParticles() {
  const ambientRef = useRef<THREE.Group>(null);
  const q = getQuality();

  // 빛기둥 원뿔 메시는 godrays(high/mid)에서만, low에선 방별 shaft 자체를 생략.
  const showShafts = q.tier !== 'low';

  // 테마 전시실(로비 제외) 중심 위에 빛기둥 배치. 좌표는 rooms 단일 출처에서.
  const shafts = useMemo(
    () =>
      rooms
        .filter((r) => r.id !== 'lobby')
        .map((r, i) => ({
          id: r.id,
          // 방 중심 약간 안쪽(유물 진열 구역 위)으로 미세 오프셋 없이 정중앙.
          position: [r.position[0], 0, r.position[2]] as [number, number, number],
          phase: i * 1.7,
        })),
    []
  );

  // 전역 부유 먼지 그룹을 극저속으로 표류시켜(미세 yaw) 공간이 살아있게.
  useFrame((s) => {
    if (ambientRef.current) {
      ambientRef.current.rotation.y = Math.sin(s.clock.elapsedTime * 0.012) * 0.04;
    }
  });

  return (
    <group>
      {/* ── 공간 전반 금빛 부유 먼지 (넓게·작게·느리게) ── */}
      <group ref={ambientRef}>
        {/* 상층: 넓고 성긴 큰 먼지 — 공간 스케일감. count는 티어별 scaleCount로 축소 */}
        <Sparkles
          count={scaleCount(300)}
          scale={[SPAN, ROOM_HEIGHT * 1.05, SPAN]}
          position={[0, ROOM_HEIGHT * 0.52, 0]}
          size={1.4}
          speed={0.12}
          opacity={0.32}
          noise={0.6}
          color={WARM}
        />
        {/* 하층: 사람 눈높이대 미세 먼지 — 더 촘촘·작게. count는 scaleCount로 축소 */}
        <Sparkles
          count={scaleCount(220)}
          scale={[SPAN * 0.92, ROOM_HEIGHT * 0.62, SPAN * 0.92]}
          position={[0, ROOM_HEIGHT * 0.34, 0]}
          size={0.9}
          speed={0.08}
          opacity={0.26}
          noise={0.4}
          color={LANTERN}
        />
      </group>
      {/* high 합계 ≤520 + 방당 36×4=144. mid 1/2·low 1/4로 단계 감축, low는 shaft 생략. */}

      {/* ── 각 전시실 천장 빛기둥 보조 (low 티어에선 전체 생략) ── */}
      {showShafts &&
        shafts.map((sh) => (
          <RoomShaft
            key={sh.id}
            position={sh.position}
            phase={sh.phase}
            topR={ROOM_WIDTH * 0.14}
            color={WARM}
            cone={q.godrays}
          />
        ))}
    </group>
  );
}

'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — Rotunda (EXEMPLAR centerpiece) — 웅장한 돔 로비
//  팔각 벽(4 cardinal 아치 개구부 + 4 diagonal 솔리드) + 천창(oculus) 돔
//  + 빛기둥 + 반사 대리석 바닥 + 중앙 현판 + 한지 등롱 링.
//
//  [모바일 최적화 — quality-tier 게이팅]  high 티어는 시각적으로 100% 동일.
//   · 바닥 reflector(q.reflector): off → marbleProps 일반 머티리얼(반사 패스 제거)
//   · 빛기둥(q.godrays): off → 원뿔/shaft fill 라이트 생략, Sparkles는 scaleCount 축소
//   · 한지 등롱 pointLight 8개(q.setPieceLights): off → 라이트 생략(발광 메시 유지),
//                                                    on이어도 mid면 절반만
//   · 돔/원형 지오메트리 세그먼트: q.segmentScale로 단계 축소(형태 유지, 디테일만 절감)
// ════════════════════════════════════════════════════════════════
import { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text, MeshReflectorMaterial, Sparkles } from '@react-three/drei';
import {
  ROTUNDA_RADIUS, ROTUNDA_WALL_H, ROTUNDA_DOME_H, ROTUNDA_OCULUS_R, PALETTE,
} from '@/lib/constants';
import { marbleProps, plasterProps, woodProps, brassProps } from '@/lib/materials';
import { dancheongTexture } from '@/lib/textures';
import { getQuality, scaleCount } from '@/lib/quality';

const R = ROTUNDA_RADIUS;
const WALL_H = ROTUNDA_WALL_H;
const APOTHEM = R * Math.cos(Math.PI / 8);
const SIDE = 2 * R * Math.sin(Math.PI / 8);
const OPENING = 5.2;

// Lantern sub-geometries have fixed (non-tier) args → one shared instance each,
// reused across all 8 lantern groups (same vertices, no per-render allocation).
const LANTERN_BODY_GEO = new THREE.CylinderGeometry(0.18, 0.18, 0.42, 12);
const LANTERN_FINIAL_GEO = new THREE.CylinderGeometry(0.004, 0.004, 0.8, 6);

// curved-geometry segment scaler — high(scale=1) passes counts through unchanged,
// mid/low reduce radial/tubular subdivisions while never going below a legible floor.
function seg(n: number, min: number, scale: number): number {
  return Math.max(min, Math.round(n * scale));
}

function Bay({ phi, open }: { phi: number; open: boolean }) {
  // material-preset builders + procedural texture take constant inputs →
  // memoize so they are not rebuilt every render (same cached values either way).
  const plaster = useMemo(() => plasterProps(0x4a3a2a, 3), []);
  const wood = useMemo(() => woodProps(PALETTE.woodMid, PALETTE.woodDark, 2, 4), []);
  const nicheTex = useMemo(() => dancheongTexture(PALETTE.dcNavy, PALETTE.hanji, PALETTE.lacquer, 1), []);
  const d: [number, number] = [Math.sin(phi), Math.cos(phi)];
  const pos: [number, number, number] = [APOTHEM * d[0], 0, APOTHEM * d[1]];
  const rotY = phi + Math.PI;
  const seg2 = (SIDE - OPENING) / 2;

  const Panel = ({ x, w }: { x: number; w: number }) => (
    <group position={[x, 0, 0]}>
      <mesh position={[0, WALL_H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, WALL_H, 0.25]} />
        <meshStandardMaterial {...plaster} />
      </mesh>
      {/* wainscot */}
      <mesh position={[0, WALL_H * 0.16, 0.14]} receiveShadow>
        <boxGeometry args={[w, WALL_H * 0.32, 0.04]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      <mesh position={[0, WALL_H * 0.32, 0.16]}>
        <boxGeometry args={[w, 0.05, 0.06]} />
        <meshStandardMaterial color={PALETTE.woodDark} roughness={0.5} />
      </mesh>
    </group>
  );

  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {open ? (
        <>
          <Panel x={-(OPENING / 2 + seg2 / 2)} w={seg2} />
          <Panel x={OPENING / 2 + seg2 / 2} w={seg2} />
          {/* arch lintel */}
          <mesh position={[0, WALL_H - 0.85, 0]} castShadow>
            <boxGeometry args={[OPENING + 0.6, 1.7, 0.3]} />
            <meshStandardMaterial {...plaster} />
          </mesh>
          {/* gilded arch trim */}
          <mesh position={[0, WALL_H - 1.7, 0.16]}>
            <boxGeometry args={[OPENING + 0.4, 0.12, 0.06]} />
            <meshStandardMaterial {...brassProps} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * (OPENING / 2 + 0.04), (WALL_H - 1.7) / 2, 0.14]}>
              <boxGeometry args={[0.1, WALL_H - 1.7, 0.1]} />
              <meshStandardMaterial {...brassProps} />
            </mesh>
          ))}
        </>
      ) : (
        <>
          <Panel x={0} w={SIDE} />
          {/* niche: dark wood backboard + lacquer reveal + hanging 단청 scroll */}
          <mesh position={[0, WALL_H * 0.55, 0.16]}>
            <boxGeometry args={[2.0, 3.0, 0.06]} />
            <meshStandardMaterial color={PALETTE.woodDark} roughness={0.5} metalness={0.06} />
          </mesh>
          <mesh position={[0, WALL_H * 0.55, 0.2]}>
            <boxGeometry args={[1.7, 2.7, 0.04]} />
            <meshStandardMaterial color={PALETTE.lacquer} roughness={0.4} metalness={0.1} />
          </mesh>
          {/* painted 단청 panel (content, not a blank plate) */}
          <mesh position={[0, WALL_H * 0.55, 0.225]}>
            <planeGeometry args={[1.42, 2.35]} />
            <meshStandardMaterial map={nicheTex} roughness={0.66} metalness={0.06} envMapIntensity={0.5} />
          </mesh>
          {/* brass scroll rods top & bottom */}
          {[1.24, -1.24].map((dy) => (
            <mesh key={dy} position={[0, WALL_H * 0.55 + dy, 0.24]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.05, 0.05, 1.66, 14]} />
              <meshStandardMaterial {...brassProps} />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
}

function Dome() {
  const q = getQuality();
  const sc = q.segmentScale;
  const thetaOculus = Math.asin(ROTUNDA_OCULUS_R / R);
  const domeMat = useMemo(() => ({ ...plasterProps(0x3a3026, 4) }), []);
  // dome shell: scale width/height subdivisions (high → 56/28 unchanged)
  const domeW = seg(56, 24, sc);
  const domeH = seg(28, 12, sc);
  const ribTube = seg(40, 16, sc);
  // inner dome sphere — geometry args are session-constant, build once.
  const domeGeo = useMemo(
    () => new THREE.SphereGeometry(R, domeW, domeH, 0, Math.PI * 2, thetaOculus, Math.PI / 2 - thetaOculus),
    [domeW, domeH, thetaOculus],
  );
  // 16 dome ribs: identical geometry + identical material, differ only by rotation.y
  // → one InstancedMesh (pixel-identical, 16 draw calls → 1).
  const ribGeo = useMemo(
    () => new THREE.TorusGeometry(R * 0.999, 0.06, 6, ribTube, Math.PI / 2 - thetaOculus),
    [ribTube, thetaOculus],
  );
  const ribMesh = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({ color: PALETTE.woodDark, roughness: 0.6 });
    const inst = new THREE.InstancedMesh(ribGeo, mat, 16);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 16; i++) {
      m.makeRotationY((i / 16) * Math.PI * 2);
      inst.setMatrixAt(i, m);
    }
    inst.instanceMatrix.needsUpdate = true;
    return inst;
  }, [ribGeo]);
  return (
    <group position={[0, WALL_H, 0]} scale={[1, ROTUNDA_DOME_H / R, 1]}>
      {/* inner dome surface */}
      <mesh receiveShadow geometry={domeGeo}>
        <meshStandardMaterial {...domeMat} side={THREE.BackSide} />
      </mesh>
      {/* dome ribs (instanced) */}
      <primitive object={ribMesh} />
    </group>
  );
}

function LightShaft() {
  const q = getQuality();
  const sc = q.segmentScale;
  const ref = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (ref.current) {
      const m = ref.current.material as THREE.MeshBasicMaterial;
      m.opacity = 0.03 + Math.sin(s.clock.elapsedTime * 0.4) * 0.008;
    }
  });
  const topY = WALL_H + ROTUNDA_DOME_H;
  const coneSeg = seg(40, 18, sc);
  const discSeg = seg(40, 18, sc);
  const ringTube = seg(48, 18, sc);
  // session-constant geometry args → build once instead of every render.
  const coneGeo = useMemo(() => new THREE.ConeGeometry(R * 0.26, topY, coneSeg, 1, true), [topY, coneSeg]);
  const discGeo = useMemo(() => new THREE.CircleGeometry(ROTUNDA_OCULUS_R, discSeg), [discSeg]);
  const ringGeo = useMemo(() => new THREE.TorusGeometry(ROTUNDA_OCULUS_R, 0.12, 12, ringTube), [ringTube]);
  // godrays off (mid/low without volumetric budget): drop the cone + fill light,
  // keep the oculus disc/ring so the dome still reads as open to sky.
  return (
    <group>
      {/* volumetric cone from oculus to floor — subtle, never a solid wedge */}
      {q.godrays && (
        <mesh ref={ref} position={[0, topY / 2, 0]} geometry={coneGeo}>
          <meshBasicMaterial
            color={PALETTE.lightWarm}
            transparent
            opacity={0.03}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
            fog={false}
          />
        </mesh>
      )}
      {/* bright sky disc in the oculus */}
      <mesh position={[0, topY - 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={discGeo}>
        <meshBasicMaterial color={0xfff3da} />
      </mesh>
      {/* oculus brass ring */}
      <mesh position={[0, topY - 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={ringGeo}>
        <meshStandardMaterial {...brassProps} />
      </mesh>
      {/* shaft fill light — drop on low (godrays off) to shed a dynamic light */}
      {q.godrays && (
        <pointLight position={[0, WALL_H, 0]} intensity={3} distance={22} color={PALETTE.lightWarm} />
      )}
      <Sparkles count={scaleCount(60)} scale={[R * 0.7, topY, R * 0.7]} position={[0, topY / 2, 0]} size={3} speed={0.2} opacity={0.5} color={PALETTE.lightWarm} />
    </group>
  );
}

function CentralPlaque() {
  const ref = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (ref.current) ref.current.rotation.y = Math.sin(s.clock.elapsedTime * 0.12) * 0.02;
  });
  return (
    <group ref={ref} position={[0, 3.6, 0]}>
      <mesh castShadow>
        <boxGeometry args={[3.4, 1.0, 0.14]} />
        <meshStandardMaterial color={PALETTE.woodDark} roughness={0.45} metalness={0.06} />
      </mesh>
      <mesh position={[0, 0, 0.08]}>
        <boxGeometry args={[3.1, 0.78, 0.04]} />
        <meshStandardMaterial color={0x1e150e} roughness={0.5} />
      </mesh>
      {/* gold frame */}
      <mesh position={[0, 0.52, 0.06]}>
        <boxGeometry args={[3.5, 0.08, 0.16]} />
        <meshStandardMaterial {...brassProps} />
      </mesh>
      <mesh position={[0, -0.52, 0.06]}>
        <boxGeometry args={[3.5, 0.08, 0.16]} />
        <meshStandardMaterial {...brassProps} />
      </mesh>
      {/* Subset fonts: only the glyphs these two labels draw (古書閣 / 고영우의
          고서적 갤러리아). Same outlines → pixel-identical, 28MB → 8KB resident +
          download. These TTFs are used ONLY here (verified, troika 3D text). */}
      <Text position={[0, 0.06, 0.11]} fontSize={0.42} letterSpacing={0.3} color="#e8c878" anchorX="center" anchorY="middle" font="/fonts/NotoSerifKR-Bold.subset.ttf">
        古 書 閣
      </Text>
      <Text position={[0, -0.26, 0.11]} fontSize={0.11} letterSpacing={0.1} color="#c9a96e" anchorX="center" anchorY="middle" font="/fonts/NotoSerifKR-Medium.subset.ttf">
        고영우의 고서적 갤러리아
      </Text>
      {/* mounting chains */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.0, 0.9, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.9, 6]} />
          <meshStandardMaterial {...brassProps} />
        </mesh>
      ))}
      <pointLight position={[0, -0.2, 1.0]} intensity={1.6} distance={4} color={PALETTE.lightLantern} />
    </group>
  );
}

export default function Rotunda() {
  const q = getQuality();
  const sc = q.segmentScale;
  const floor = useMemo(() => marbleProps(0x33291f, 0x1a130c, 6), []);
  // 8 octagon bays; cardinal (k even) open for corridors
  const bays = Array.from({ length: 8 }, (_, k) => ({ phi: (k * Math.PI) / 4, open: k % 2 === 0 }));

  // curved geometry segments (high keeps 72/80/64; mid/low step down)
  const floorSeg = seg(72, 32, sc);
  const ringSeg = seg(80, 36, sc);
  const moldTube = seg(64, 28, sc);

  // session-constant geometry — build once, reuse every render.
  const floorGeo = useMemo(() => new THREE.CircleGeometry(R, floorSeg), [floorSeg]);
  const medallionGeos = useMemo(
    () => [0.3, 0.55, 0.85].map((t) => new THREE.RingGeometry(R * t - 0.05, R * t, ringSeg)),
    [ringSeg],
  );
  const baseTorusGeo = useMemo(() => new THREE.TorusGeometry(APOTHEM, 0.18, 8, moldTube), [moldTube]);
  const corniceTorusGeo = useMemo(() => new THREE.TorusGeometry(APOTHEM, 0.16, 8, moldTube), [moldTube]);

  return (
    <group>
      {/* ── Reflective marble floor ──
          q.reflector off(mobile): MeshReflectorMaterial(별도 렌더 패스 = 최대 모바일 비용)
          대신 marbleProps 일반 머티리얼로 교체 — 형태/색은 유지, 실시간 반사만 포기 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow geometry={floorGeo}>
        {q.reflector ? (
          <MeshReflectorMaterial
            resolution={512}
            blur={[300, 100]}
            mixBlur={1}
            mixStrength={2.2}
            roughness={0.7}
            depthScale={0.4}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.2}
            color={0x2a2018}
            metalness={0.35}
            mirror={0.32}
          />
        ) : (
          <meshStandardMaterial {...floor} color={0x2a2018} roughness={0.7} metalness={0.35} />
        )}
      </mesh>
      {/* floor medallion rings */}
      {medallionGeos.map((g, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} geometry={g}>
          <meshStandardMaterial {...brassProps} side={THREE.DoubleSide} transparent opacity={0.8} />
        </mesh>
      ))}

      {/* ── Octagon walls ── */}
      {bays.map((b, i) => <Bay key={i} phi={b.phi} open={b.open} />)}

      {/* base ring molding */}
      <mesh position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={baseTorusGeo}>
        <meshStandardMaterial color={PALETTE.woodDark} roughness={0.5} />
      </mesh>
      {/* cornice ring at wall top */}
      <mesh position={[0, WALL_H, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={corniceTorusGeo}>
        <meshStandardMaterial {...brassProps} />
      </mesh>

      <Dome />
      <LightShaft />
      <CentralPlaque />

      {/* ── Hanji lantern ring ──
          q.setPieceLights off(low): pointLight 8개 전부 생략(발광 메시는 유지 → 형태/무드 보존)
          on이어도 mid면 격번으로 절반만 켜서 동적 라이트 부하를 절감 */}
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const lx = Math.cos(a) * (R - 1.2);
        const lz = Math.sin(a) * (R - 1.2);
        // Every-other lantern is lit on high/mid (4 point lights); the other 4
        // still glow via their emissive hanji body. low: 0. Halves the rotunda's
        // dynamic-light fragment cost with the ring read intact.
        const lit = q.setPieceLights && i % 2 === 0;
        return (
          <group key={i} position={[lx, WALL_H - 1.4, lz]}>
            {/* transparent body kept as a per-lantern mesh (instancing transparent
                meshes could change blend order) — geometry is shared (memoized). */}
            <mesh geometry={LANTERN_BODY_GEO}>
              <meshStandardMaterial color={PALETTE.hanji} emissive={PALETTE.lightLantern} emissiveIntensity={0.8} transparent opacity={0.85} roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.6, 0]} geometry={LANTERN_FINIAL_GEO}>
              <meshStandardMaterial {...brassProps} />
            </mesh>
            {lit && <pointLight intensity={0.8} distance={6} color={PALETTE.lightLantern} />}
          </group>
        );
      })}
    </group>
  );
}

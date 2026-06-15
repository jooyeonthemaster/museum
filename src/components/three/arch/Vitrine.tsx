'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — Vitrine: museum glass display case (EXEMPLAR, 공용)
//  황동 프레임 + 저비용 IBL 반사 글래스(투과 패스 없음, 성능). 모든 받침대가 사용.
// ════════════════════════════════════════════════════════════════
import * as THREE from 'three';
import { brassProps, darkBrassProps } from '@/lib/materials';

interface VitrineProps {
  /** [width, height, depth] of the glass enclosure */
  size: [number, number, number];
  /** raise everything by this y (sits on the plinth top) */
  y?: number;
  hovered?: boolean;
}

const POST = 0.045; // brass post thickness

export default function Vitrine({ size, y = 0, hovered = false }: VitrineProps) {
  const [w, h, d] = size;
  const hw = w / 2;
  const hd = d / 2;

  // corner posts at the 4 verticals
  const corners: [number, number][] = [
    [hw, hd], [-hw, hd], [hw, -hd], [-hw, -hd],
  ];

  return (
    <group position={[0, y, 0]}>
      {/* ── Glass enclosure (4 walls + top). raycast off so clicks pass through ── */}
      <group raycast={() => null}>
        {/* sides */}
        {([[0, hd, 0, w], [0, -hd, 0, w], [hw, 0, Math.PI / 2, d], [-hw, 0, Math.PI / 2, d]] as const).map(
          ([px, pz, ry, panelW], i) => (
            <mesh key={i} position={[px, h / 2, pz]} rotation={[0, ry, 0]}>
              <planeGeometry args={[panelW, h]} />
              <meshPhysicalMaterial
                transparent
                opacity={hovered ? 0.1 : 0.16}
                roughness={0.04}
                metalness={0}
                ior={1.5}
                color="#dfe8ee"
                side={THREE.DoubleSide}
                depthWrite={false}
                envMapIntensity={1.7}
              />
            </mesh>
          )
        )}
        {/* top */}
        <mesh position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w, d]} />
          <meshPhysicalMaterial
            transparent
            opacity={0.12}
            roughness={0.04}
            metalness={0}
            ior={1.5}
            color="#dfe8ee"
            side={THREE.DoubleSide}
            depthWrite={false}
            envMapIntensity={1.7}
          />
        </mesh>
      </group>

      {/* ── Brass corner posts ── */}
      {corners.map(([cx, cz], i) => (
        <mesh key={i} position={[cx, h / 2, cz]} castShadow>
          <boxGeometry args={[POST, h, POST]} />
          <meshStandardMaterial {...brassProps} />
        </mesh>
      ))}

      {/* ── Brass top & base rails ── */}
      {[0, h].map((ry, i) => (
        <group key={i} position={[0, ry, 0]}>
          <mesh position={[0, 0, hd]} castShadow>
            <boxGeometry args={[w + POST, POST, POST]} />
            <meshStandardMaterial {...brassProps} />
          </mesh>
          <mesh position={[0, 0, -hd]} castShadow>
            <boxGeometry args={[w + POST, POST, POST]} />
            <meshStandardMaterial {...brassProps} />
          </mesh>
          <mesh position={[hw, 0, 0]} castShadow>
            <boxGeometry args={[POST, POST, d + POST]} />
            <meshStandardMaterial {...brassProps} />
          </mesh>
          <mesh position={[-hw, 0, 0]} castShadow>
            <boxGeometry args={[POST, POST, d + POST]} />
            <meshStandardMaterial {...brassProps} />
          </mesh>
        </group>
      ))}

      {/* ── Brass finials on top corners ── */}
      {corners.map(([cx, cz], i) => (
        <mesh key={`f${i}`} position={[cx, h + 0.04, cz]}>
          <sphereGeometry args={[0.05, 16, 12]} />
          <meshStandardMaterial {...darkBrassProps} />
        </mesh>
      ))}
    </group>
  );
}

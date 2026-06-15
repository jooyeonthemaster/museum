'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — RoomShell (EXEMPLAR) — 파라메트릭 한옥 전시실 건축
//  마루 바닥 + 회벽(원목 징두리 wainscot + 두겁대 + 걸레받이) + 우물천장(격자 보)
//  + 공포 기둥(4모서리) + 문얼굴(단청 인방). 방마다 theme만 바뀐다.
// ════════════════════════════════════════════════════════════════
import { useMemo } from 'react';
import * as THREE from 'three';
import {
  ROOM_WIDTH, ROOM_HEIGHT, ROOM_DEPTH, CORRIDOR_WIDTH,
  ROOM_THEMES, PALETTE,
} from '@/lib/constants';
import { marbleProps, plasterProps, woodProps, brassProps, stoneProps } from '@/lib/materials';
import { dancheongTexture } from '@/lib/textures';
import { getQuality } from '@/lib/quality';
import type { RoomConfig } from '@/data/rooms';

type ThemeValue = (typeof ROOM_THEMES)[keyof typeof ROOM_THEMES];
type Dir = 'north' | 'south' | 'east' | 'west';

const RW = ROOM_WIDTH, RH = ROOM_HEIGHT, RD = ROOM_DEPTH, CW = CORRIDOR_WIDTH;
const WALL_T = 0.2;
const WAINSCOT_H = RH * 0.32;

// One wall built in local space: spans x∈[-len/2,len/2], y∈[0,RH], face +z = interior.
function Wall({ len, open, theme, beamTex }: {
  len: number; open: boolean; theme: ThemeValue; beamTex: THREE.Texture;
}) {
  const plaster = useMemo(() => plasterProps(theme.wall, 3), [theme.wall]);
  const wood = useMemo(() => woodProps(PALETTE.woodMid, PALETTE.woodDark, 2, 4), []);
  const lintelPlaster = useMemo(() => plasterProps(theme.wall, 2), [theme.wall]);
  const gap = CW;
  const seg = (len - gap) / 2; // each side segment width when open

  const Panel = ({ x, w }: { x: number; w: number }) => (
    <group position={[x, 0, 0]}>
      {/* plaster body */}
      <mesh position={[0, RH / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[w, RH, WALL_T]} />
        <meshStandardMaterial {...plaster} />
      </mesh>
      {/* wainscot (원목 징두리) */}
      <mesh position={[0, WAINSCOT_H / 2, WALL_T / 2 + 0.015]} receiveShadow>
        <boxGeometry args={[w, WAINSCOT_H, 0.03]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      {/* 두겁대 (dado rail) */}
      <mesh position={[0, WAINSCOT_H, WALL_T / 2 + 0.03]}>
        <boxGeometry args={[w, 0.05, 0.06]} />
        <meshStandardMaterial color={PALETTE.woodDark} roughness={0.5} metalness={0.05} />
      </mesh>
      {/* 걸레받이 (baseboard) */}
      <mesh position={[0, 0.06, WALL_T / 2 + 0.03]}>
        <boxGeometry args={[w, 0.12, 0.06]} />
        <meshStandardMaterial color={PALETTE.woodDark} roughness={0.55} metalness={0.05} />
      </mesh>
      {/* 두겁대 thin brass inlay */}
      <mesh position={[0, WAINSCOT_H + 0.04, WALL_T / 2 + 0.062]}>
        <boxGeometry args={[w, 0.01, 0.01]} />
        <meshStandardMaterial {...brassProps} />
      </mesh>
    </group>
  );

  return (
    <group>
      {open ? (
        <>
          <Panel x={-(gap / 2 + seg / 2)} w={seg} />
          <Panel x={gap / 2 + seg / 2} w={seg} />
          {/* lintel above doorway */}
          <mesh position={[0, RH - 0.9, 0]} castShadow>
            <boxGeometry args={[gap + 0.4, 1.8, WALL_T + 0.05]} />
            <meshStandardMaterial {...lintelPlaster} />
          </mesh>
          {/* 단청 인방 (painted lintel beam) */}
          <mesh position={[0, RH - 1.85, WALL_T / 2 + 0.03]}>
            <boxGeometry args={[gap + 0.5, 0.28, 0.1]} />
            <meshStandardMaterial map={beamTex} roughness={0.6} metalness={0.05} />
          </mesh>
          {/* doorway brass posts */}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * (gap / 2 + 0.05), (RH - 1.8) / 2, WALL_T / 2 + 0.02]}>
              <boxGeometry args={[0.08, RH - 1.8, 0.08]} />
              <meshStandardMaterial {...brassProps} />
            </mesh>
          ))}
        </>
      ) : (
        <Panel x={0} w={len} />
      )}
    </group>
  );
}

function Column({ position }: { position: [number, number, number] }) {
  const wood = useMemo(() => woodProps(PALETTE.woodMid, PALETTE.woodDark, 1, 3), []);
  const baseStone = useMemo(() => stoneProps(0x5a5048, 1), []);
  return (
    <group position={position}>
      {/* 주춧돌 (base stone) */}
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.26, 0.32, 0.24, 16]} />
        <meshStandardMaterial {...baseStone} />
      </mesh>
      {/* shaft */}
      <mesh position={[0, RH / 2, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.2, RH - 0.5, 20]} />
        <meshStandardMaterial {...wood} />
      </mesh>
      {/* 공포 bracket cap */}
      <mesh position={[0, RH - 0.28, 0]} castShadow>
        <boxGeometry args={[0.5, 0.22, 0.5]} />
        <meshStandardMaterial color={PALETTE.woodDark} roughness={0.5} metalness={0.05} />
      </mesh>
      <mesh position={[0, RH - 0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.19, 0.012, 8, 28]} />
        <meshStandardMaterial {...brassProps} />
      </mesh>
    </group>
  );
}

export default function RoomShell({ room, theme }: { room: RoomConfig; theme: ThemeValue }) {
  const q = getQuality();
  const [rx, , rz] = room.position;
  const floor = useMemo(
    () => marbleProps(theme.floor, new THREE.Color(theme.floor).multiplyScalar(0.55).getHex(), 4),
    [theme.floor]
  );
  const cofferPanelColor = useMemo(
    () => new THREE.Color(theme.ceiling).multiplyScalar(0.7).getHex(),
    [theme.ceiling]
  );
  const beamTex = useMemo(
    () => dancheongTexture(theme.dancheong, PALETTE.hanji, PALETTE.lacquer, 6),
    [theme.dancheong]
  );

  const walls: { dir: Dir; pos: [number, number, number]; rot: number; len: number }[] = useMemo(
    () => [
      { dir: 'north', pos: [rx, 0, rz - RD / 2], rot: 0, len: RW },
      { dir: 'south', pos: [rx, 0, rz + RD / 2], rot: Math.PI, len: RW },
      { dir: 'west', pos: [rx - RW / 2, 0, rz], rot: Math.PI / 2, len: RD },
      { dir: 'east', pos: [rx + RW / 2, 0, rz], rot: -Math.PI / 2, len: RD },
    ],
    [rx, rz]
  );

  // coffered ceiling grid (우물천장) — high: 4×4=16 (그대로), mid: 3×3, low: 2×2 로 드로우콜 감축.
  const cofferN = q.tier === 'high' ? 4 : q.tier === 'mid' ? 3 : 2;
  const coffers = useMemo(() => {
    const arr: [number, number][] = [];
    for (let i = 0; i < cofferN; i++)
      for (let j = 0; j < cofferN; j++)
        arr.push([
          rx - RW / 2 + (RW / cofferN) * (i + 0.5),
          rz - RD / 2 + (RD / cofferN) * (j + 0.5),
        ]);
    return arr;
  }, [rx, rz, cofferN]);

  return (
    <group>
      {/* ── Floor (marble/wood, normal-mapped) ── */}
      <mesh position={[rx, 0.01, rz]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[RW, RD]} />
        <meshStandardMaterial {...floor} />
      </mesh>
      {/* floor brass border inlay */}
      <mesh position={[rx, 0.015, rz]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[Math.min(RW, RD) / 2 - 0.4, Math.min(RW, RD) / 2 - 0.3, 4, 1]} />
        <meshStandardMaterial {...brassProps} side={THREE.DoubleSide} />
      </mesh>

      {/* ── Walls ── */}
      {walls.map((w) => (
        <group key={w.dir} position={w.pos} rotation={[0, w.rot, 0]}>
          <Wall len={w.len} open={room.openWalls.includes(w.dir)} theme={theme} beamTex={beamTex} />
        </group>
      ))}

      {/* ── Ceiling base + coffers ── */}
      <mesh position={[rx, RH, rz]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[RW, RD]} />
        <meshStandardMaterial color={theme.ceiling} roughness={0.85} metalness={0.02} />
      </mesh>
      {coffers.map(([cx, cz], i) => (
        <group key={i} position={[cx, RH - 0.16, cz]}>
          {/* recessed panel */}
          <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[RW / cofferN - 0.3, RD / cofferN - 0.3]} />
            <meshStandardMaterial color={cofferPanelColor} roughness={0.9} />
          </mesh>
          {/* coffer frame beams */}
          <mesh>
            <boxGeometry args={[RW / cofferN, 0.16, 0.12]} />
            <meshStandardMaterial color={PALETTE.woodDark} roughness={0.6} metalness={0.05} />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <boxGeometry args={[RD / cofferN, 0.16, 0.12]} />
            <meshStandardMaterial color={PALETTE.woodDark} roughness={0.6} metalness={0.05} />
          </mesh>
        </group>
      ))}

      {/* ── Corner columns ── */}
      <Column position={[rx - RW / 2 + 0.6, 0, rz - RD / 2 + 0.6]} />
      <Column position={[rx + RW / 2 - 0.6, 0, rz - RD / 2 + 0.6]} />
      <Column position={[rx - RW / 2 + 0.6, 0, rz + RD / 2 - 0.6]} />
      <Column position={[rx + RW / 2 - 0.6, 0, rz + RD / 2 - 0.6]} />

      {/* ── Soft accent fills (cheap, no shadow) ──
          main 키 라이트는 항상 유지(무드 보존). 코너 fill만 q.maxRoomFillLights로 게이팅
          (high=4→둘 다, mid=2→둘 다, low=1→첫 fill만). 인덱스 비교로 단계 감축. */}
      <pointLight position={[rx, RH - 0.8, rz]} intensity={2.2} distance={18} color={theme.light} />
      {0 < q.maxRoomFillLights && (
        <pointLight position={[rx - 5, 2.6, rz - 5]} intensity={0.7} distance={11} color={theme.light} />
      )}
      {1 < q.maxRoomFillLights && (
        <pointLight position={[rx + 5, 2.6, rz + 5]} intensity={0.7} distance={11} color={theme.light} />
      )}
    </group>
  );
}

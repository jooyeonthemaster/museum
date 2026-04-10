'use client';

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ROOM_WIDTH, ROOM_HEIGHT, ROOM_DEPTH, CORRIDOR_WIDTH, CORRIDOR_HEIGHT, ROOM_THEMES, type RoomThemeId } from '@/lib/constants';
import BookPedestal from './BookPedestal';
import { getBooksByRoom } from '@/data/books';
import type { RoomConfig } from '@/data/rooms';

// Wall panel helper
function WallPanel({
  position,
  rotation,
  size,
  color,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  size: [number, number];
  color: number;
}) {
  return (
    <mesh position={position} rotation={rotation} receiveShadow>
      <planeGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.6} metalness={0.05} />
    </mesh>
  );
}

// Floor pattern (checker marble effect)
function FloorTile({
  position,
  size,
  color1,
  color2,
  roughness,
  metalness,
}: {
  position: [number, number, number];
  size: [number, number];
  color1: number;
  color2: number;
  roughness: number;
  metalness: number;
}) {
  const tileSize = 2;
  const tiles = useMemo(() => {
    const arr: { pos: [number, number, number]; color: number }[] = [];
    const nx = Math.ceil(size[0] / tileSize);
    const nz = Math.ceil(size[1] / tileSize);
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nz; j++) {
        arr.push({
          pos: [
            -size[0] / 2 + i * tileSize + tileSize / 2,
            0,
            -size[1] / 2 + j * tileSize + tileSize / 2,
          ],
          color: (i + j) % 2 === 0 ? color1 : color2,
        });
      }
    }
    return arr;
  }, [size, color1, color2]);

  return (
    <group position={position} rotation={[-Math.PI / 2, 0, 0]}>
      {tiles.map((t, i) => (
        <mesh key={i} position={[t.pos[0], t.pos[2], 0]} receiveShadow>
          <planeGeometry args={[tileSize - 0.02, tileSize - 0.02]} />
          <meshStandardMaterial
            color={t.color}
            roughness={roughness}
            metalness={metalness}
          />
        </mesh>
      ))}
    </group>
  );
}

// Decorative column
function Column({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Base */}
      <mesh position={[0, 0.15, 0]} castShadow>
        <boxGeometry args={[0.4, 0.3, 0.4]} />
        <meshStandardMaterial color={0x3a3028} roughness={0.4} metalness={0.2} />
      </mesh>
      {/* Shaft */}
      <mesh position={[0, ROOM_HEIGHT / 2, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.14, ROOM_HEIGHT - 0.8, 16]} />
        <meshStandardMaterial color={0x352a20} roughness={0.35} metalness={0.25} />
      </mesh>
      {/* Capital */}
      <mesh position={[0, ROOM_HEIGHT - 0.35, 0]}>
        <boxGeometry args={[0.38, 0.3, 0.38]} />
        <meshStandardMaterial color={0x3a3028} roughness={0.4} metalness={0.2} />
      </mesh>
      {/* Gold ring */}
      <mesh position={[0, ROOM_HEIGHT - 0.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.14, 0.008, 8, 24]} />
        <meshStandardMaterial color={0xc9a96e} roughness={0.3} metalness={0.85} />
      </mesh>
    </group>
  );
}

// Chandelier for lobby
function Chandelier({ position }: { position: [number, number, number] }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.15) * 0.015;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Chain */}
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.005, 0.005, 1.2, 6]} />
        <meshStandardMaterial color={0xc9a96e} roughness={0.3} metalness={0.85} />
      </mesh>
      {/* Rings */}
      {[0.7, 0.5, 0.3].map((r, i) => (
        <mesh key={i} position={[0, -i * 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.018, 8, 48]} />
          <meshStandardMaterial
            color={0xc9a96e}
            roughness={0.25}
            metalness={0.9}
            emissive={0xc9a96e}
            emissiveIntensity={0.06}
          />
        </mesh>
      ))}
      {/* Lights */}
      {Array.from({ length: 8 }).map((_, i) => {
        const angle = (i / 8) * Math.PI * 2;
        return (
          <pointLight
            key={i}
            position={[Math.cos(angle) * 0.6, -0.1, Math.sin(angle) * 0.6]}
            intensity={1.0}
            distance={10}
            color={0xffddaa}
          />
        );
      })}
    </group>
  );
}

interface GalleryRoomProps {
  room: RoomConfig;
}

export default function GalleryRoom({ room }: GalleryRoomProps) {
  const theme = ROOM_THEMES[room.themeId];
  const [rx, , rz] = room.position;
  const books = getBooksByRoom(room.id);
  const RW = ROOM_WIDTH;
  const RH = ROOM_HEIGHT;
  const RD = ROOM_DEPTH;
  const CW = CORRIDOR_WIDTH;
  const CH = CORRIDOR_HEIGHT;

  const darkerFloor = useMemo(() => {
    const c = new THREE.Color(theme.floor);
    return c.multiplyScalar(0.7).getHex();
  }, [theme.floor]);

  const wallDefs = useMemo(() => {
    type WallDir = 'north' | 'south' | 'east' | 'west';
    const defs: {
      dir: WallDir;
      pos: [number, number, number];
      rot: [number, number, number];
      len: number;
    }[] = [
      { dir: 'north', pos: [rx, RH / 2, rz - RD / 2], rot: [0, 0, 0], len: RW },
      { dir: 'south', pos: [rx, RH / 2, rz + RD / 2], rot: [0, Math.PI, 0], len: RW },
      { dir: 'west', pos: [rx - RW / 2, RH / 2, rz], rot: [0, Math.PI / 2, 0], len: RD },
      { dir: 'east', pos: [rx + RW / 2, RH / 2, rz], rot: [0, -Math.PI / 2, 0], len: RD },
    ];
    return defs;
  }, [rx, rz, RW, RH, RD]);

  return (
    <group>
      {/* Floor with checker pattern */}
      <FloorTile
        position={[rx, 0.001, rz]}
        size={[RW, RD]}
        color1={theme.floor}
        color2={darkerFloor}
        roughness={theme.floorRoughness}
        metalness={theme.floorMetalness}
      />

      {/* Ceiling */}
      <mesh position={[rx, RH, rz]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[RW, RD]} />
        <meshStandardMaterial color={theme.ceiling} roughness={0.7} metalness={0} />
      </mesh>

      {/* Walls */}
      {wallDefs.map((w) => {
        const isOpen = room.openWalls.includes(w.dir);
        if (isOpen) {
          const sideWidth = (w.len - CW) / 2;
          const isXAxis = w.dir === 'east' || w.dir === 'west';
          return (
            <group key={w.dir}>
              {/* Left segment */}
              <WallPanel
                position={
                  isXAxis
                    ? [w.pos[0], w.pos[1], w.pos[2] - (w.len / 2 - sideWidth / 2)]
                    : [w.pos[0] - (w.len / 2 - sideWidth / 2), w.pos[1], w.pos[2]]
                }
                rotation={w.rot}
                size={[sideWidth, RH]}
                color={theme.wall}
              />
              {/* Right segment */}
              <WallPanel
                position={
                  isXAxis
                    ? [w.pos[0], w.pos[1], w.pos[2] + (w.len / 2 - sideWidth / 2)]
                    : [w.pos[0] + (w.len / 2 - sideWidth / 2), w.pos[1], w.pos[2]]
                }
                rotation={w.rot}
                size={[sideWidth, RH]}
                color={theme.wall}
              />
              {/* Top piece above doorway (only if corridor shorter than room) */}
              {RH > CH && (
                <WallPanel
                  position={[w.pos[0], CH + (RH - CH) / 2, w.pos[2]]}
                  rotation={w.rot}
                  size={[CW, RH - CH]}
                  color={theme.wall}
                />
              )}
            </group>
          );
        }
        return (
          <WallPanel
            key={w.dir}
            position={w.pos}
            rotation={w.rot}
            size={[w.len, RH]}
            color={theme.wall}
          />
        );
      })}

      {/* Corner columns (non-lobby rooms) */}
      {room.id !== 'lobby' && (
        <>
          <Column position={[rx - RW / 2 + 0.5, 0, rz - RD / 2 + 0.5]} />
          <Column position={[rx + RW / 2 - 0.5, 0, rz - RD / 2 + 0.5]} />
          <Column position={[rx - RW / 2 + 0.5, 0, rz + RD / 2 - 0.5]} />
          <Column position={[rx + RW / 2 - 0.5, 0, rz + RD / 2 - 0.5]} />
        </>
      )}

      {/* Room main light */}
      <pointLight
        position={[rx, RH - 0.5, rz]}
        intensity={4}
        distance={30}
        color={theme.light}
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
      />

      {/* Fill lights — 4 corners for even coverage */}
      <pointLight position={[rx - 5, 3, rz - 5]} intensity={1.2} distance={14} color={theme.light} />
      <pointLight position={[rx + 5, 3, rz + 5]} intensity={1.2} distance={14} color={theme.light} />
      <pointLight position={[rx - 5, 3, rz + 5]} intensity={0.8} distance={12} color={theme.light} />
      <pointLight position={[rx + 5, 3, rz - 4]} intensity={0.8} distance={12} color={theme.light} />

      {/* Chandelier (lobby only) */}
      {room.id === 'lobby' && <Chandelier position={[rx, RH, rz]} />}

      {/* Books on pedestals */}
      {books.map((book, i) => {
        const spacing = 4.2;
        const bx = rx + (i - (books.length - 1) / 2) * spacing;
        const bz = rz;
        return (
          <BookPedestal
            key={book.id}
            book={book}
            position={[bx, 0, bz]}
            roomTheme={theme}
            index={i}
          />
        );
      })}
    </group>
  );
}

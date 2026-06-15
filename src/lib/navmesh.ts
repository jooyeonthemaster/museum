// ════════════════════════════════════════════════════════════════
//  古書閣 — Navmesh: walkable space + zone detection (single source)
//  PlayerController·Minimap이 공유한다. 레이아웃을 바꿔도 여기만 고치면 무회귀.
// ════════════════════════════════════════════════════════════════
import {
  ROOM_WIDTH,
  ROOM_DEPTH,
  CORRIDOR_WIDTH,
  ROOM_OFFSET,
  ROTUNDA_RADIUS,
} from './constants';
import { rooms } from '@/data/rooms';

const RW = ROOM_WIDTH;
const RD = ROOM_DEPTH;
const CW = CORRIDOR_WIDTH;
const O = ROOM_OFFSET;
const R = ROTUNDA_RADIUS;

const PLAYER_RADIUS = 0.34;

// Themed rooms (exclude lobby — lobby is the rotunda circle)
const themedRooms = rooms.filter((r) => r.id !== 'lobby');

/** Is (x,z) inside the walkable union? margin shrinks each region by player radius. */
export function canWalk(x: number, z: number, margin = PLAYER_RADIUS): boolean {
  // Rotunda (circular hall)
  if (Math.hypot(x, z) < R - margin) return true;

  // Themed rooms (rectangles)
  for (const room of themedRooms) {
    const [rx, , rz] = room.position;
    if (Math.abs(x - rx) < RW / 2 - margin && Math.abs(z - rz) < RD / 2 - margin) {
      return true;
    }
  }

  // Corridors — thin bands from center toward each room
  const hw = CW / 2 - margin;
  // North (-z) and South (+z)
  if (Math.abs(x) < hw && Math.abs(z) < O) return true;
  // West (-x) and East (+x)
  if (Math.abs(z) < hw && Math.abs(x) < O) return true;

  return false;
}

/** Zone id for HUD/room detection. */
export function detectZone(x: number, z: number): string {
  for (const room of themedRooms) {
    const [rx, , rz] = room.position;
    if (Math.abs(x - rx) < RW / 2 && Math.abs(z - rz) < RD / 2) {
      return room.id;
    }
  }
  if (Math.hypot(x, z) < R) return 'lobby';
  return 'corridor';
}

/** Geometry export for the minimap (world-space footprints). */
export const navGeometry = {
  rotunda: { x: 0, z: 0, r: R },
  rooms: themedRooms.map((room) => ({
    id: room.id,
    x: room.position[0],
    z: room.position[2],
    w: RW,
    d: RD,
  })),
  corridors: [
    { axis: 'z' as const, from: -O, to: O, width: CW }, // N-S
    { axis: 'x' as const, from: -O, to: O, width: CW }, // W-E
  ],
  extent: O + RD / 2, // half-size of the whole complex
};

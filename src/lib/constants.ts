// ════════════════════════════════════════════════════════════════
//  古書閣 — Core constants, palette, layout
//  무드: 전통 한옥 보고(寶庫) + 시네마틱 박물관 조명
// ════════════════════════════════════════════════════════════════

// ── Gallery Dimensions ──
export const ROOM_WIDTH = 18;
export const ROOM_HEIGHT = 6.5;
export const ROOM_DEPTH = 18;
export const CORRIDOR_WIDTH = 5;
export const CORRIDOR_HEIGHT = 5.2;

// Distance from origin to each themed room center (along its axis)
export const ROOM_OFFSET = 26;

// ── Central Rotunda (grand domed lobby) ──
export const ROTUNDA_RADIUS = 11;     // walkable circular hall radius
export const ROTUNDA_WALL_H = 7.5;    // cylinder wall height before dome springs
export const ROTUNDA_DOME_H = 7.0;    // dome rise above the wall
export const ROTUNDA_OCULUS_R = 2.4;  // 천창(oculus) radius — central light shaft
export const ROTUNDA_SEGMENTS = 8;    // octagonal bays

// ── Camera ──
export const CAMERA_FOV = 55;
export const CAMERA_NEAR = 0.1;
export const CAMERA_FAR = 200;
export const PLAYER_HEIGHT = 1.65;
export const PLAYER_SPEED = 4.6;
export const PLAYER_SPRINT_SPEED = 7.2;
export const MOUSE_SENSITIVITY = 0.0022;

// ── Auction ──
export const MIN_BID_INCREMENT = 1_000_000_000; // 10억원
export const AUCTION_DURATION_HOURS = 72;

// ════════════════════════════════════════════════════════════════
//  PALETTE — single source of truth. 하드코딩 금지, 반드시 import.
// ════════════════════════════════════════════════════════════════
export const PALETTE = {
  ink: 0x15100b,
  woodDark: 0x2e2016,
  woodMid: 0x5a3f28,
  woodLight: 0x7d5a38,
  brass: 0xc9a96e,
  brassBright: 0xe8c878,
  brassDeep: 0x9a7c44,
  hanji: 0xefe4cf,
  hanjiDim: 0xd9cba8,
  lacquer: 0x8c2f23,
  // 단청 (dancheong)
  dcRed: 0xb23a2e,
  dcTeal: 0x2e7d6b,
  dcGold: 0xd9a441,
  dcNavy: 0x2d4a7a,
  dcGreen: 0x8fae8f,
  // light
  lightWarm: 0xffe6c0,
  lightLantern: 0xffcf8a,
  stone: 0x6b6258,
} as const;

// String helpers for CSS/UI usage
export const CSS = {
  gold: '#c9a96e',
  goldBright: '#e8c878',
  parchment: '#efe4cf',
  ink: '#15100b',
  darkBg: '#0a0705',
  lacquer: '#8c2f23',
} as const;

// ── Colors (legacy alias kept for compatibility) ──
export const COLORS = {
  gold: '#c9a96e',
  goldHex: 0xc9a96e,
  darkBg: '#0a0705',
  warmWhite: '#ffe6c0',
  parchment: '#efe4cf',
} as const;

// ════════════════════════════════════════════════════════════════
//  Room themes — enriched. wall/floor/ceiling/accent + material params.
// ════════════════════════════════════════════════════════════════
export const ROOM_THEMES = {
  lobby: {
    wall: 0x4a3a2a,
    floor: 0x33291f,
    ceiling: 0x3a3026,
    accent: 0xc9a96e,
    light: 0xffe6c0,
    floorRoughness: 0.18,
    floorMetalness: 0.2,
    dancheong: 0xd9a441,
    fabric: 0x8c2f23,
  },
  printing: {
    wall: 0x5a322c,
    floor: 0x2e1c18,
    ceiling: 0x4a2824,
    accent: 0xe0785a,
    light: 0xffd2b0,
    floorRoughness: 0.24,
    floorMetalness: 0.16,
    dancheong: 0xb23a2e,
    fabric: 0x7a2418,
  },
  royal: {
    wall: 0x32384f,
    floor: 0x1c1e2a,
    ceiling: 0x282d42,
    accent: 0x9ab0dc,
    light: 0xd2e0ff,
    floorRoughness: 0.16,
    floorMetalness: 0.26,
    dancheong: 0x2d4a7a,
    fabric: 0x223a6a,
  },
  thought: {
    wall: 0x35492f,
    floor: 0x1b271a,
    ceiling: 0x2a3a26,
    accent: 0x8fbf7f,
    light: 0xcdeec0,
    floorRoughness: 0.2,
    floorMetalness: 0.16,
    dancheong: 0x2e7d6b,
    fabric: 0x2a5236,
  },
  science: {
    wall: 0x55452a,
    floor: 0x2a2212,
    ceiling: 0x453826,
    accent: 0xd9b25a,
    light: 0xffeec0,
    floorRoughness: 0.22,
    floorMetalness: 0.18,
    dancheong: 0xd9a441,
    fabric: 0x6a4f1e,
  },
} as const;

export type RoomThemeId = keyof typeof ROOM_THEMES;

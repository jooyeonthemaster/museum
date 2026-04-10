// ── Gallery Dimensions ──
export const ROOM_WIDTH = 16;
export const ROOM_HEIGHT = 6;
export const ROOM_DEPTH = 16;
export const CORRIDOR_WIDTH = 4.5;
export const CORRIDOR_HEIGHT = 6;

// ── Camera ──
export const CAMERA_FOV = 55;
export const CAMERA_NEAR = 0.1;
export const CAMERA_FAR = 150;
export const PLAYER_HEIGHT = 1.7;
export const PLAYER_SPEED = 4.5;
export const PLAYER_SPRINT_SPEED = 7;
export const MOUSE_SENSITIVITY = 0.002;

// ── Auction ──
export const MIN_BID_INCREMENT = 1_000_000_000; // 10억원
export const AUCTION_DURATION_HOURS = 72;

// ── Colors ──
export const COLORS = {
  gold: '#c9a96e',
  goldHex: 0xc9a96e,
  darkBg: '#080604',
  warmWhite: '#ffe4c4',
  parchment: '#d8cca8',
} as const;

// ── Room Themes ──
export const ROOM_THEMES = {
  lobby: {
    wall: 0x5a4a3a,
    floor: 0x2e2822,
    ceiling: 0x4a4038,
    accent: 0xc9a96e,
    light: 0xffe4b5,
    floorRoughness: 0.15,
    floorMetalness: 0.3,
  },
  printing: {
    wall: 0x6a3838,
    floor: 0x2e1c1c,
    ceiling: 0x5a3030,
    accent: 0xe8735a,
    light: 0xffccaa,
    floorRoughness: 0.2,
    floorMetalness: 0.25,
  },
  royal: {
    wall: 0x384060,
    floor: 0x1c1c2e,
    ceiling: 0x303050,
    accent: 0x7b9bd4,
    light: 0xc8d8ff,
    floorRoughness: 0.12,
    floorMetalness: 0.35,
  },
  thought: {
    wall: 0x385838,
    floor: 0x1c2e1c,
    ceiling: 0x304a30,
    accent: 0x7bc47b,
    light: 0xbbffbb,
    floorRoughness: 0.18,
    floorMetalness: 0.2,
  },
  science: {
    wall: 0x5a4828,
    floor: 0x2e2610,
    ceiling: 0x4a3e28,
    accent: 0xd4a84b,
    light: 0xffeebb,
    floorRoughness: 0.2,
    floorMetalness: 0.25,
  },
} as const;

export type RoomThemeId = keyof typeof ROOM_THEMES;

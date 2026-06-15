import { ROOM_THEMES, type RoomThemeId, ROOM_OFFSET } from '@/lib/constants';

export interface RoomConfig {
  id: string;
  themeId: RoomThemeId;
  ko: string;
  en: string;
  subtitle: string;
  position: [x: number, y: number, z: number];
  bookIds: string[];
  connectedTo: string[];
  openWalls: ('north' | 'south' | 'east' | 'west')[];
  /** 방 고유 세트피스 — 팬아웃 에이전트가 방 분위기를 차별화하는 데 사용 */
  setPieces?: string[];
}

const O = ROOM_OFFSET;

export const rooms: RoomConfig[] = [
  {
    id: 'lobby',
    themeId: 'lobby',
    ko: '중앙 로비',
    en: 'GRAND ROTUNDA',
    subtitle: '古書閣에 오신 것을 환영합니다',
    position: [0, 0, 0],
    bookIds: [],
    connectedTo: ['printing', 'royal', 'thought', 'science'],
    openWalls: ['north', 'south', 'east', 'west'],
    setPieces: ['dome', 'oculus-shaft', 'central-plaque', 'reception-desk', 'floor-medallion'],
  },
  {
    id: 'printing',
    themeId: 'printing',
    ko: '인쇄의 기원',
    en: 'ORIGINS OF PRINTING',
    subtitle: '인류 인쇄 문화의 여명',
    position: [0, 0, -O],
    bookIds: ['mugujeonggwang', 'jikji', 'worin'],
    connectedTo: ['lobby'],
    openWalls: ['south'],
    setPieces: ['woodblock-rack', 'movable-type-tray', 'ink-stones', 'hanging-scrolls'],
  },
  {
    id: 'royal',
    themeId: 'royal',
    ko: '왕실 기록',
    en: 'ROYAL ARCHIVES',
    subtitle: '472년 조선 왕조의 기억',
    position: [-O, 0, 0],
    bookIds: ['sillok', 'seungjeongwon', 'uigwe'],
    connectedTo: ['lobby'],
    openWalls: ['east'],
    setPieces: ['archive-cabinets', 'royal-banner', 'lacquer-chests', 'throne-dais'],
  },
  {
    id: 'thought',
    themeId: 'thought',
    ko: '사상과 언어',
    en: 'THOUGHT & LANGUAGE',
    subtitle: '문자와 정신의 유산',
    position: [O, 0, 0],
    bookIds: ['hunminjeongeum', 'samgukyusa', 'yongbi'],
    connectedTo: ['lobby'],
    openWalls: ['west'],
    setPieces: ['hangeul-wall', 'scholar-desk', 'calligraphy-banners', 'bamboo-grove'],
  },
  {
    id: 'science',
    themeId: 'science',
    ko: '의학과 과학',
    en: 'MEDICINE & SCIENCE',
    subtitle: '지식의 체계화',
    position: [0, 0, O],
    bookIds: ['dongeuibogam', 'hyangyak', 'cheonsang'],
    connectedTo: ['lobby'],
    openWalls: ['north'],
    setPieces: ['celestial-globe', 'herb-cabinet', 'sundial', 'star-chart-wall'],
  },
];

export function getRoomById(id: string): RoomConfig | undefined {
  return rooms.find((r) => r.id === id);
}

export function getRoomTheme(roomId: string) {
  const room = getRoomById(roomId);
  if (!room) return ROOM_THEMES.lobby;
  return ROOM_THEMES[room.themeId];
}

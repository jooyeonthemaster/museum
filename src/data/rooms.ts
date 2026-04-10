import { ROOM_THEMES, type RoomThemeId } from '@/lib/constants';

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
}

export const rooms: RoomConfig[] = [
  {
    id: 'lobby',
    themeId: 'lobby',
    ko: '중앙 로비',
    en: 'CENTRAL LOBBY',
    subtitle: '古書閣에 오신 것을 환영합니다',
    position: [0, 0, 0],
    bookIds: [],
    connectedTo: ['printing', 'royal', 'thought', 'science'],
    openWalls: ['north', 'south', 'east', 'west'],
  },
  {
    id: 'printing',
    themeId: 'printing',
    ko: '인쇄의 기원',
    en: 'ORIGINS OF PRINTING',
    subtitle: '인류 인쇄 문화의 여명',
    position: [0, 0, -22],
    bookIds: ['mugujeonggwang', 'jikji', 'worin'],
    connectedTo: ['lobby'],
    openWalls: ['south'],
  },
  {
    id: 'royal',
    themeId: 'royal',
    ko: '왕실 기록',
    en: 'ROYAL ARCHIVES',
    subtitle: '472년 조선 왕조의 기억',
    position: [-22, 0, 0],
    bookIds: ['sillok', 'seungjeongwon', 'uigwe'],
    connectedTo: ['lobby'],
    openWalls: ['east'],
  },
  {
    id: 'thought',
    themeId: 'thought',
    ko: '사상과 언어',
    en: 'THOUGHT & LANGUAGE',
    subtitle: '문자와 정신의 유산',
    position: [22, 0, 0],
    bookIds: ['hunminjeongeum', 'samgukyusa', 'yongbi'],
    connectedTo: ['lobby'],
    openWalls: ['west'],
  },
  {
    id: 'science',
    themeId: 'science',
    ko: '의학과 과학',
    en: 'MEDICINE & SCIENCE',
    subtitle: '지식의 체계화',
    position: [0, 0, 22],
    bookIds: ['dongeuibogam', 'hyangyak', 'cheonsang'],
    connectedTo: ['lobby'],
    openWalls: ['north'],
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

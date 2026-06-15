'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — RoomSetPieces dispatcher (frozen)
//  방 id별 고유 세트피스 컴포넌트를 분기. 각 세트는 자기 파일에서 완성(격리).
// ════════════════════════════════════════════════════════════════
import { ROOM_THEMES } from '@/lib/constants';
import type { RoomConfig } from '@/data/rooms';
import PrintingSet from '../sets/PrintingSet';
import RoyalSet from '../sets/RoyalSet';
import ThoughtSet from '../sets/ThoughtSet';
import ScienceSet from '../sets/ScienceSet';

type ThemeValue = (typeof ROOM_THEMES)[keyof typeof ROOM_THEMES];

export default function RoomSetPieces({ room, theme }: { room: RoomConfig; theme: ThemeValue }) {
  switch (room.id) {
    case 'printing': return <PrintingSet room={room} theme={theme} />;
    case 'royal': return <RoyalSet room={room} theme={theme} />;
    case 'thought': return <ThoughtSet room={room} theme={theme} />;
    case 'science': return <ScienceSet room={room} theme={theme} />;
    default: return null;
  }
}

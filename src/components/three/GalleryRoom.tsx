'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — GalleryRoom: RoomShell(건축) + ArtifactPedestal(유물) 조립
//  방 방향(facing)·받침대 배치를 자동 계산. 방 고유 세트피스는 팬아웃이 추가.
// ════════════════════════════════════════════════════════════════
import { ROOM_THEMES } from '@/lib/constants';
import RoomShell from './arch/RoomShell';
import RoomSetPieces from './arch/RoomSetPieces';
import ArtifactPedestal from './books/ArtifactPedestal';
import Static from './Static';
import { getBooksByRoom } from '@/data/books';
import type { RoomConfig } from '@/data/rooms';

export default function GalleryRoom({ room }: { room: RoomConfig }) {
  const theme = ROOM_THEMES[room.themeId];
  const [rx, , rz] = room.position;
  const books = getBooksByRoom(room.id);

  // facing = unit dir toward origin (the entrance / viewer side)
  const mag = Math.hypot(rx, rz) || 1;
  const facing: [number, number] = [-rx / mag, -rz / mag];
  // pedestals spread perpendicular to facing
  const spread: [number, number] = Math.abs(facing[1]) > Math.abs(facing[0]) ? [1, 0] : [0, 1];
  const spacing = 4.6;
  const back = 1.6; // nudge toward far wall, clear the entrance

  return (
    <group>
      {/* Architecture + set pieces never move → freeze their matrices (huge
          CPU win). Pedestals stay dynamic (artifacts bob/rotate). */}
      <Static>
        <RoomShell room={room} theme={theme} />
        <RoomSetPieces room={room} theme={theme} />
      </Static>
      {books.map((book, i) => {
        const s = (i - (books.length - 1) / 2) * spacing;
        const bx = rx + spread[0] * s - facing[0] * back;
        const bz = rz + spread[1] * s - facing[1] * back;
        return (
          <ArtifactPedestal
            key={book.id}
            book={book}
            position={[bx, 0, bz]}
            roomTheme={theme}
            index={i}
            facing={facing}
          />
        );
      })}
    </group>
  );
}

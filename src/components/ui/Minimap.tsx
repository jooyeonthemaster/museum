'use client';

import { useRef, useEffect, useCallback } from 'react';
import { useGalleryStore } from '@/stores/galleryStore';
import { rooms } from '@/data/rooms';
import { ROOM_WIDTH, ROOM_DEPTH, CORRIDOR_WIDTH } from '@/lib/constants';

const MAP_W = 180;
const MAP_H = 145;
const SCALE = 2.8;

const ROOM_COLORS: Record<string, string> = {
  lobby: '#c9a96e',
  printing: '#e8735a',
  royal: '#7b9bd4',
  thought: '#7bc47b',
  science: '#d4a84b',
};

export default function Minimap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const currentRoom = useGalleryStore((s) => s.currentRoom);
  const playerPosition = useGalleryStore((s) => s.playerPosition);
  const playerRotation = useGalleryStore((s) => s.playerRotation);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, MAP_W, MAP_H);

    const ox = MAP_W / 2;
    const oy = MAP_H / 2;
    const T = (v: number) => ox + v / SCALE;
    const Z = (v: number) => oy + v / SCALE;
    const RW = ROOM_WIDTH;
    const RD = ROOM_DEPTH;
    const CW = CORRIDOR_WIDTH;

    // Rooms
    rooms.forEach((r) => {
      const [rx, , rz] = r.position;
      const color = ROOM_COLORS[r.id] || '#888';
      const isActive = r.id === currentRoom;

      ctx.fillStyle = color + (isActive ? '30' : '15');
      ctx.strokeStyle = color + (isActive ? '88' : '40');
      ctx.lineWidth = isActive ? 1.5 : 0.5;
      ctx.fillRect(T(rx - RW / 2), Z(rz - RD / 2), RW / SCALE, RD / SCALE);
      ctx.strokeRect(T(rx - RW / 2), Z(rz - RD / 2), RW / SCALE, RD / SCALE);

      // Room label
      if (isActive) {
        ctx.fillStyle = color + 'cc';
        ctx.font = '7px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(r.ko, T(rx), Z(rz) + 3);
      }
    });

    // Corridors
    ctx.fillStyle = '#ffffff0d';
    ctx.fillRect(T(-CW / 2), Z(-RD / 2), CW / SCALE, (22 - RD) / SCALE);
    ctx.fillRect(T(-CW / 2), Z(RD / 2), CW / SCALE, (22 - RD) / SCALE);
    ctx.fillRect(T(-RW / 2 - (22 - RW)), Z(-CW / 2), (22 - RW) / SCALE, CW / SCALE);
    ctx.fillRect(T(RW / 2), Z(-CW / 2), (22 - RW) / SCALE, CW / SCALE);

    // Player
    const ppx = T(playerPosition[0]);
    const ppz = Z(playerPosition[2]);

    // Direction line
    ctx.beginPath();
    ctx.moveTo(ppx, ppz);
    ctx.lineTo(
      ppx + Math.sin(playerRotation) * 9,
      ppz - Math.cos(playerRotation) * 9
    );
    ctx.strokeStyle = '#c9a96e88';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Player dot
    ctx.beginPath();
    ctx.arc(ppx, ppz, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#c9a96e';
    ctx.fill();
    ctx.strokeStyle = '#c9a96eaa';
    ctx.lineWidth = 1;
    ctx.stroke();
  }, [currentRoom, playerPosition, playerRotation]);

  useEffect(() => {
    let raf: number;
    const loop = () => {
      draw();
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [draw]);

  return (
    <div
      className="fixed z-50 rounded-sm overflow-hidden
        bottom-4 left-4
        max-sm:top-2 max-sm:right-2 max-sm:bottom-auto max-sm:left-auto max-sm:scale-75 max-sm:origin-top-right"
      style={{
        width: MAP_W,
        height: MAP_H,
        background: 'rgba(10, 8, 6, 0.88)',
        border: '1px solid rgba(201, 169, 110, 0.12)',
        boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
      }}
    >
      <canvas ref={canvasRef} width={MAP_W} height={MAP_H} />
    </div>
  );
}

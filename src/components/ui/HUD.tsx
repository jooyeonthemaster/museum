'use client';

import { useEffect, useState } from 'react';
import { useGalleryStore } from '@/stores/galleryStore';
import { useAuctionStore } from '@/stores/auctionStore';
import { getRoomById } from '@/data/rooms';

export default function HUD() {
  const currentRoom = useGalleryStore((s) => s.currentRoom);
  const isPointerLocked = useGalleryStore((s) => s.isPointerLocked);
  const isPanelOpen = useAuctionStore((s) => s.isPanelOpen);
  const [showHint, setShowHint] = useState(true);
  const [zoneAnim, setZoneAnim] = useState(false);

  const room = getRoomById(currentRoom);

  // Fade out hint after 6 seconds
  useEffect(() => {
    const t = setTimeout(() => setShowHint(false), 6000);
    return () => clearTimeout(t);
  }, []);

  // Zone transition animation
  useEffect(() => {
    setZoneAnim(true);
    const t = setTimeout(() => setZoneAnim(false), 600);
    return () => clearTimeout(t);
  }, [currentRoom]);

  return (
    <>
      {/* Title watermark */}
      <div className="fixed top-5 left-7 z-50 pointer-events-none select-none">
        <h1
          className="text-[0.9rem] font-light tracking-[0.4em]"
          style={{
            fontFamily: "'Cormorant Garamond', serif",
            color: 'rgba(201, 169, 110, 0.4)',
          }}
        >
          古書閣
        </h1>
      </div>

      {/* Zone label */}
      {room && (
        <div
          className={`fixed top-5 left-1/2 -translate-x-1/2 z-50 pointer-events-none text-center transition-opacity duration-500 ${
            zoneAnim ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div
            className="text-[1.15rem] font-semibold tracking-[0.15em]"
            style={{
              fontFamily: "'Noto Serif KR', serif",
              color: '#c9a96e',
            }}
          >
            {room.ko}
          </div>
          <div
            className="text-[0.55rem] tracking-[0.3em] mt-0.5"
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              color: '#a89478',
            }}
          >
            {room.en}
          </div>
          {room.subtitle && (
            <div
              className="text-[0.6rem] mt-2 tracking-[0.08em]"
              style={{ color: '#9a8b75' }}
            >
              {room.subtitle}
            </div>
          )}
        </div>
      )}

      {/* Crosshair */}
      {isPointerLocked && !isPanelOpen && (
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none opacity-30">
          <div className="relative w-4 h-4">
            <div className="absolute left-1/2 top-0 w-[1px] h-full -translate-x-1/2 bg-[#c9a96e]" />
            <div className="absolute top-1/2 left-0 h-[1px] w-full -translate-y-1/2 bg-[#c9a96e]" />
          </div>
        </div>
      )}

      {/* Controls hint */}
      {showHint && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-50 text-center transition-opacity duration-1000
            bottom-6 sm:bottom-6 max-sm:top-[90%]"
          style={{ color: '#9a8b75' }}
        >
          <p className="text-[0.7rem] tracking-[0.12em] hidden sm:block">
            드래그하여 둘러보기 · WASD 이동 · 고서를 클릭하여 상세보기
          </p>
          <p className="text-[0.75rem] tracking-[0.08em] block sm:hidden">
            조이스틱으로 이동 · 화면 드래그로 둘러보기
          </p>
        </div>
      )}
    </>
  );
}

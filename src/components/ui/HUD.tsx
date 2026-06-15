'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — HUD (heads-up display) overlay
//  좌상단 古書閣 워터마크 · 방 라벨 전환 페이드 · 중앙 십자선(드래그 중)
//  · 하단 컨트롤 힌트 · 인스펙트(유물 감상) 힌트. 한지/금 톤.
//  비상호작용: pointer-events:none. 팔레트 단일 출처(CSS)에서만 색 인용.
// ════════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { useGalleryStore } from '@/stores/galleryStore';
import { useAuctionStore } from '@/stores/auctionStore';
import { getRoomById } from '@/data/rooms';
import { CSS } from '@/lib/constants';

const SERIF_KR = "'Noto Serif KR', serif";
const SERIF_EN = "'Cormorant Garamond', serif";

export default function HUD() {
  const currentRoom = useGalleryStore((s) => s.currentRoom);
  const isPointerLocked = useGalleryStore((s) => s.isPointerLocked);
  const isPanelOpen = useAuctionStore((s) => s.isPanelOpen);
  const inspecting = useAuctionStore((s) => s.inspecting);

  const [showHint, setShowHint] = useState(true);
  const [zoneAnim, setZoneAnim] = useState(false);
  // The zone label is a transient "you entered X" toast — it fades out a few
  // seconds after each room change so it never permanently overlaps the 3D
  // 古書閣 signboard (a real collision, worst on short landscape viewports).
  // The persistent current-room indicator lives in the minimap instead.
  const [zoneVisible, setZoneVisible] = useState(true);

  const room = getRoomById(currentRoom);

  // Fade out the controls hint after 6 seconds (preserved behavior)
  useEffect(() => {
    const t = setTimeout(() => setShowHint(false), 6000);
    return () => clearTimeout(t);
  }, []);

  // Zone transition: brief slide-in on room change, then auto-fade after ~4.2s.
  useEffect(() => {
    setZoneAnim(true);
    setZoneVisible(true);
    const a = setTimeout(() => setZoneAnim(false), 600);
    const v = setTimeout(() => setZoneVisible(false), 4200);
    return () => {
      clearTimeout(a);
      clearTimeout(v);
    };
  }, [currentRoom]);

  // The crosshair shows while freely looking around (pointer locked / dragging),
  // never while a detail panel is open or a cinematic inspect is running.
  const showCrosshair = isPointerLocked && !isPanelOpen && !inspecting;

  return (
    <>
      {/* ── 古書閣 watermark (top-left) ────────────────────────── */}
      {/* Desktop unchanged (1.25rem / 1.75rem). On mobile, honor the
          notch/safe-area and pull in slightly so it never clips. */}
      <div
        className="fixed z-50 pointer-events-none select-none"
        style={{
          top: 'calc(1.25rem + env(safe-area-inset-top, 0px))',
          left: 'max(1rem, calc(1.75rem + env(safe-area-inset-left, 0px)))',
        }}
      >
        <div className="flex items-center gap-2.5">
          {/* brass seal tick */}
          <span
            aria-hidden
            className="block h-3 w-[1.5px]"
            style={{
              background: `linear-gradient(to bottom, ${CSS.goldBright}66, ${CSS.gold}11)`,
            }}
          />
          <div className="leading-none">
            <h1
              className="text-[0.95rem] font-light tracking-[0.42em]"
              style={{ fontFamily: SERIF_KR, color: 'rgba(201, 169, 110, 0.46)' }}
            >
              古書閣
            </h1>
            <p
              className="mt-1 text-[0.42rem] tracking-[0.52em] uppercase"
              style={{ fontFamily: SERIF_EN, color: 'rgba(216, 203, 168, 0.3)' }}
            >
              Goseorak
            </p>
          </div>
        </div>
      </div>

      {/* ── Zone label (top-center, fades on room change) ──────── */}
      {/* Desktop layout unchanged. On small screens cap the width and
          respect the top safe-area so the room name never clips. */}
      {room && (
        <div
          className={`fixed left-1/2 -translate-x-1/2 z-50 pointer-events-none text-center transition-all duration-500 ${
            zoneAnim || !zoneVisible ? 'opacity-0 -translate-y-1.5' : 'opacity-100 translate-y-0'
          }`}
          style={{
            top: 'calc(1.25rem + env(safe-area-inset-top, 0px))',
            maxWidth: 'min(86vw, 30rem)',
            paddingInline: '0.5rem',
          }}
        >
          {/* top hairline */}
          <div
            aria-hidden
            className="mx-auto mb-2 h-px w-14"
            style={{
              background: `linear-gradient(to right, transparent, ${CSS.gold}99, transparent)`,
            }}
          />
          <div
            className="font-semibold tracking-[0.15em]"
            style={{
              // Desktop resolves to 1.15rem (vw term wins only on narrow screens).
              fontSize: 'clamp(0.95rem, 3.6vw, 1.15rem)',
              fontFamily: SERIF_KR,
              color: CSS.gold,
              textShadow: '0 1px 10px rgba(0,0,0,0.55)',
            }}
          >
            {room.ko}
          </div>
          <div
            className="mt-0.5 text-[0.55rem] tracking-[0.34em] uppercase"
            style={{ fontFamily: SERIF_EN, color: 'rgba(216, 203, 168, 0.62)' }}
          >
            {room.en}
          </div>
          {room.subtitle && (
            <div
              className="mt-2 text-[0.6rem] tracking-[0.08em]"
              style={{ fontFamily: SERIF_KR, color: 'rgba(216, 203, 168, 0.46)' }}
            >
              {room.subtitle}
            </div>
          )}
        </div>
      )}

      {/* ── Crosshair / reticle (while looking around) ─────────── */}
      {showCrosshair && (
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 pointer-events-none">
          <div className="relative h-5 w-5 opacity-35">
            {/* four ticks leaving a gap around the center dot */}
            <span
              className="absolute left-1/2 top-0 h-1.5 w-px -translate-x-1/2"
              style={{ backgroundColor: CSS.gold }}
            />
            <span
              className="absolute bottom-0 left-1/2 h-1.5 w-px -translate-x-1/2"
              style={{ backgroundColor: CSS.gold }}
            />
            <span
              className="absolute left-0 top-1/2 h-px w-1.5 -translate-y-1/2"
              style={{ backgroundColor: CSS.gold }}
            />
            <span
              className="absolute right-0 top-1/2 h-px w-1.5 -translate-y-1/2"
              style={{ backgroundColor: CSS.gold }}
            />
            {/* center dot */}
            <span
              className="absolute left-1/2 top-1/2 h-[2px] w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{ backgroundColor: CSS.goldBright }}
            />
          </div>
        </div>
      )}

      {/* ── Inspect hint (유물 감상 중) ─────────────────────────── */}
      {/* Desktop pinned at bottom-8 (unchanged). On mobile it lifts above the
          virtual joystick / look-hint band so the two never overlap. */}
      {inspecting && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-50 pointer-events-none text-center
            transition-opacity duration-500 px-3 max-w-[92vw]
            sm:bottom-8 max-sm:bottom-[calc(11.5rem+env(safe-area-inset-bottom))]"
        >
          <div
            className="inline-flex items-center gap-3 rounded-full px-5 py-1.5"
            style={{
              fontFamily: SERIF_KR,
              color: CSS.parchment,
              background: 'rgba(12, 8, 5, 0.42)',
              border: `1px solid ${CSS.gold}40`,
              boxShadow: '0 6px 24px rgba(0,0,0,0.45)',
              backdropFilter: 'blur(3px)',
            }}
          >
            <span className="text-[0.72rem] tracking-[0.16em]">유물 감상 중</span>
            <span
              aria-hidden
              className="h-3 w-px"
              style={{ backgroundColor: `${CSS.gold}66` }}
            />
            <span className="text-[0.66rem] tracking-[0.1em]" style={{ color: CSS.gold }}>
              <kbd
                className="rounded px-1.5 py-0.5 text-[0.6rem] font-semibold not-italic"
                style={{
                  fontFamily: SERIF_EN,
                  letterSpacing: '0.1em',
                  color: CSS.goldBright,
                  border: `1px solid ${CSS.gold}55`,
                }}
              >
                ESC
              </kbd>{' '}
              로 나가기
            </span>
          </div>
        </div>
      )}

      {/* ── Controls hint (auto-fades; hidden while inspecting) ── */}
      {/* Desktop sits at bottom-6 (unchanged). On mobile the bottom band is
          owned by the joystick (left) + look-hint (right), so the mobile hint
          moves to the upper-center, tucked just under the zone label, and is
          width-clamped so it never clips on narrow screens. */}
      {showHint && !inspecting && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-50 pointer-events-none text-center
            transition-opacity duration-1000 px-3 max-w-[92vw]
            sm:bottom-6 max-sm:top-[calc(5.5rem+env(safe-area-inset-top))]"
          style={{ fontFamily: SERIF_KR, color: 'rgba(216, 203, 168, 0.55)' }}
        >
          <p className="hidden text-[0.7rem] tracking-[0.12em] sm:block">
            드래그하여 둘러보기
            <span className="mx-2 opacity-40">·</span>
            WASD 이동
            <span className="mx-2 opacity-40">·</span>
            고서를 클릭하여 상세보기
          </p>
          <p
            className="block sm:hidden tracking-[0.08em]"
            style={{ fontSize: 'clamp(0.66rem, 3.4vw, 0.75rem)' }}
          >
            조이스틱으로 이동 · 화면 드래그로 둘러보기
          </p>
        </div>
      )}
    </>
  );
}

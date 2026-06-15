'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import { inputState } from '@/lib/inputState';

const JOYSTICK_SIZE = 130;
const KNOB_SIZE = 54;
const DEAD_ZONE = 0.15;
// Slightly calmer than the old 0.007 so the view doesn't whip on a flick.
const LOOK_SENSITIVITY = 0.0055;
// A touch that travels less than this (CSS px, total displacement from its
// start) is treated as a *tap* → no look rotation is applied and the touch is
// left to propagate to the canvas so R3F can raycast/select the artifact.
// Past this it's a *drag* and look deltas accumulate from that point on
// (pre-threshold travel is not replayed, so the camera never jerks).
const TAP_SLOP = 9;

// ── 古書閣 palette (CSS strings; mirrors lib/constants PALETTE) ──
// brass #c9a96e · brassBright #e8c878 · brassDeep #9a7c44 · ink #15100b · hanji #efe4cf
const C = {
  brass: '201, 169, 110',
  brassBright: '232, 200, 120',
  brassDeep: '154, 124, 68',
  ink: '21, 16, 11',
  hanji: '239, 228, 207',
} as const;

export default function MobileControls() {
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [active, setActive] = useState(false);
  const joystickRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const touchIdMove = useRef<number | null>(null);
  const touchIdLook = useRef<number | null>(null);
  const joystickCenter = useRef({ x: 0, y: 0 });
  const lastLookPos = useRef({ x: 0, y: 0 });
  // Where the current look touch began + whether it has crossed TAP_SLOP.
  // Until it becomes a drag we suppress look deltas so taps stay taps.
  const lookStartPos = useRef({ x: 0, y: 0 });
  const lookIsDrag = useRef(false);

  // Detect any touch-capable device (phones + tablets)
  useEffect(() => {
    const check = () => {
      const touch =
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.matchMedia('(pointer: coarse)').matches;
      setIsTouchDevice(touch);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const updateKnob = useCallback((cx: number, cy: number) => {
    const dx = cx - joystickCenter.current.x;
    const dy = cy - joystickCenter.current.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const maxDist = JOYSTICK_SIZE / 2 - KNOB_SIZE / 4;
    const clamped = Math.min(dist, maxDist);
    const angle = Math.atan2(dy, dx);

    const knobX = Math.cos(angle) * clamped;
    const knobY = Math.sin(angle) * clamped;

    if (knobRef.current) {
      knobRef.current.style.transform = `translate(${knobX}px, ${knobY}px)`;
    }

    // Deadzone on vector magnitude, not per-axis
    const normDist = clamped / maxDist;
    if (normDist < DEAD_ZONE) {
      inputState.moveX = 0;
      inputState.moveZ = 0;
    } else {
      const scale = (normDist - DEAD_ZONE) / (1 - DEAD_ZONE);
      inputState.moveX = Math.cos(angle) * scale;
      inputState.moveZ = Math.sin(angle) * scale;
    }
  }, []);

  const resetJoystick = useCallback(() => {
    touchIdMove.current = null;
    inputState.moveX = 0;
    inputState.moveZ = 0;
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate(0px, 0px)';
    }
    setActive(false);
  }, []);

  // Joystick start
  const onJoystickStart = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (touchIdMove.current !== null) return;
      const touch = e.changedTouches[0];
      touchIdMove.current = touch.identifier;

      const rect = joystickRef.current!.getBoundingClientRect();
      joystickCenter.current = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
      setActive(true);
      updateKnob(touch.clientX, touch.clientY);
    },
    [updateKnob],
  );

  // Global touch handling for both joystick movement and look
  useEffect(() => {
    if (!isTouchDevice) return;

    const isInJoystickZone = (x: number) => x < window.innerWidth * 0.35;

    const onTouchStart = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        // Skip if this touch is the joystick touch
        if (t.identifier === touchIdMove.current) continue;
        // Skip if already tracking a look touch
        if (touchIdLook.current !== null) continue;
        // Only start look if NOT in joystick zone (left 35%)
        if (isInJoystickZone(t.clientX)) continue;

        touchIdLook.current = t.identifier;
        lastLookPos.current = { x: t.clientX, y: t.clientY };
        lookStartPos.current = { x: t.clientX, y: t.clientY };
        lookIsDrag.current = false;
        // Do NOT preventDefault here: a sub-slop tap must reach the canvas so
        // R3F's pointer/click can raycast and select the artifact.
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];

        if (t.identifier === touchIdMove.current) {
          updateKnob(t.clientX, t.clientY);
        }

        if (t.identifier === touchIdLook.current) {
          // Until the touch travels past TAP_SLOP it's a candidate tap: swallow
          // no look rotation so a quick poke doesn't nudge the camera and still
          // lands as a selection. Once it crosses the slop it's a drag; from
          // that frame on we apply deltas relative to the *current* point so the
          // accumulated pre-slop travel isn't replayed as a sudden jump.
          if (!lookIsDrag.current) {
            const totalX = t.clientX - lookStartPos.current.x;
            const totalY = t.clientY - lookStartPos.current.y;
            if (Math.hypot(totalX, totalY) < TAP_SLOP) {
              lastLookPos.current = { x: t.clientX, y: t.clientY };
              continue;
            }
            lookIsDrag.current = true;
            lastLookPos.current = { x: t.clientX, y: t.clientY };
          }
          const dx = t.clientX - lastLookPos.current.x;
          const dy = t.clientY - lastLookPos.current.y;
          inputState.lookDeltaX += dx * LOOK_SENSITIVITY;
          inputState.lookDeltaY += dy * LOOK_SENSITIVITY;
          lastLookPos.current = { x: t.clientX, y: t.clientY };
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];

        if (t.identifier === touchIdMove.current) {
          resetJoystick();
        }
        if (t.identifier === touchIdLook.current) {
          touchIdLook.current = null;
          lookIsDrag.current = false;
        }
      }
    };

    // Listen on window so we catch touches on canvas too
    window.addEventListener('touchstart', onTouchStart, { passive: false });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd);
    window.addEventListener('touchcancel', onTouchEnd);

    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [isTouchDevice, updateKnob, resetJoystick]);

  if (!isTouchDevice) return null;

  // ── Directional cardinal ticks (傳統 brass nail-head studs around the rim) ──
  const ticks = [0, 90, 180, 270];

  return (
    <>
      {/* Scoped keyframes — hanji breathing + brass shimmer */}
      <style>{`
        @keyframes gsr-breathe {
          0%, 100% { opacity: 0.55; }
          50% { opacity: 0.9; }
        }
        @keyframes gsr-look-fade {
          0% { opacity: 0; }
          12% { opacity: 0.5; }
          78% { opacity: 0.5; }
          100% { opacity: 0; }
        }
      `}</style>

      {/* ── Right-side look-hint glyph (fades out after intro) ── */}
      <div
        aria-hidden
        className="fixed z-[850] pointer-events-none select-none"
        style={{
          right: `calc(34px + var(--sai-right, 0px))`,
          bottom: `calc(54px + var(--sai-bottom, 0px))`,
          color: `rgba(${C.brass}, 0.85)`,
          fontFamily: "'Noto Serif KR', serif",
          fontSize: '0.66rem',
          letterSpacing: '0.32em',
          textShadow: `0 1px 6px rgba(${C.ink}, 0.85)`,
          animation: 'gsr-look-fade 8s ease-in-out 1s forwards',
          opacity: 0,
        }}
      >
        <span style={{ writingMode: 'vertical-rl', display: 'inline-block' }}>
          視點 · 끌어서 둘러보기
        </span>
      </div>

      {/* ── Virtual joystick — 한지·황동 보고 톤 ── */}
      <div
        ref={joystickRef}
        role="application"
        aria-label="이동 조이스틱"
        className="fixed z-[900] touch-none select-none"
        style={{
          left: `calc(30px + var(--sai-left, 0px))`,
          bottom: `calc(30px + var(--sai-bottom, 0px))`,
          width: JOYSTICK_SIZE,
          height: JOYSTICK_SIZE,
          borderRadius: '50%',
          // Hanji-warm translucent well, brass-rimmed; deep ink falloff like a treasury inlay.
          background: `
            radial-gradient(circle at 50% 42%, rgba(${C.hanji}, 0.14) 0%, rgba(${C.hanji}, 0.06) 42%, rgba(${C.ink}, 0.30) 100%)
          `,
          border: `1.5px solid rgba(${C.brass}, ${active ? 0.55 : 0.32})`,
          boxShadow: active
            ? `0 0 0 1px rgba(${C.brassDeep}, 0.30) inset, 0 6px 22px rgba(${C.ink}, 0.55), 0 0 26px rgba(${C.brass}, 0.22)`
            : `0 0 0 1px rgba(${C.brassDeep}, 0.22) inset, 0 5px 18px rgba(${C.ink}, 0.5)`,
          backdropFilter: 'blur(7px)',
          WebkitBackdropFilter: 'blur(7px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'border-color 0.25s ease, box-shadow 0.25s ease',
        }}
        onTouchStart={onJoystickStart}
      >
        {/* Concentric guide ring — engraved brass inlay */}
        <div
          aria-hidden
          className="pointer-events-none"
          style={{
            position: 'absolute',
            width: JOYSTICK_SIZE * 0.62,
            height: JOYSTICK_SIZE * 0.62,
            borderRadius: '50%',
            border: `1px dashed rgba(${C.brass}, 0.20)`,
          }}
        />

        {/* Cardinal direction studs (黃銅 nail heads) */}
        {ticks.map((deg) => (
          <span
            key={deg}
            aria-hidden
            className="pointer-events-none"
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              width: 5,
              height: 5,
              borderRadius: '50%',
              background: `radial-gradient(circle, rgba(${C.brassBright}, 0.9) 0%, rgba(${C.brassDeep}, 0.5) 100%)`,
              transform: `rotate(${deg}deg) translateY(-${JOYSTICK_SIZE / 2 - 11}px)`,
              transformOrigin: 'center',
              boxShadow: `0 0 4px rgba(${C.brass}, 0.6)`,
            }}
          />
        ))}

        {/* Knob — polished brass cap with hanji core */}
        <div
          ref={knobRef}
          aria-hidden
          style={{
            width: KNOB_SIZE,
            height: KNOB_SIZE,
            borderRadius: '50%',
            // Top-lit brass dome: hanji highlight → brass → deep brass shadow.
            background: `
              radial-gradient(circle at 38% 32%, rgba(${C.hanji}, 0.55) 0%, rgba(${C.brassBright}, 0.5) 24%, rgba(${C.brass}, 0.42) 55%, rgba(${C.brassDeep}, 0.5) 100%)
            `,
            border: `1px solid rgba(${C.brassBright}, ${active ? 0.7 : 0.5})`,
            boxShadow: `
              0 2px 8px rgba(${C.ink}, 0.6),
              inset 0 1px 2px rgba(${C.hanji}, 0.5),
              inset 0 -2px 4px rgba(${C.ink}, 0.4)
            `,
            willChange: 'transform',
            animation: active ? 'none' : 'gsr-breathe 4.2s ease-in-out infinite',
            transition: 'border-color 0.2s ease',
          }}
        />
      </div>
    </>
  );
}

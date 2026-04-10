'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import { inputState } from '@/lib/inputState';

const JOYSTICK_SIZE = 130;
const KNOB_SIZE = 54;
const DEAD_ZONE = 0.15;
const LOOK_SENSITIVITY = 0.007;

export default function MobileControls() {
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const joystickRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const touchIdMove = useRef<number | null>(null);
  const touchIdLook = useRef<number | null>(null);
  const joystickCenter = useRef({ x: 0, y: 0 });
  const lastLookPos = useRef({ x: 0, y: 0 });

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
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];

        if (t.identifier === touchIdMove.current) {
          updateKnob(t.clientX, t.clientY);
        }

        if (t.identifier === touchIdLook.current) {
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

  return (
    <div
      ref={joystickRef}
      className="fixed z-[900] touch-none"
      style={{
        left: `calc(30px + var(--sai-left, 0px))`,
        bottom: `calc(30px + var(--sai-bottom, 0px))`,
        width: JOYSTICK_SIZE,
        height: JOYSTICK_SIZE,
        borderRadius: '50%',
        background:
          'radial-gradient(circle, rgba(201,169,110,0.12) 0%, rgba(201,169,110,0.04) 100%)',
        border: '1.5px solid rgba(201,169,110,0.25)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      onTouchStart={onJoystickStart}
    >
      <div
        ref={knobRef}
        style={{
          width: KNOB_SIZE,
          height: KNOB_SIZE,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(201,169,110,0.35) 0%, rgba(201,169,110,0.15) 100%)',
          border: '1px solid rgba(201,169,110,0.4)',
          willChange: 'transform',
        }}
      />
    </div>
  );
}

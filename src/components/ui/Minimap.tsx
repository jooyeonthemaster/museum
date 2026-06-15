'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — Minimap (HUD) — top-down plan of the complex
//  navGeometry(lib/navmesh) 단일 출처로 그린다: 중앙 원형 로툰다 +
//  십자 4방 복도 + 4개 테마 전시실. 플레이어 위치 점 + 시야 삼각형,
//  현재 방 하이라이트. 좌하단, 금/한지 톤, 반투명 한지 패널.
// ════════════════════════════════════════════════════════════════
import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { useGalleryStore } from '@/stores/galleryStore';
import { playerPose } from '@/lib/inputState';
import { navGeometry } from '@/lib/navmesh';
import { rooms } from '@/data/rooms';
import { CSS, PALETTE } from '@/lib/constants';
import { getQuality } from '@/lib/quality';

// ── Panel geometry (CSS px) ──
const PAD = 12;          // inner margin from panel edge to drawing area
const MAP = 168;         // square drawing area side (world plan is square)
const PANEL = MAP + PAD * 2;

// hex int → "#rrggbb"
const hx = (n: number) => '#' + n.toString(16).padStart(6, '0');
const C_ROTUNDA = hx(PALETTE.brass);
const C_CORRIDOR = hx(PALETTE.woodLight);
const C_PLAYER = CSS.goldBright;
const C_INK = CSS.ink;

// Per-room accent (warm museum tints, never fluorescent)
const ROOM_TINT: Record<string, number> = {
  printing: PALETTE.dcRed,
  royal: PALETTE.dcNavy,
  thought: PALETTE.dcTeal,
  science: PALETTE.dcGold,
};

const koOf: Record<string, string> = Object.fromEntries(
  rooms.map((r) => [r.id, r.ko])
);

export default function Minimap() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Only currentRoom is reactive (changes on room entry — rare). Player pose
  // is read transiently from playerPose inside draw() (its own raf loop), so
  // the 60fps pose stream never re-renders this React component.
  const currentRoom = useGalleryStore((s) => s.currentRoom);

  // ── Adaptive placement (mobile layout — avoid joystick collision) ──
  // Desktop(non-touch): unchanged bottom-left. Touch: move to top-right so it
  // clears the bottom-left virtual joystick (left:30,bottom:30,~130px) and the
  // top-left 古書閣 watermark. Resolved post-mount to stay SSR/hydration-safe
  // (getQuality() reports non-touch on the server). navGeometry transform and
  // canvas backing-store geometry are untouched — only the wrapper moves/scales.
  const [isTouch, setIsTouch] = useState(false);
  useEffect(() => {
    setIsTouch(getQuality().isTouch);
  }, []);

  // World → canvas transform. World plan spans ±extent on both axes.
  // Screen: +x → right, world +z → screen down ("north" = -z is up).
  const xf = useMemo(() => {
    const ext = navGeometry.extent;
    const span = ext * 2;
    const scale = MAP / span;          // px per world-unit
    const cx = PAD + MAP / 2;
    const cy = PAD + MAP / 2;
    return {
      scale,
      X: (wx: number) => cx + wx * scale,
      Z: (wz: number) => cy + wz * scale,
      L: (wl: number) => wl * scale,    // world length → px
    };
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = canvas.width ? canvas.width / PANEL : 1;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, PANEL, PANEL);

    const { X, Z, L, scale } = xf;
    const g = navGeometry;

    // ── 1. Corridors (십자 base bands, subtle) ──
    // navGeometry corridor: axis = long axis; width = perpendicular thickness.
    ctx.fillStyle = C_CORRIDOR + '22';
    ctx.strokeStyle = C_CORRIDOR + '33';
    ctx.lineWidth = 1;
    for (const c of g.corridors) {
      if (c.axis === 'z') {
        const w = L(c.width);
        const x0 = X(0) - w / 2;
        const z0 = Z(c.from);
        const len = Z(c.to) - z0;
        ctx.fillRect(x0, z0, w, len);
        ctx.strokeRect(x0, z0, w, len);
      } else {
        const h = L(c.width);
        const z0 = Z(0) - h / 2;
        const x0 = X(c.from);
        const len = X(c.to) - x0;
        ctx.fillRect(x0, z0, len, h);
        ctx.strokeRect(x0, z0, len, h);
      }
    }

    // ── 2. Themed rooms (rectangles) ──
    for (const r of g.rooms) {
      const active = r.id === currentRoom;
      const tint = hx(ROOM_TINT[r.id] ?? PALETTE.brass);
      const w = L(r.w);
      const d = L(r.d);
      const x0 = X(r.x) - w / 2;
      const z0 = Z(r.z) - d / 2;

      // floor fill — warm wood base + theme tint glow when active
      ctx.fillStyle = active ? tint + '3a' : tint + '14';
      ctx.fillRect(x0, z0, w, d);
      ctx.strokeStyle = active ? tint + 'cc' : tint + '55';
      ctx.lineWidth = active ? 1.6 : 0.8;
      ctx.strokeRect(x0, z0, w, d);

      // active room: soft inner glow + label
      if (active) {
        const cx = X(r.x);
        const cz = Z(r.z);
        const rg = ctx.createRadialGradient(cx, cz, 0, cx, cz, Math.max(w, d) * 0.5);
        rg.addColorStop(0, tint + '40');
        rg.addColorStop(1, tint + '00');
        ctx.fillStyle = rg;
        ctx.fillRect(x0, z0, w, d);

        ctx.fillStyle = CSS.parchment + 'dd';
        ctx.font = '700 9px "Noto Serif KR", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = C_INK;
        ctx.shadowBlur = 3;
        ctx.fillText(koOf[r.id] ?? r.id, cx, cz);
        ctx.shadowBlur = 0;
      }
    }

    // ── 3. Central rotunda (circular lobby) ──
    const rotR = L(g.rotunda.r);
    const rcx = X(g.rotunda.x);
    const rcz = Z(g.rotunda.z);
    const lobbyActive = currentRoom === 'lobby';

    const rot = ctx.createRadialGradient(rcx, rcz, rotR * 0.1, rcx, rcz, rotR);
    rot.addColorStop(0, C_ROTUNDA + (lobbyActive ? '55' : '2e'));
    rot.addColorStop(1, C_ROTUNDA + '10');
    ctx.beginPath();
    ctx.arc(rcx, rcz, rotR, 0, Math.PI * 2);
    ctx.fillStyle = rot;
    ctx.fill();
    ctx.lineWidth = lobbyActive ? 1.8 : 1;
    ctx.strokeStyle = C_ROTUNDA + (lobbyActive ? 'dd' : '66');
    ctx.stroke();

    // oculus ring + 8-bay division marks (decorative, cheap)
    ctx.beginPath();
    ctx.arc(rcx, rcz, rotR * 0.26, 0, Math.PI * 2);
    ctx.strokeStyle = C_ROTUNDA + '55';
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.strokeStyle = C_ROTUNDA + '30';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(rcx + Math.cos(a) * rotR * 0.26, rcz + Math.sin(a) * rotR * 0.26);
      ctx.lineTo(rcx + Math.cos(a) * rotR * 0.92, rcz + Math.sin(a) * rotR * 0.92);
      ctx.stroke();
    }
    if (lobbyActive) {
      ctx.fillStyle = CSS.parchment + 'dd';
      ctx.font = '700 9px "Noto Serif KR", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = C_INK;
      ctx.shadowBlur = 3;
      ctx.fillText('로비', rcx, rcz);
      ctx.shadowBlur = 0;
    }

    // ── 4. Player marker (view cone + heading triangle + dot) ──
    // Transient pose read — no subscription, no re-render.
    const px = X(playerPose.x);
    const pz = Z(playerPose.z);
    // heading: rot 0 → -z (up). Forward vector in screen space:
    const fx = Math.sin(playerPose.yaw);
    const fz = -Math.cos(playerPose.yaw);
    const heading = Math.atan2(fz, fx); // screen-space angle

    // view cone (field of view wedge)
    const coneLen = Math.max(16, scale * 7);
    const half = 0.46; // ~52° half-angle
    const cg = ctx.createRadialGradient(px, pz, 0, px, pz, coneLen);
    cg.addColorStop(0, C_PLAYER + '4d');
    cg.addColorStop(1, C_PLAYER + '00');
    ctx.beginPath();
    ctx.moveTo(px, pz);
    ctx.arc(px, pz, coneLen, heading - half, heading + half);
    ctx.closePath();
    ctx.fillStyle = cg;
    ctx.fill();

    // heading triangle (sharp pointer)
    const tip = 8;
    const baseA = heading + Math.PI / 2;
    const baseLen = 4.2;
    ctx.beginPath();
    ctx.moveTo(px + Math.cos(heading) * tip, pz + Math.sin(heading) * tip);
    ctx.lineTo(px + Math.cos(baseA) * baseLen, pz + Math.sin(baseA) * baseLen);
    ctx.lineTo(px - Math.cos(baseA) * baseLen, pz - Math.sin(baseA) * baseLen);
    ctx.closePath();
    ctx.fillStyle = C_PLAYER;
    ctx.shadowColor = C_PLAYER;
    ctx.shadowBlur = 6;
    ctx.fill();
    ctx.shadowBlur = 0;

    // center dot + ink rim
    ctx.beginPath();
    ctx.arc(px, pz, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = C_PLAYER;
    ctx.fill();
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = C_INK + 'cc';
    ctx.stroke();

    ctx.restore();
  }, [xf, currentRoom]);

  // Render loop (lightweight: only redraws this 2D canvas, no R3F cost)
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      draw();
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [draw]);

  // HiDPI backing store sized once on mount.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = PANEL * dpr;
    canvas.height = PANEL * dpr;
  }, []);

  return (
    <div
      className="fixed z-50 select-none pointer-events-none"
      style={{
        width: PANEL,
        height: PANEL + 22,
        // Touch → top-right (clears bottom-left joystick + top-left watermark),
        // slightly scaled down; anchored to its own corner so safe-area insets
        // push it inward. Desktop → original bottom-left, full size, no transform.
        ...(isTouch
          ? {
              top: `calc(0.5rem + var(--sai-top, 0px))`,
              right: `calc(0.5rem + var(--sai-right, 0px))`,
              transform: 'scale(0.82)',
              transformOrigin: 'top right',
            }
          : {
              bottom: `1rem`,
              left: `1rem`,
            }),
      }}
    >
      {/* compass label strip */}
      <div
        className="flex items-center justify-between px-2"
        style={{
          height: 22,
          color: CSS.gold,
          background: 'linear-gradient(180deg, rgba(20,16,11,0.92), rgba(20,16,11,0.78))',
          borderTop: `1px solid ${CSS.gold}33`,
          borderLeft: `1px solid ${CSS.gold}33`,
          borderRight: `1px solid ${CSS.gold}33`,
          borderTopLeftRadius: 4,
          borderTopRightRadius: 4,
          fontFamily: '"Noto Serif KR", serif',
          fontSize: 10,
          letterSpacing: '0.18em',
        }}
      >
        <span style={{ opacity: 0.9 }}>古書閣 · 安內圖</span>
        <span style={{ opacity: 0.55, fontSize: 9 }}>北 ↑</span>
      </div>
      <div
        className="overflow-hidden"
        style={{
          width: PANEL,
          height: PANEL,
          // warm hanji-toned translucent vault panel
          background:
            'radial-gradient(120% 120% at 50% 0%, rgba(38,28,18,0.86), rgba(12,9,6,0.9))',
          border: `1px solid ${CSS.gold}33`,
          borderBottomLeftRadius: 4,
          borderBottomRightRadius: 4,
          boxShadow:
            '0 6px 26px rgba(0,0,0,0.55), inset 0 0 24px rgba(201,169,110,0.05)',
        }}
      >
        <canvas
          ref={canvasRef}
          style={{ width: PANEL, height: PANEL, display: 'block' }}
        />
      </div>
    </div>
  );
}

'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — BookInfoPanel (강화)
//  고서 상세 패널: 시네마틱 박물관 라벨. 모든 book 필드 노출 유지,
//  formatKRW 보존, ESC/✕/바깥클릭 → closePanel(), 모바일 슬라이드 +
//  안전영역(safe-area) 유지. 추가: "둘러보기 중" 배지(inspecting),
//  form별 캔버스 프리뷰(book/scroll/stele/set) + 황동 림라이트 스윕,
//  입찰 시 금가루 파티클 + 플래시 피드백(절제). 자기 파일만 수정.
// ════════════════════════════════════════════════════════════════

import { useEffect, useState, useCallback, useRef } from 'react';
import { useAuctionStore } from '@/stores/auctionStore';
import { formatKRW, type Book, type ArtifactForm } from '@/data/books';
import { getQuality, scaleCount } from '@/lib/quality';

// ── Palette (CSS strings — UI 전용, PALETTE 토큰과 동일 색조) ──
const GOLD = '#c9a96e';
const GOLD_BRIGHT = '#e8c878';
const GOLD_DEEP = '#9a7c44';
const PARCH = '#e8dcc8';
const INK_BG = '#0f0c09';

// 형태별 한국어 라벨 (form 필드 노출)
const FORM_LABEL: Record<ArtifactForm, string> = {
  book: '선장본',
  scroll: '두루마리',
  stele: '석각',
  set: '책갑·권질',
};

// hex int → {r,g,b}
function toRGB(hex: number) {
  return { r: (hex >> 16) & 0xff, g: (hex >> 8) & 0xff, b: hex & 0xff };
}
function rgbStr(hex: number, a = 1) {
  const { r, g, b } = toRGB(hex);
  return `rgba(${r},${g},${b},${a})`;
}
function shade(hex: number, m: number) {
  const { r, g, b } = toRGB(hex);
  return `rgb(${Math.round(r * m)},${Math.round(g * m)},${Math.round(b * m)})`;
}

// ════════════════════════════════════════════════════════════════
//  Auction countdown (보존)
// ════════════════════════════════════════════════════════════════
function AuctionTimer() {
  const endTime = useAuctionStore((s) => s.auctionEndTime);
  const [remaining, setRemaining] = useState({ h: 0, m: 0, s: 0 });

  useEffect(() => {
    const tick = () => {
      const diff = Math.max(0, endTime - Date.now());
      setRemaining({
        h: Math.floor(diff / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
        s: Math.floor((diff % 60000) / 1000),
      });
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [endTime]);

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="flex gap-4 my-3">
      {[
        { v: remaining.h, l: 'HOURS' },
        { v: remaining.m, l: 'MINS' },
        { v: remaining.s, l: 'SECS' },
      ].map(({ v, l }) => (
        <div key={l} className="text-center">
          <div
            className="text-[1.5rem] font-semibold tabular-nums"
            style={{ fontFamily: "'Cormorant Garamond', serif", color: PARCH }}
          >
            {pad(v)}
          </div>
          <div className="text-[0.5rem] tracking-[0.15em]" style={{ color: '#6b5d4d' }}>
            {l}
          </div>
        </div>
      ))}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  Form-aware artifact preview — book/scroll/stele/set 별로 다른 그림
//  황동 림라이트가 천천히 스윕하는 시네마틱 박물관 조명.
// ════════════════════════════════════════════════════════════════
function drawTitleChars(
  ctx: CanvasRenderingContext2D,
  title: string,
  cx: number,
  topY: number,
  size: number,
  max: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.font = `${size}px "Noto Serif KR", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  Array.from(title)
    .slice(0, max)
    .forEach((ch, i) => ctx.fillText(ch, cx, topY + i * size * 1.18));
}

function paintBook(ctx: CanvasRenderingContext2D, book: Book, w: number, h: number) {
  const bw = 96;
  const bh = 176;
  const bx = w / 2 - bw / 2;
  const by = (h - bh) / 2;

  // drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(bx + 6, by + 8, bw, bh);

  // page block (fore-edge) — peeking on the right
  ctx.fillStyle = shade(book.pageColor, 1);
  ctx.fillRect(bx + bw - 4, by + 4, 9, bh - 8);
  ctx.fillStyle = rgbStr(0x8a7a55, 0.4);
  for (let y = by + 6; y < by + bh - 6; y += 3) {
    ctx.fillRect(bx + bw - 4, y, 9, 1);
  }

  // cloth cover with vertical sheen
  const cg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  cg.addColorStop(0, shade(book.spineColor, 0.78));
  cg.addColorStop(0.16, shade(book.coverColor, 0.92));
  cg.addColorStop(0.5, shade(book.coverColor, 1.08));
  cg.addColorStop(1, shade(book.coverColor, 0.82));
  ctx.fillStyle = cg;
  ctx.fillRect(bx, by, bw, bh);

  // spine wrap (folded cloth)
  ctx.fillStyle = shade(book.spineColor, 0.7);
  ctx.fillRect(bx, by, 9, bh);

  // 오침안정법 — five stitch dashes near the spine
  ctx.fillStyle = 'rgba(26,17,10,0.85)';
  [0.14, 0.32, 0.5, 0.68, 0.86].forEach((t) => {
    ctx.fillRect(bx + 13, by + bh * t - 1, 12, 2.5);
  });

  // brass double frame
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(bx + 16, by + 16, bw - 32, bh - 32);
  ctx.strokeStyle = rgbStr(0xc9a96e, 0.5);
  ctx.lineWidth = 0.8;
  ctx.strokeRect(bx + 21, by + 21, bw - 42, bh - 42);

  // 제첨 — cream title slip, upper-left
  const sw = 26;
  const sh = bh * 0.46;
  const sx = bx + 24;
  const sy = by + 26;
  ctx.fillStyle = '#e6dcc4';
  ctx.fillRect(sx, sy, sw, sh);
  ctx.strokeStyle = 'rgba(40,28,16,0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(sx + 1.5, sy + 1.5, sw - 3, sh - 3);
  drawTitleChars(ctx, book.title, sx + sw / 2, sy + 14, 11, 6, '#1c130a');
}

function paintScroll(ctx: CanvasRenderingContext2D, book: Book, w: number, h: number) {
  const cy = h / 2;
  const rollW = 150;
  const rollH = 56;
  const rx = w / 2 - rollW / 2;
  const ry = cy - rollH / 2;

  // unrolled hanji tail (left), with faint columns of text
  ctx.fillStyle = shade(book.pageColor, 1.02);
  ctx.fillRect(rx - 70, ry + 6, 72, rollH - 12);
  ctx.fillStyle = rgbStr(0x3a2a1a, 0.45);
  for (let i = 0; i < 5; i++) {
    const lx = rx - 64 + i * 13;
    for (let cy2 = ry + 12; cy2 < ry + rollH - 12; cy2 += 7) {
      ctx.fillRect(lx, cy2, 5, 2);
    }
  }
  // shadow under tail
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(rx - 70, ry + rollH - 6, 74, 4);

  // rolled paper cylinder body
  const bg = ctx.createLinearGradient(0, ry, 0, ry + rollH);
  bg.addColorStop(0, shade(book.pageColor, 0.78));
  bg.addColorStop(0.5, shade(book.pageColor, 1.12));
  bg.addColorStop(1, shade(book.pageColor, 0.72));
  ctx.fillStyle = bg;
  ctx.fillRect(rx, ry, rollW, rollH);

  // layered roll seams
  ctx.strokeStyle = 'rgba(90,60,30,0.3)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    const lx = rx + (rollW * i) / 6;
    ctx.beginPath();
    ctx.moveTo(lx, ry);
    ctx.lineTo(lx, ry + rollH);
    ctx.stroke();
  }

  // wooden/jade axis caps (軸) at both ends
  [rx - 6, rx + rollW - 6].forEach((ax) => {
    const ag = ctx.createLinearGradient(0, ry - 8, 0, ry + rollH + 8);
    ag.addColorStop(0, shade(book.spineColor, 1.05));
    ag.addColorStop(0.5, shade(book.spineColor, 0.7));
    ag.addColorStop(1, shade(book.spineColor, 1.0));
    ctx.fillStyle = ag;
    ctx.fillRect(ax, ry - 9, 12, rollH + 18);
    // brass cap rings
    ctx.fillStyle = GOLD;
    ctx.fillRect(ax, ry - 9, 12, 3);
    ctx.fillRect(ax, ry + rollH + 6, 12, 3);
  });

  // tied silk band
  ctx.fillStyle = rgbStr(0x8c2f23, 0.85);
  ctx.fillRect(rx + rollW / 2 - 4, ry - 2, 8, rollH + 4);
}

function paintStele(ctx: CanvasRenderingContext2D, book: Book, w: number, h: number) {
  const sw = 118;
  const sh = 168;
  const sx = w / 2 - sw / 2;
  const sy = (h - sh) / 2;

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(sx + 6, sy + 8, sw, sh);

  // granite slab with speckle gradient
  const gg = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
  gg.addColorStop(0, '#6f665a');
  gg.addColorStop(0.5, '#5a5048');
  gg.addColorStop(1, '#453d34');
  ctx.fillStyle = gg;
  ctx.fillRect(sx, sy, sw, sh);
  // speckles
  for (let i = 0; i < 220; i++) {
    const px = sx + Math.random() * sw;
    const py = sy + Math.random() * sh;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(px, py, 1, 1);
  }

  // engraved star chart (음각 느낌)
  const ccx = sx + sw / 2;
  const ccy = sy + sh * 0.42;
  const R = sw * 0.34;
  ctx.strokeStyle = 'rgba(20,16,12,0.6)';
  ctx.lineWidth = 1;
  [1, 0.66, 0.32].forEach((r) => {
    ctx.beginPath();
    ctx.arc(ccx, ccy, R * r, 0, Math.PI * 2);
    ctx.stroke();
  });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(ccx + Math.cos(a) * R * 0.32, ccy + Math.sin(a) * R * 0.32);
    ctx.lineTo(ccx + Math.cos(a) * R, ccy + Math.sin(a) * R);
    ctx.stroke();
  }
  // carved stars (with a subtle gold catch-light)
  for (let i = 0; i < 60; i++) {
    const a = Math.random() * Math.PI * 2;
    const rr = Math.sqrt(Math.random()) * R * 0.95;
    const px = ccx + Math.cos(a) * rr;
    const py = ccy + Math.sin(a) * rr;
    ctx.fillStyle = 'rgba(18,14,10,0.85)';
    ctx.beginPath();
    ctx.arc(px, py, 1 + Math.random() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // engraved title band at base
  ctx.fillStyle = 'rgba(20,16,12,0.35)';
  ctx.fillRect(sx + 10, sy + sh - 36, sw - 20, 24);
  drawTitleChars(ctx, book.title, ccx, sy + sh - 24, 12, 5, rgbStr(0xc9a96e, 0.85));

  // brass plate edge frame
  ctx.strokeStyle = rgbStr(0xc9a96e, 0.45);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(sx + 4, sy + 4, sw - 8, sh - 8);
}

function paintSet(ctx: CanvasRenderingContext2D, book: Book, w: number, h: number) {
  // stacked/cased volumes — 책갑
  const baseW = 150;
  const baseH = 30;
  const cx = w / 2;
  const bottomY = h / 2 + 64;

  // shadow pool
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(cx, bottomY + 8, baseW * 0.55, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // stack of volumes, slight offset & taper
  const layers = 5;
  for (let i = 0; i < layers; i++) {
    const t = i / (layers - 1);
    const lw = baseW - i * 9;
    const lx = cx - lw / 2 + (i % 2 === 0 ? -3 : 3);
    const ly = bottomY - (i + 1) * baseH;

    // cloth case body
    const cg = ctx.createLinearGradient(lx, 0, lx + lw, 0);
    cg.addColorStop(0, shade(book.spineColor, 0.7));
    cg.addColorStop(0.5, shade(book.coverColor, 1.0 + t * 0.06));
    cg.addColorStop(1, shade(book.coverColor, 0.78));
    ctx.fillStyle = cg;
    ctx.fillRect(lx, ly, lw, baseH);

    // top page-edge sliver
    ctx.fillStyle = shade(book.pageColor, 1 - t * 0.05);
    ctx.fillRect(lx + 4, ly - 3, lw - 8, 3);

    // brass corner ties
    ctx.fillStyle = GOLD;
    ctx.fillRect(lx + 3, ly + 3, 8, 2);
    ctx.fillRect(lx + lw - 11, ly + 3, 8, 2);

    // 권질 number label
    ctx.fillStyle = '#e6dcc4';
    ctx.fillRect(lx + lw / 2 - 9, ly + 6, 18, baseH - 12);
    ctx.fillStyle = '#1c130a';
    ctx.font = '11px "Noto Serif KR", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(layers - i), lx + lw / 2, ly + baseH / 2);
  }

  // wrap cord across the stack (책갑 끈)
  ctx.strokeStyle = rgbStr(0x8c2f23, 0.8);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, bottomY - layers * baseH - 4);
  ctx.lineTo(cx, bottomY);
  ctx.stroke();
}

function BookPreview() {
  const book = useAuctionStore((s) => s.selectedBook);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!book || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // mid/low: 동일한 그림이되 비용만 절감. low는 애니메이션 루프 제거(정지 프레임),
    // 떠다니는 dust mote 수는 tier 비례 축소. high는 기존과 100% 동일(7개, 애니메이션).
    const q = getQuality();
    const animate = q.tier !== 'low';
    const moteCount = scaleCount(7);

    const w = canvas.width;
    const h = canvas.height;
    let start = 0;

    const render = (ts: number) => {
      if (!start) start = ts;
      const t = animate ? (ts - start) / 1000 : 0;

      // ── base scene: deep ink with warm museum vignette ──
      ctx.fillStyle = INK_BG;
      ctx.fillRect(0, 0, w, h);
      const halo = ctx.createRadialGradient(w / 2, h * 0.42, 12, w / 2, h * 0.5, w * 0.55);
      halo.addColorStop(0, 'rgba(201,169,110,0.10)');
      halo.addColorStop(0.6, 'rgba(120,90,50,0.04)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      // ── form-specific artifact ──
      ctx.save();
      switch (book.form) {
        case 'scroll':
          paintScroll(ctx, book, w, h);
          break;
        case 'stele':
          paintStele(ctx, book, w, h);
          break;
        case 'set':
          paintSet(ctx, book, w, h);
          break;
        case 'book':
        default:
          paintBook(ctx, book, w, h);
          break;
      }
      ctx.restore();

      // ── brass rim-light sweep (시네마틱) ──
      const sweepX = (Math.sin(t * 0.45) * 0.5 + 0.5) * w;
      const sweep = ctx.createLinearGradient(sweepX - 70, 0, sweepX + 70, 0);
      sweep.addColorStop(0, 'rgba(232,200,120,0)');
      sweep.addColorStop(0.5, 'rgba(232,200,120,0.07)');
      sweep.addColorStop(1, 'rgba(232,200,120,0)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = sweep;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';

      // ── floating dust motes ──
      ctx.fillStyle = 'rgba(232,200,120,0.18)';
      for (let i = 0; i < moteCount; i++) {
        const mx = ((i * 61 + t * (9 + i * 2)) % w);
        const my = (h * 0.2 + ((i * 90 + t * 14) % (h * 0.6)));
        ctx.beginPath();
        ctx.arc(mx, my, 0.8 + (i % 3) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // low: 정지 프레임 1장만 그리고 루프 종료(배터리/GPU 절감)
      if (animate) rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [book]);

  const formLabel = book ? FORM_LABEL[book.form] : '';

  return (
    <div
      className="relative w-full h-[220px] mb-5 flex items-center justify-center overflow-hidden rounded-sm"
      style={{ background: INK_BG, border: '1px solid rgba(201, 169, 110, 0.06)' }}
    >
      <canvas ref={canvasRef} width={420} height={220} className="w-full h-full" />
      {/* form caption */}
      <span
        className="absolute bottom-2 right-3 text-[0.6rem] tracking-[0.2em] px-2 py-0.5"
        style={{
          color: GOLD,
          border: `1px solid ${rgbStr(0xc9a96e, 0.2)}`,
          background: 'rgba(10,8,6,0.5)',
          fontFamily: "'Cormorant Garamond', serif",
        }}
      >
        {formLabel}
      </span>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  Gold-dust bid feedback — 절제된 금가루 파티클 버스트 + 플래시
//  버튼 클릭 시 1회 재생, 자체 정리.
// ════════════════════════════════════════════════════════════════
interface Burst {
  id: number;
}
function GoldDustBurst({ onDone }: { onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;
    const cy = H * 0.5;

    type P = { x: number; y: number; vx: number; vy: number; life: number; r: number; hue: number };
    const parts: P[] = [];
    // high: 46(기존 그대로). mid/low는 sparkleScale로 축소(fill·compositing 비용↓), 최소 8.
    const N = Math.max(8, scaleCount(46)); // 절제: 50 미만
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 0.6 + Math.random() * 2.6;
      parts.push({
        x: cx + (Math.random() - 0.5) * 30,
        y: cy + (Math.random() - 0.5) * 14,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 0.8,
        life: 1,
        r: 0.6 + Math.random() * 1.8,
        hue: Math.random(),
      });
    }

    let start = 0;
    const DURATION = 950;

    const tick = (ts: number) => {
      if (!start) start = ts;
      const elapsed = ts - start;
      ctx.clearRect(0, 0, W, H);

      let alive = false;
      for (const p of parts) {
        p.life = Math.max(0, 1 - elapsed / DURATION);
        if (p.life <= 0) continue;
        alive = true;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.045; // gentle gravity
        p.vx *= 0.985;

        const col = p.hue > 0.5 ? '232,200,120' : '201,169,110';
        ctx.globalCompositeOperation = 'lighter';
        // glow
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, `rgba(${col},${0.5 * p.life})`);
        g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
        ctx.fill();
        // core fleck
        ctx.fillStyle = `rgba(${col},${0.9 * p.life})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      if (alive && elapsed < DURATION) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        onDone();
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [onDone]);

  return (
    <div className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center">
      {/* warm flash */}
      <span
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(232,200,120,0.28), rgba(201,169,110,0.06) 45%, transparent 70%)',
          animation: 'goseorak-flash 0.55s ease-out forwards',
        }}
      />
      <canvas ref={canvasRef} width={420} height={120} className="w-full h-full" />
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  Main panel
// ════════════════════════════════════════════════════════════════
export default function BookInfoPanel() {
  const book = useAuctionStore((s) => s.selectedBook);
  const isPanelOpen = useAuctionStore((s) => s.isPanelOpen);
  const inspecting = useAuctionStore((s) => s.inspecting);
  const closePanel = useAuctionStore((s) => s.closePanel);
  const bidDraft = useAuctionStore((s) => s.bidDraft);
  const setBidDraft = useAuctionStore((s) => s.setBidDraft);

  const [burst, setBurst] = useState<Burst | null>(null);
  const [bidPulse, setBidPulse] = useState(false);

  // 품질/디바이스 단일 출처. 모바일에서만 가독성·도달성 폴리시 적용(데스크톱 high 동일).
  const q = getQuality();
  const mobile = q.isMobile || q.isTouch;

  const handleBid = useCallback(() => {
    if (!book || !bidDraft) return;
    // gold-dust feedback (시각 피드백)
    setBurst({ id: Date.now() });
    setBidPulse(true);
    window.setTimeout(() => setBidPulse(false), 600);
    // TODO: Connect to Supabase for real bidding
    alert(`입찰 접수: ${book.title} — ${bidDraft}`);
    setBidDraft('');
  }, [book, bidDraft, setBidDraft]);

  const clearBurst = useCallback(() => setBurst(null), []);

  // ESC to close (보존)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isPanelOpen) closePanel();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isPanelOpen, closePanel]);

  if (!book) return null;

  // bid increment hint (startingBid 노출)
  const minNext = Math.max(book.currentBid, book.startingBid);

  return (
    <>
      {/* scoped keyframes — 외부 css 수정 없이 자기 파일 내 주입 */}
      <style>{`
        @keyframes goseorak-flash {
          0%   { opacity: 0; transform: scale(0.85); }
          25%  { opacity: 1; }
          100% { opacity: 0; transform: scale(1.15); }
        }
        @keyframes goseorak-badge {
          0%,100% { opacity: 0.78; }
          50%     { opacity: 1; }
        }
        @keyframes goseorak-bidpulse {
          0%   { box-shadow: 0 0 0 0 rgba(232,200,120,0.5); }
          100% { box-shadow: 0 0 0 14px rgba(232,200,120,0); }
        }
        /* ── 모바일 전용 가독성 폴리시 (데스크톱 high는 미적용 → 시각 100% 동일) ──
           하단 여유 패딩은 inline style(paddingBottom)에서 모바일 분기로 처리. */
        /* 작은 화면에서 안 읽히던 초소형 텍스트만 가독 하한선 적용 */
        [data-goseorak-panel='mobile'] .text-\[0\.5rem\]  { font-size: 0.6rem; }
        [data-goseorak-panel='mobile'] .text-\[0\.6rem\]  { font-size: 0.66rem; }
        [data-goseorak-panel='mobile'] .text-\[0\.68rem\] { font-size: 0.72rem; }
        [data-goseorak-panel='mobile'] .text-\[0\.7rem\]  { font-size: 0.74rem; }
        /* 입찰 input/버튼은 터치 타깃·줌 억제 위해 16px 폰트 + 넉넉한 패딩 */
        [data-goseorak-panel='mobile'] input { font-size: 16px; padding-top: 0.7rem; padding-bottom: 0.7rem; }
      `}</style>

      {/* Backdrop — tap to close on mobile (보존) */}
      {isPanelOpen && (
        <div
          className="fixed inset-0 z-[99]"
          style={{ background: 'rgba(0,0,0,0.4)' }}
          onClick={closePanel}
        />
      )}

      <div
        data-goseorak-panel={mobile ? 'mobile' : 'desktop'}
        className={`fixed top-0 h-screen z-[100] overflow-y-auto transition-all duration-500 w-full sm:w-[480px] ${
          isPanelOpen ? 'right-0' : '-right-full sm:-right-[520px]'
        }`}
        style={{
          maxWidth: '100vw',
          overscrollBehavior: 'contain',
          WebkitOverflowScrolling: 'touch',
          background:
            'linear-gradient(135deg, rgba(18, 14, 10, 0.97), rgba(28, 22, 16, 0.97))',
          backdropFilter: 'blur(24px)',
          borderLeft: '1px solid rgba(201, 169, 110, 0.12)',
          padding: '1.5rem 1.25rem',
          paddingTop: 'calc(1.5rem + var(--sai-top, 0px))',
          paddingRight: 'calc(1.25rem + var(--sai-right, 0px))',
          // 모바일: 소프트 키보드가 떠도 마지막 콘텐츠까지 스크롤로 닿도록 하단 여유(데스크톱 high 동일).
          paddingBottom: mobile
            ? 'calc(2.75rem + var(--sai-bottom, 0px))'
            : 'calc(1.5rem + var(--sai-bottom, 0px))',
        }}
      >
        {/* "둘러보기 중" badge (inspecting) */}
        {inspecting && (
          <div
            className="mb-3 inline-flex items-center gap-2 px-3 py-1 rounded-full"
            style={{
              border: `1px solid ${rgbStr(0xe8c878, 0.35)}`,
              background: rgbStr(0xc9a96e, 0.07),
              color: GOLD_BRIGHT,
              fontFamily: "'Noto Serif KR', serif",
              fontSize: '0.62rem',
              letterSpacing: '0.18em',
              animation: 'goseorak-badge 2.4s ease-in-out infinite',
            }}
          >
            <span
              className="inline-block w-1.5 h-1.5 rounded-full"
              style={{ background: GOLD_BRIGHT, boxShadow: `0 0 6px ${GOLD_BRIGHT}` }}
            />
            둘러보기 중
          </div>
        )}

        {/* Close button — 44px minimum touch target (보존).
            모바일: 안전영역 위에 확실히 닿도록 타깃 확대 + z 상승 + 미세 배킹(데스크톱 high 동일). */}
        <button
          onClick={closePanel}
          aria-label="패널 닫기"
          className={`absolute top-3 right-3 flex items-center justify-center transition-all duration-300 hover:bg-[rgba(201,169,110,0.1)] active:bg-[rgba(201,169,110,0.15)] ${
            mobile ? 'w-12 h-12 z-[3]' : 'w-11 h-11'
          }`}
          style={{
            border: '1px solid rgba(201, 169, 110, 0.25)',
            color: GOLD,
            background: mobile ? 'rgba(10,8,6,0.55)' : 'none',
            fontSize: '1.1rem',
            marginTop: 'var(--sai-top, 0px)',
            marginRight: 'var(--sai-right, 0px)',
          }}
        >
          ✕
        </button>

        {/* Book preview (form-aware) */}
        <BookPreview />

        {/* Tags */}
        <div className="flex gap-2 mb-3 flex-wrap">
          <span
            className="inline-block px-3 py-1 text-[0.75rem] tracking-[0.2em]"
            style={{
              border: '1px solid rgba(201, 169, 110, 0.2)',
              color: GOLD,
              fontFamily: "'Cormorant Garamond', serif",
            }}
          >
            {book.era} · {book.year}
          </span>
          {/* form 라벨 태그 (form 필드 노출) */}
          <span
            className="inline-block px-3 py-1 text-[0.7rem] tracking-[0.15em]"
            style={{
              border: `1px solid ${rgbStr(0xc9a96e, 0.15)}`,
              color: '#8b7d6b',
              fontFamily: "'Noto Serif KR', serif",
            }}
          >
            {FORM_LABEL[book.form]}
          </span>
          {book.unescoRegistered && (
            <span
              className="inline-block px-3 py-1 text-[0.75rem] tracking-[0.15em]"
              style={{ border: '1px solid rgba(74, 144, 226, 0.3)', color: '#4a90e2' }}
            >
              UNESCO
            </span>
          )}
          {book.nationalTreasureNo && (
            <span
              className="inline-block px-3 py-1 text-[0.75rem] tracking-[0.15em]"
              style={{ border: '1px solid rgba(201, 169, 110, 0.15)', color: '#8b7d6b' }}
            >
              {book.nationalTreasureNo}
            </span>
          )}
        </div>

        {/* Title */}
        <h2
          className="text-[1.7rem] font-light leading-tight mb-1"
          style={{ fontFamily: "'Cormorant Garamond', serif", color: PARCH }}
        >
          {book.title}
        </h2>
        <p
          className="text-[0.7rem] mb-1"
          style={{ fontFamily: "'Cormorant Garamond', serif", color: '#8b7d6b' }}
        >
          {book.titleEn}
        </p>
        <p className="text-[0.75rem] italic mb-4" style={{ color: '#8b7d6b' }}>
          {book.author}
        </p>

        {/* Description */}
        <div
          className="text-[0.78rem] leading-[1.85] mb-5 pt-4"
          style={{ color: '#9b8e7e', borderTop: '1px solid rgba(201, 169, 110, 0.06)' }}
        >
          <p className="mb-3">{book.description}</p>
          <p className="text-[0.7rem]" style={{ color: '#6b5d4d' }}>
            <strong>의의:</strong> {book.significance}
          </p>
        </div>

        {/* Specifications — 크기·재질·형태 (모든 필드 노출) */}
        <div className="grid grid-cols-2 gap-3 mb-5 text-[0.68rem]" style={{ color: '#6b5d4d' }}>
          <div>
            <div className="text-[0.75rem] tracking-[0.15em] mb-1" style={{ color: '#4a3f33' }}>
              크기
            </div>
            {book.dimensions}
          </div>
          <div>
            <div className="text-[0.75rem] tracking-[0.15em] mb-1" style={{ color: '#4a3f33' }}>
              재질
            </div>
            {book.material}
          </div>
          <div>
            <div className="text-[0.75rem] tracking-[0.15em] mb-1" style={{ color: '#4a3f33' }}>
              형태
            </div>
            {FORM_LABEL[book.form]}
          </div>
          <div>
            <div className="text-[0.75rem] tracking-[0.15em] mb-1" style={{ color: '#4a3f33' }}>
              시작가
            </div>
            {formatKRW(book.startingBid)}
          </div>
        </div>

        {/* Auction box */}
        <div
          className="relative p-5 mb-4 rounded-sm overflow-hidden"
          style={{
            background: 'rgba(201, 169, 110, 0.03)',
            border: '1px solid rgba(201, 169, 110, 0.08)',
          }}
        >
          {/* gold-dust burst overlay (입찰 피드백) */}
          {burst && <GoldDustBurst key={burst.id} onDone={clearBurst} />}

          <div className="relative z-[1]">
            <div className="text-[0.75rem] tracking-[0.2em] mb-1" style={{ color: '#6b5d4d' }}>
              현재 최고 입찰가
            </div>
            <div
              className="text-[2.2rem] font-semibold"
              style={{ fontFamily: "'Cormorant Garamond', serif", color: GOLD }}
            >
              {formatKRW(book.currentBid)}
            </div>

            <AuctionTimer />

            <div className="flex gap-2 mt-3">
              <input
                className="flex-1 py-2.5 px-3 text-[0.9rem] outline-none transition-colors"
                style={{
                  background: 'rgba(10, 8, 6, 0.6)',
                  border: '1px solid rgba(201, 169, 110, 0.15)',
                  color: PARCH,
                  fontFamily: "'Cormorant Garamond', serif",
                }}
                placeholder="입찰가 입력"
                inputMode="numeric"
                value={bidDraft}
                onChange={(e) => setBidDraft(e.target.value)}
                onFocus={(e) => {
                  e.target.style.borderColor = GOLD;
                  // 모바일: 소프트 키보드가 input을 가리지 않도록 가시영역으로 스크롤.
                  // 패널은 overflow-y-auto이므로 패널 내부 스크롤로 접근 가능.
                  if (mobile) {
                    const el = e.target;
                    window.setTimeout(
                      () => el.scrollIntoView({ block: 'center', behavior: 'smooth' }),
                      300,
                    );
                  }
                }}
                onBlur={(e) => (e.target.style.borderColor = 'rgba(201, 169, 110, 0.15)')}
              />
              <button
                onClick={handleBid}
                className="py-2.5 px-6 text-[0.78rem] font-semibold tracking-[0.08em] transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0"
                style={{
                  background: `linear-gradient(135deg, ${GOLD}, ${GOLD_DEEP})`,
                  border: 'none',
                  color: '#0a0806',
                  fontFamily: "'Noto Serif KR', serif",
                  animation: bidPulse ? 'goseorak-bidpulse 0.6s ease-out' : undefined,
                }}
              >
                입찰
              </button>
            </div>
            <div className="text-[0.6rem] mt-2 tracking-[0.1em]" style={{ color: '#4a3f33' }}>
              최소 입찰 기준 {formatKRW(minNext)}
            </div>
          </div>
        </div>

        {/* Bid history */}
        <div>
          <h4 className="text-[0.75rem] tracking-[0.2em] mb-3" style={{ color: '#6b5d4d' }}>
            입찰 내역
          </h4>
          {book.bidHistory.map((bid, i) => (
            <div
              key={i}
              className="flex justify-between items-center py-2.5"
              style={{
                borderBottom: '1px solid rgba(201, 169, 110, 0.04)',
                fontSize: '0.73rem',
              }}
            >
              <span style={{ color: '#8b7d6b' }}>{bid.bidder}</span>
              <div className="text-right">
                <span className="font-semibold" style={{ color: GOLD }}>
                  {formatKRW(bid.amount)}
                </span>
                <span className="block text-[0.75rem]" style={{ color: '#4a3f33' }}>
                  {bid.timestamp}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom decorative */}
        <div className="flex items-center justify-center gap-3 mt-8 mb-4">
          <div className="w-6 h-[1px]" style={{ background: '#2a2218' }} />
          <div className="w-1 h-1 rotate-45" style={{ border: '1px solid #c9a96e33' }} />
          <div className="w-6 h-[1px]" style={{ background: '#2a2218' }} />
        </div>
      </div>
    </>
  );
}

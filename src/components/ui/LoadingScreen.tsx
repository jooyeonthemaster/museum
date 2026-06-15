'use client';

// ════════════════════════════════════════════════════════════════
//  古書閣 — LoadingScreen (한옥 보고 톤 로딩)
//  먹(ink) 바탕 + 한지 결 + 금(brass) 획이 그려지는 로고 모션.
//  ★무회귀: 원본 dismiss 로직(store.isLoaded → 1500ms 후 visible=false →
//  return null) 보존. 씬을 영구히 가리지 않는다. galleryStore의
//  isLoaded / loadProgress / setLoaded / setLoadProgress 사용.
//  금지 준수: 보라 그라데이션·순백 평면·형광색·Inter/Roboto/Arial 없음.
// ════════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react';
import { useGalleryStore } from '@/stores/galleryStore';
import { CSS } from '@/lib/constants';

// 단계별 한글/영문 카피 (먹빛 보고의 채비)
const PHASES = [
  { en: 'OPENING THE ARCHIVE', ko: '보고(寶庫)의 문을 엽니다' },
  { en: 'PREPARING THE HALLS', ko: '전시실을 정돈합니다' },
  { en: 'KINDLING THE LANTERNS', ko: '등롱에 불을 밝힙니다' },
  { en: 'UNROLLING THE VOLUMES', ko: '고서를 펼칩니다' },
  { en: 'READY', ko: '준비되었습니다' },
];

function phaseFor(p: number) {
  if (p < 22) return PHASES[0];
  if (p < 46) return PHASES[1];
  if (p < 70) return PHASES[2];
  if (p < 96) return PHASES[3];
  return PHASES[4];
}

export default function LoadingScreen() {
  const isLoaded = useGalleryStore((s) => s.isLoaded);
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);
  const [mounted, setMounted] = useState(false);

  // Mark mounted so entrance transitions only fire client-side (SSR-safe).
  useEffect(() => {
    const r = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(r);
  }, []);

  // ── Simulated load (original cadence preserved) ──
  useEffect(() => {
    let done = false;
    const interval = setInterval(() => {
      setProgress((p) => {
        const next = p + Math.random() * 12 + 5;
        if (next >= 100) {
          if (!done) {
            done = true;
            clearInterval(interval);
            // Defer store update to avoid setState-during-render
            queueMicrotask(() => {
              const s = useGalleryStore.getState();
              s.setLoadProgress(100);
              s.setLoaded(true);
            });
          }
          return 100;
        }
        return next;
      });
    }, 200);
    return () => clearInterval(interval);
  }, []);

  // Mirror local progress into the shared store (so loadProgress is live).
  useEffect(() => {
    useGalleryStore.getState().setLoadProgress(Math.min(progress, 100));
  }, [progress]);

  // ── Dismiss (original logic preserved) ──
  useEffect(() => {
    if (isLoaded) {
      const t = setTimeout(() => setVisible(false), 1500);
      return () => clearTimeout(t);
    }
  }, [isLoaded]);

  if (!visible) return null;

  const phase = phaseFor(progress);
  const pct = Math.min(progress, 100);

  return (
    <div
      className={`fixed inset-0 z-[1000] flex flex-col items-center justify-center overflow-hidden transition-opacity duration-[1200ms] ${
        isLoaded ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        // 먹빛 깊은 바닥 + 따뜻한 등불 광채. 순백/보라 없음.
        background:
          'radial-gradient(120% 90% at 50% 38%, #1a120a 0%, #0d0905 52%, #070402 100%)',
      }}
    >
      {/* ── 한지 결 텍스처 (CSS 절차적, SSR-safe, 단색 평면 추방) ── */}
      <div className="hanji-grain pointer-events-none absolute inset-0" aria-hidden />
      {/* ── 등불 비네팅 (가장자리로 떨어지는 따뜻한 빛) ── */}
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          background:
            'radial-gradient(80% 60% at 50% 40%, rgba(255,207,138,0.10) 0%, rgba(255,207,138,0) 55%), radial-gradient(140% 120% at 50% 50%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.55) 100%)',
        }}
      />
      {/* ── 떠다니는 금가루 먼지 (느린 부유) ── */}
      <div className="motes pointer-events-none absolute inset-0" aria-hidden>
        {MOTES.map((m, i) => (
          <span
            key={i}
            className="mote"
            style={{
              left: `${m.x}%`,
              top: `${m.y}%`,
              width: `${m.s}px`,
              height: `${m.s}px`,
              animationDuration: `${m.d}s`,
              animationDelay: `${m.delay}s`,
              opacity: m.o,
            }}
          />
        ))}
      </div>

      {/* ── 로고 블록 ── */}
      <div
        className="relative flex flex-col items-center"
        style={{
          transform: mounted ? 'translateY(0)' : 'translateY(14px)',
          opacity: mounted ? 1 : 0,
          transition: 'opacity 1100ms ease, transform 1100ms cubic-bezier(0.16,1,0.3,1)',
        }}
      >
        {/* 古書閣 — 획이 그려지는 캘리그래피 (SVG stroke draw) */}
        <svg
          width="360"
          height="132"
          viewBox="0 0 360 132"
          className="mb-1 brush"
          role="img"
          aria-label="古書閣 Goseorak"
        >
          <defs>
            <linearGradient id="gx-ink" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={CSS.goldBright} />
              <stop offset="55%" stopColor={CSS.gold} />
              <stop offset="100%" stopColor="#8a6f3e" />
            </linearGradient>
          </defs>
          <text
            x="180"
            y="92"
            textAnchor="middle"
            className="brush-text"
            style={{
              fontFamily: "'Noto Serif KR', serif",
              fontSize: '86px',
              fontWeight: 700,
              letterSpacing: '0.14em',
            }}
          >
            古書閣
          </text>
        </svg>

        {/* 금 세리프 부제 */}
        <p
          className="subtitle mt-3 text-[0.66rem]"
          style={{
            fontFamily: "'Cormorant Garamond', serif",
            color: '#b89c70',
            letterSpacing: '0.42em',
            paddingLeft: '0.42em',
          }}
        >
          GOSEORAK · RARE BOOK AUCTION GALLERY
        </p>

        {/* 주칠 인장(印) 라인 */}
        <div className="mt-7 flex items-center gap-4">
          <span
            className="h-px"
            style={{
              width: 54,
              background:
                'linear-gradient(90deg, transparent, rgba(201,169,110,0.0), rgba(201,169,110,0.6))',
            }}
          />
          <span
            className="grid place-items-center"
            style={{
              width: 22,
              height: 22,
              borderRadius: 3,
              background: CSS.lacquer,
              boxShadow:
                '0 0 0 1px rgba(232,200,120,0.35), inset 0 0 6px rgba(0,0,0,0.4)',
              transform: 'rotate(45deg)',
            }}
          >
            <span
              style={{
                fontFamily: "'Noto Serif KR', serif",
                color: '#f3e6c8',
                fontSize: 11,
                fontWeight: 700,
                transform: 'rotate(-45deg)',
                lineHeight: 1,
              }}
            >
              書
            </span>
          </span>
          <span
            className="h-px"
            style={{
              width: 54,
              background:
                'linear-gradient(90deg, rgba(201,169,110,0.6), rgba(201,169,110,0.0), transparent)',
            }}
          />
        </div>
      </div>

      {/* ── 진척 바 (가는 금 실) ── */}
      <div
        className="relative mt-12 h-px overflow-hidden"
        style={{
          width: 260,
          background: 'rgba(201,169,110,0.14)',
        }}
      >
        <div
          className="h-full"
          style={{
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${CSS.gold}, ${CSS.goldBright})`,
            boxShadow: '0 0 8px rgba(232,200,120,0.6)',
            transition: 'width 320ms cubic-bezier(0.22,1,0.36,1)',
          }}
        />
        {/* 빛 스윕 */}
        <span className="sweep" aria-hidden />
      </div>

      {/* 단계 카피 (한/영) + 퍼센트 */}
      <div className="mt-6 flex flex-col items-center gap-1">
        <p
          className="text-[0.62rem]"
          style={{
            fontFamily: "'Cormorant Garamond', serif",
            color: '#a89478',
            letterSpacing: '0.34em',
            paddingLeft: '0.34em',
          }}
        >
          {phase.en}
        </p>
        <p
          className="text-[0.72rem]"
          style={{
            fontFamily: "'Noto Serif KR', serif",
            color: '#cdb88f',
            letterSpacing: '0.16em',
          }}
        >
          {phase.ko}
          <span style={{ color: '#7e6c52', marginLeft: '0.9em', fontVariantNumeric: 'tabular-nums' }}>
            {Math.round(pct)}%
          </span>
        </p>
      </div>

      {/* ── scoped 모션 / 한지 결 (SSR-safe: 전부 CSS) ── */}
      <style>{`
        /* 한지 섬유 결: 미세한 가로/세로 가닥 + 얼룩, 따뜻한 톤 */
        .hanji-grain {
          opacity: 0.5;
          mix-blend-mode: soft-light;
          background-image:
            repeating-linear-gradient(0deg, rgba(239,228,207,0.05) 0px, rgba(239,228,207,0.05) 1px, transparent 1px, transparent 3px),
            repeating-linear-gradient(90deg, rgba(120,90,55,0.04) 0px, rgba(120,90,55,0.04) 1px, transparent 1px, transparent 4px),
            radial-gradient(60% 50% at 30% 25%, rgba(180,140,90,0.10), transparent 70%),
            radial-gradient(50% 60% at 75% 70%, rgba(140,100,60,0.08), transparent 70%);
          animation: grainDrift 22s ease-in-out infinite alternate;
        }
        @keyframes grainDrift {
          from { transform: translate3d(0,0,0) scale(1.02); }
          to   { transform: translate3d(-1.2%, -1.6%, 0) scale(1.06); }
        }

        /* 획 그려지기: 금색 외곽선이 그려진 뒤 금으로 채워짐 */
        .brush-text {
          fill: url(#gx-ink);
          stroke: ${CSS.goldBright};
          stroke-width: 1.1px;
          stroke-linejoin: round;
          stroke-linecap: round;
          fill-opacity: 0;
          stroke-dasharray: 760;
          stroke-dashoffset: 760;
          animation:
            drawStroke 2200ms cubic-bezier(0.65,0,0.35,1) forwards,
            inkFill 1400ms ease-out 1500ms forwards;
          filter: drop-shadow(0 2px 10px rgba(232,200,120,0.18));
        }
        @keyframes drawStroke {
          to { stroke-dashoffset: 0; }
        }
        @keyframes inkFill {
          from { fill-opacity: 0; }
          to   { fill-opacity: 1; }
        }
        .brush { animation: brushBreathe 7s ease-in-out 3.4s infinite; }
        @keyframes brushBreathe {
          0%,100% { transform: translateY(0); }
          50%     { transform: translateY(-2px); }
        }

        .subtitle {
          opacity: 0;
          animation: fadeUp 1200ms ease 1700ms forwards;
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 0.95; transform: translateY(0); }
        }

        /* 진척 바 빛 스윕 */
        .sweep {
          position: absolute;
          inset: 0;
          background: linear-gradient(90deg, transparent, rgba(255,231,176,0.55), transparent);
          width: 40%;
          transform: translateX(-120%);
          animation: sweep 2.6s ease-in-out infinite;
        }
        @keyframes sweep {
          0%   { transform: translateX(-120%); }
          60%  { transform: translateX(320%); }
          100% { transform: translateX(320%); }
        }

        /* 금가루 먼지 부유 */
        .mote {
          position: absolute;
          border-radius: 9999px;
          background: radial-gradient(circle, rgba(255,224,170,0.95), rgba(201,169,110,0));
          animation-name: floatMote;
          animation-timing-function: ease-in-out;
          animation-iteration-count: infinite;
          will-change: transform, opacity;
        }
        @keyframes floatMote {
          0%   { transform: translate3d(0,0,0); }
          50%  { transform: translate3d(6px,-22px,0); }
          100% { transform: translate3d(-4px,-44px,0); opacity: 0; }
        }

        @media (prefers-reduced-motion: reduce) {
          .hanji-grain, .brush, .sweep, .mote { animation: none !important; }
          .brush-text {
            stroke-dashoffset: 0;
            fill-opacity: 1;
            animation: none !important;
          }
          .subtitle { opacity: 0.95; animation: none !important; }
        }
      `}</style>
    </div>
  );
}

// Pre-seeded mote layout (deterministic, module-level — no document access).
const MOTES = [
  { x: 18, y: 70, s: 3, d: 9, delay: 0, o: 0.5 },
  { x: 32, y: 82, s: 2, d: 11, delay: 1.5, o: 0.4 },
  { x: 47, y: 76, s: 4, d: 8, delay: 0.6, o: 0.55 },
  { x: 61, y: 84, s: 2, d: 12, delay: 2.2, o: 0.38 },
  { x: 73, y: 72, s: 3, d: 10, delay: 1.0, o: 0.5 },
  { x: 84, y: 80, s: 2, d: 13, delay: 3.0, o: 0.35 },
  { x: 26, y: 60, s: 2, d: 14, delay: 2.6, o: 0.32 },
  { x: 55, y: 64, s: 3, d: 9.5, delay: 0.3, o: 0.46 },
  { x: 68, y: 58, s: 2, d: 12.5, delay: 1.8, o: 0.3 },
  { x: 40, y: 88, s: 3, d: 10.5, delay: 0.9, o: 0.5 },
  { x: 12, y: 55, s: 2, d: 15, delay: 3.4, o: 0.28 },
  { x: 90, y: 62, s: 2, d: 11.5, delay: 2.0, o: 0.3 },
] as const;

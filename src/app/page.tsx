import Link from 'next/link';

// ════════════════════════════════════════════════════════════════
//  古書閣 — Landing (cinematic 한옥 보고 톤)
//  CSS-only 사실감 배경: 미세 한지 그라데이션 + 단청 액센트 라인 +
//  은은한 금빛 광원 + 비네팅 + 미세 등장 모션. JS/브라우저 API 불필요 →
//  서버 컴포넌트 유지(하이드레이션·SSR 안전). 보라/순백/형광 금지.
// ════════════════════════════════════════════════════════════════

// — 팔레트(CSS 문자열). lib/constants CSS 토큰과 정합. —
const C = {
  bg: '#080604',
  bgEdge: '#040302',
  gold: '#c9a96e',
  goldBright: '#e8c878',
  goldDeep: '#9a7c44',
  parchment: '#efe4cf',
  lacquer: '#8c2f23',
  teal: '#2e7d6b',
  navy: '#2d4a7a',
  ink: '#15100b',
};

// 데이터(books.ts)와 정합한 대표 유물.
const FEATURED: { ko: string; tag: string }[] = [
  { ko: '직지심체요절', tag: '세계기록유산' },
  { ko: '훈민정음 해례본', tag: '국보 제70호' },
  { ko: '동의보감', tag: '세계기록유산' },
];

export default function HomePage() {
  return (
    <main
      className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden"
      style={{ background: C.bg }}
    >
      <LandingStyles />

      {/* ───────────────────────── BACKGROUND STACK ───────────────────────── */}
      {/* 1) 깊은 보고(寶庫) 베이스 — 가장자리로 떨어지는 어둠 */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background: `radial-gradient(120% 95% at 50% 18%, #1a130c 0%, ${C.bg} 46%, ${C.bgEdge} 100%)`,
        }}
      />

      {/* 2) 천창(oculus) 빛기둥 — 위에서 떨어지는 따뜻한 금빛 광원 */}
      <div
        aria-hidden
        className="absolute inset-0 gs-shaft"
        style={{
          background: `radial-gradient(46% 70% at 50% 0%, rgba(255,224,168,0.16) 0%, rgba(201,169,110,0.07) 34%, transparent 64%)`,
          mixBlendMode: 'screen',
        }}
      />

      {/* 3) 한지 결 — 미세 종이 텍스처 그라데이션(SVG 노이즈, 인라인 data-uri / SSR-safe) */}
      <div
        aria-hidden
        className="absolute inset-0 gs-hanji"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          backgroundSize: '160px 160px',
          opacity: 0.05,
          mixBlendMode: 'overlay',
        }}
      />

      {/* 4) 측면 금빛 보조 광 — 좌하/우상 은은한 등롱빛 */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(40% 50% at 8% 88%, rgba(255,207,138,0.07) 0%, transparent 60%),' +
            'radial-gradient(38% 48% at 94% 12%, rgba(201,169,110,0.06) 0%, transparent 60%)',
        }}
      />

      {/* 5) 단청 액센트 라인 — 상/하단 가는 청록·군청·금 띠 */}
      <div
        aria-hidden
        className="absolute top-0 inset-x-0 h-[2px] gs-fade-slow"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${C.teal}33 22%, ${C.gold}66 50%, ${C.navy}33 78%, transparent 100%)`,
        }}
      />
      <div
        aria-hidden
        className="absolute top-[3px] inset-x-0 h-px"
        style={{
          background: `linear-gradient(90deg, transparent, ${C.lacquer}22 50%, transparent)`,
        }}
      />
      <div
        aria-hidden
        className="absolute bottom-0 inset-x-0 h-[2px] gs-fade-slow"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${C.navy}33 22%, ${C.gold}55 50%, ${C.teal}33 78%, transparent 100%)`,
        }}
      />

      {/* 6) 비네팅 — 시네마틱 가장자리 차폐 */}
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(130% 130% at 50% 42%, transparent 52%, rgba(4,3,2,0.55) 84%, rgba(0,0,0,0.82) 100%)',
        }}
      />

      {/* ───────────────────────── CONTENT ───────────────────────── */}
      <div className="relative z-10 px-6 text-center">
        {/* 상단 장식 — 마름모 엠블럼 */}
        <div className="gs-in flex items-center justify-center gap-4 mb-11" style={{ animationDelay: '0.05s' }}>
          <span className="h-px w-14" style={{ background: `linear-gradient(90deg, transparent, ${C.gold}55)` }} />
          <span
            className="block h-2.5 w-2.5 rotate-45"
            style={{ border: `1px solid ${C.gold}66`, boxShadow: `0 0 12px ${C.gold}33` }}
          />
          <span className="h-px w-14" style={{ background: `linear-gradient(90deg, ${C.gold}55, transparent)` }} />
        </div>

        {/* 타이틀 — 古書閣 */}
        <h1
          className="gs-rise mb-3 font-light leading-none"
          style={{
            animationDelay: '0.12s',
            fontFamily: "'Noto Serif KR', serif",
            fontSize: 'clamp(4rem, 13vw, 7.5rem)',
            letterSpacing: '0.42em',
            paddingLeft: '0.42em',
            color: C.parchment,
            background: `linear-gradient(180deg, ${C.goldBright} 0%, ${C.gold} 48%, ${C.goldDeep} 100%)`,
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            textShadow: `0 0 70px rgba(201,169,110,0.22)`,
            filter: 'drop-shadow(0 2px 18px rgba(154,124,68,0.28))',
          }}
        >
          古書閣
        </h1>

        {/* 로마자 + 부제 */}
        <p
          className="gs-in mb-2"
          style={{
            animationDelay: '0.22s',
            fontFamily: "'Cormorant Garamond', serif",
            fontSize: 'clamp(0.7rem, 1.3vw, 0.82rem)',
            letterSpacing: '0.62em',
            paddingLeft: '0.62em',
            color: C.gold,
          }}
        >
          GOSEORAK
        </p>
        <p
          className="gs-in mb-12"
          style={{
            animationDelay: '0.3s',
            fontFamily: "'Cormorant Garamond', serif",
            fontSize: 'clamp(0.58rem, 1vw, 0.66rem)',
            letterSpacing: '0.42em',
            paddingLeft: '0.42em',
            color: '#6e5f4d',
          }}
        >
          RARE&nbsp;BOOK&nbsp;AUCTION&nbsp;GALLERY
        </p>

        {/* 헤어라인 디바이더 */}
        <div
          className="gs-in mx-auto mb-9 h-px w-40"
          style={{
            animationDelay: '0.36s',
            background: `linear-gradient(90deg, transparent, ${C.gold}4d 50%, transparent)`,
          }}
        />

        {/* 부제 카피 */}
        <p
          className="gs-in mb-4"
          style={{
            animationDelay: '0.4s',
            fontFamily: "'Noto Serif KR', serif",
            fontSize: 'clamp(0.95rem, 1.7vw, 1.12rem)',
            fontWeight: 400,
            letterSpacing: '0.16em',
            color: '#cbb893',
          }}
        >
          천년의 지혜가 숨 쉬는 공간
        </p>
        <p
          className="gs-in mx-auto mb-14 max-w-lg leading-relaxed"
          style={{
            animationDelay: '0.46s',
            fontFamily: "'Noto Serif KR', serif",
            fontSize: 'clamp(0.74rem, 1.3vw, 0.82rem)',
            fontWeight: 300,
            letterSpacing: '0.06em',
            color: '#8a7c68',
          }}
        >
          한국의 가장 귀중한 고서 12점을 3D 가상 갤러리에서 감상하고,
          <br />
          실시간 경매에 참여하세요.
        </p>

        {/* CTA — 갤러리 입장 */}
        <div className="gs-in" style={{ animationDelay: '0.54s' }}>
          <Link href="/gallery" aria-label="갤러리 입장">
            <button
              type="button"
              className="gs-cta group relative cursor-pointer overflow-hidden px-14 py-4 transition-transform duration-500 hover:-translate-y-[3px]"
              style={{
                fontFamily: "'Noto Serif KR', serif",
                fontSize: '0.8rem',
                fontWeight: 600,
                letterSpacing: '0.28em',
                paddingRight: 'calc(3.5rem - 0.28em)',
                color: C.ink,
                background: `linear-gradient(135deg, ${C.goldBright} 0%, ${C.gold} 50%, ${C.goldDeep} 100%)`,
                boxShadow: `0 10px 34px -12px rgba(201,169,110,0.5), inset 0 1px 0 rgba(255,240,205,0.6)`,
              }}
            >
              {/* 광택 스윕 */}
              <span aria-hidden className="gs-sheen pointer-events-none absolute inset-0" />
              <span className="relative">갤러리 입장</span>
            </button>
          </Link>
        </div>

        {/* 컨트롤 힌트 */}
        <p
          className="gs-in mt-7"
          style={{
            animationDelay: '0.62s',
            fontFamily: "'Cormorant Garamond', serif",
            fontSize: '0.62rem',
            letterSpacing: '0.22em',
            color: '#574a3b',
          }}
        >
          WASD 이동 · 마우스 시점 · 클릭 상호작용
        </p>

        {/* Featured books */}
        <div className="gs-in mt-20 flex flex-wrap items-start justify-center gap-x-12 gap-y-8" style={{ animationDelay: '0.72s' }}>
          {FEATURED.map(({ ko, tag }) => (
            <div key={ko} className="gs-book group text-center">
              <span
                className="mx-auto mb-3 block h-9 w-px transition-all duration-500 group-hover:h-12"
                style={{ background: `linear-gradient(180deg, ${C.gold}55, transparent)` }}
              />
              <p
                className="transition-colors duration-500"
                style={{
                  fontFamily: "'Noto Serif KR', serif",
                  fontSize: '0.82rem',
                  fontWeight: 400,
                  letterSpacing: '0.08em',
                  color: '#a8967a',
                }}
              >
                {ko}
              </p>
              <p
                className="mt-1.5"
                style={{
                  fontFamily: "'Cormorant Garamond', serif",
                  fontSize: '0.56rem',
                  letterSpacing: '0.2em',
                  textTransform: 'uppercase',
                  color: '#5e503f',
                }}
              >
                {tag}
              </p>
            </div>
          ))}
        </div>

        {/* 하단 카피 */}
        <div className="gs-in mt-16 flex items-center justify-center gap-4" style={{ animationDelay: '0.82s' }}>
          <span className="h-px w-10" style={{ background: `linear-gradient(90deg, transparent, ${C.gold}26)` }} />
          <p
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontSize: '0.54rem',
              letterSpacing: '0.34em',
              color: '#4a3f33',
            }}
          >
            12&nbsp;RARE&nbsp;BOOKS · 5&nbsp;GALLERIES · LIVE&nbsp;AUCTION
          </p>
          <span className="h-px w-10" style={{ background: `linear-gradient(90deg, ${C.gold}26, transparent)` }} />
        </div>
      </div>
    </main>
  );
}

// ── Scoped CSS (keyframes + 미세 등장 모션). globals.css 무수정. ──
function LandingStyles() {
  return (
    <style>{`
      @keyframes gsIn {
        from { opacity: 0; transform: translateY(14px); }
        to   { opacity: 1; transform: translateY(0); }
      }
      @keyframes gsRise {
        from { opacity: 0; transform: translateY(26px) scale(0.985); filter: blur(6px); }
        to   { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
      }
      @keyframes gsFade {
        0%, 100% { opacity: 0.4; }
        50%      { opacity: 0.85; }
      }
      @keyframes gsShaft {
        0%, 100% { opacity: 0.78; transform: translateY(0); }
        50%      { opacity: 1; transform: translateY(-1.5%); }
      }
      @keyframes gsSheen {
        0%   { transform: translateX(-160%) skewX(-18deg); }
        60%  { transform: translateX(160%) skewX(-18deg); }
        100% { transform: translateX(160%) skewX(-18deg); }
      }
      .gs-in   { opacity: 0; animation: gsIn 0.9s cubic-bezier(0.22,0.61,0.36,1) forwards; }
      .gs-rise { opacity: 0; animation: gsRise 1.25s cubic-bezier(0.16,0.84,0.3,1) forwards; }
      .gs-fade-slow { animation: gsFade 7s ease-in-out infinite; }
      .gs-shaft { animation: gsShaft 9s ease-in-out infinite; }
      .gs-hanji { background-repeat: repeat; }
      .gs-cta:hover { box-shadow: 0 16px 42px -10px rgba(201,169,110,0.62), inset 0 1px 0 rgba(255,240,205,0.7); }
      .gs-sheen {
        background: linear-gradient(105deg, transparent 38%, rgba(255,248,225,0.55) 50%, transparent 62%);
        transform: translateX(-160%) skewX(-18deg);
      }
      .gs-cta:hover .gs-sheen { animation: gsSheen 1.1s ease-out; }
      .gs-book { transition: transform 0.5s cubic-bezier(0.22,0.61,0.36,1); }
      .gs-book:hover { transform: translateY(-4px); }
      .gs-book:hover p:first-of-type { color: ${C.goldBright}; }
      @media (prefers-reduced-motion: reduce) {
        .gs-in, .gs-rise { animation-duration: 0.01ms; opacity: 1; }
        .gs-fade-slow, .gs-shaft { animation: none; }
        .gs-cta:hover .gs-sheen { animation: none; }
      }
    `}</style>
  );
}

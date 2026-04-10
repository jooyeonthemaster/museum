import Link from 'next/link';

export default function HomePage() {
  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden"
      style={{ background: '#080604' }}
    >
      {/* Background gradient */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          background:
            'radial-gradient(ellipse at 50% 40%, rgba(201, 169, 110, 0.08) 0%, transparent 70%)',
        }}
      />

      {/* Decorative top line */}
      <div
        className="absolute top-0 left-0 right-0 h-[1px]"
        style={{
          background:
            'linear-gradient(90deg, transparent, rgba(201,169,110,0.15), transparent)',
        }}
      />

      {/* Content */}
      <div className="relative z-10 text-center px-4">
        {/* Decorative element */}
        <div className="flex items-center justify-center gap-4 mb-12">
          <div className="w-12 h-[1px]" style={{ background: '#c9a96e33' }} />
          <div
            className="w-2 h-2 rotate-45"
            style={{ border: '1px solid #c9a96e44' }}
          />
          <div className="w-12 h-[1px]" style={{ background: '#c9a96e33' }} />
        </div>

        {/* Title */}
        <h1
          className="text-[4.5rem] md:text-[6rem] font-light tracking-[0.5em] mb-4"
          style={{
            fontFamily: "'Cormorant Garamond', serif",
            color: '#c9a96e',
            textShadow: '0 0 60px rgba(201, 169, 110, 0.15)',
          }}
        >
          古書閣
        </h1>

        <p
          className="text-[0.75rem] tracking-[0.5em] mb-3"
          style={{
            fontFamily: "'Cormorant Garamond', serif",
            color: '#6b5d4d',
          }}
        >
          GOSEORAK
        </p>

        <p
          className="text-[0.65rem] tracking-[0.35em] mb-16"
          style={{
            fontFamily: "'Cormorant Garamond', serif",
            color: '#4a3f33',
          }}
        >
          RARE BOOK AUCTION GALLERY
        </p>

        {/* Subtitle */}
        <p
          className="text-[0.85rem] leading-relaxed mb-4 max-w-md mx-auto"
          style={{
            fontFamily: "'Noto Serif KR', serif",
            color: '#8b7d6b',
            fontWeight: 300,
          }}
        >
          천년의 지혜가 숨 쉬는 공간
        </p>
        <p
          className="text-[0.7rem] leading-relaxed mb-16 max-w-lg mx-auto"
          style={{
            fontFamily: "'Noto Serif KR', serif",
            color: '#5a4f43',
            fontWeight: 300,
          }}
        >
          한국의 가장 귀중한 고서 12점을 3D 가상 갤러리에서 감상하고,
          <br />
          실시간 경매에 참여하세요.
        </p>

        {/* CTA */}
        <Link href="/gallery">
          <button
            className="group relative px-12 py-4 text-[0.78rem] tracking-[0.25em] font-semibold transition-all duration-500 hover:-translate-y-1 cursor-pointer"
            style={{
              fontFamily: "'Noto Serif KR', serif",
              color: '#0a0806',
              background: 'linear-gradient(135deg, #c9a96e, #a8893e)',
              border: 'none',
            }}
          >
            갤러리 입장
          </button>
        </Link>

        <p
          className="mt-6 text-[0.58rem] tracking-[0.15em]"
          style={{ color: '#3a3228' }}
        >
          WASD 이동 · 마우스 시점 · 클릭 상호작용
        </p>

        {/* Featured books */}
        <div className="mt-20 flex items-center justify-center gap-8">
          {['직지심체요절', '훈민정음', '동의보감'].map((title) => (
            <div key={title} className="text-center">
              <div
                className="w-[1px] h-8 mx-auto mb-3"
                style={{ background: '#c9a96e22' }}
              />
              <p
                className="text-[0.6rem] tracking-[0.1em]"
                style={{
                  fontFamily: "'Noto Serif KR', serif",
                  color: '#4a3f33',
                }}
              >
                {title}
              </p>
            </div>
          ))}
        </div>

        {/* Bottom */}
        <div className="mt-16 flex items-center justify-center gap-4">
          <div className="w-8 h-[1px]" style={{ background: '#2a2218' }} />
          <p
            className="text-[0.5rem] tracking-[0.3em]"
            style={{ color: '#2a2218' }}
          >
            12 RARE BOOKS · 5 GALLERIES · LIVE AUCTION
          </p>
          <div className="w-8 h-[1px]" style={{ background: '#2a2218' }} />
        </div>
      </div>
    </main>
  );
}

'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useAuctionStore } from '@/stores/auctionStore';
import { formatKRW } from '@/data/books';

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
            className="text-[1.5rem] font-semibold"
            style={{
              fontFamily: "'Cormorant Garamond', serif",
              color: '#e8dcc8',
            }}
          >
            {pad(v)}
          </div>
          <div
            className="text-[0.5rem] tracking-[0.15em]"
            style={{ color: '#6b5d4d' }}
          >
            {l}
          </div>
        </div>
      ))}
    </div>
  );
}

function BookPreview() {
  const book = useAuctionStore((s) => s.selectedBook);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!book || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // Background
    ctx.fillStyle = '#0f0c09';
    ctx.fillRect(0, 0, w, h);

    // Radial glow
    const gr = ctx.createRadialGradient(w / 2, h * 0.4, 20, w / 2, h / 2, 160);
    gr.addColorStop(0, 'rgba(201, 169, 110, 0.08)');
    gr.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);

    // Book shape
    const bw = 100;
    const bh = 180;
    const bx = w / 2 - bw / 2;
    const by = (h - bh) / 2;

    const r = (book.coverColor >> 16) & 0xff;
    const g = (book.coverColor >> 8) & 0xff;
    const b = book.coverColor & 0xff;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(bx + 5, by + 5, bw, bh);

    // Cover
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(bx, by, bw, bh);

    // Spine shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(bx, by, 8, bh);

    // Pages edge
    ctx.fillStyle = '#d4c8a8';
    ctx.fillRect(bx + bw, by + 3, 6, bh - 6);

    // Gold border
    ctx.strokeStyle = '#c9a96e';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx + 14, by + 14, bw - 28, bh - 28);

    // Inner frame
    ctx.strokeStyle = '#c9a96e88';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(bx + 20, by + 20, bw - 40, bh - 40);

    // Title characters
    ctx.fillStyle = '#c9a96e';
    ctx.font = '15px serif';
    ctx.textAlign = 'center';
    const chars = book.title.split('').slice(0, 8);
    chars.forEach((ch, i) => {
      ctx.fillText(ch, w / 2, by + 40 + i * 18);
    });

    // Spine gold lines
    [0.25, 0.5, 0.75].forEach((t) => {
      ctx.fillStyle = '#c9a96e';
      ctx.fillRect(bx + 1, by + bh * t - 1, 6, 2);
    });
  }, [book]);

  return (
    <div
      className="w-full h-[220px] mb-5 flex items-center justify-center overflow-hidden rounded-sm"
      style={{
        background: '#0f0c09',
        border: '1px solid rgba(201, 169, 110, 0.06)',
      }}
    >
      <canvas ref={canvasRef} width={420} height={220} className="w-full h-full" />
    </div>
  );
}

export default function BookInfoPanel() {
  const book = useAuctionStore((s) => s.selectedBook);
  const isPanelOpen = useAuctionStore((s) => s.isPanelOpen);
  const closePanel = useAuctionStore((s) => s.closePanel);
  const bidDraft = useAuctionStore((s) => s.bidDraft);
  const setBidDraft = useAuctionStore((s) => s.setBidDraft);

  const handleBid = useCallback(() => {
    if (!book || !bidDraft) return;
    // TODO: Connect to Supabase for real bidding
    alert(`입찰 접수: ${book.title} — ${bidDraft}`);
    setBidDraft('');
  }, [book, bidDraft, setBidDraft]);

  // ESC to close
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isPanelOpen) {
        closePanel();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isPanelOpen, closePanel]);

  if (!book) return null;

  return (
    <>
      {/* Backdrop — tap to close on mobile */}
      {isPanelOpen && (
        <div
          className="fixed inset-0 z-[99]"
          style={{ background: 'rgba(0,0,0,0.4)' }}
          onClick={closePanel}
        />
      )}

      <div
        className={`fixed top-0 h-screen z-[100] overflow-y-auto transition-all duration-500 w-full sm:w-[480px] ${
          isPanelOpen ? 'right-0' : '-right-full sm:-right-[520px]'
        }`}
        style={{
          maxWidth: '100vw',
          background:
            'linear-gradient(135deg, rgba(18, 14, 10, 0.97), rgba(28, 22, 16, 0.97))',
          backdropFilter: 'blur(24px)',
          borderLeft: '1px solid rgba(201, 169, 110, 0.12)',
          padding: '1.5rem 1.25rem',
          paddingTop: 'calc(1.5rem + var(--sai-top, 0px))',
          paddingRight: 'calc(1.25rem + var(--sai-right, 0px))',
          paddingBottom: 'calc(1.5rem + var(--sai-bottom, 0px))',
        }}
      >
        {/* Close button — 44px minimum touch target */}
        <button
          onClick={closePanel}
          className="absolute top-3 right-3 w-11 h-11 flex items-center justify-center transition-all duration-300 hover:bg-[rgba(201,169,110,0.1)] active:bg-[rgba(201,169,110,0.15)]"
          style={{
            border: '1px solid rgba(201, 169, 110, 0.25)',
            color: '#c9a96e',
            background: 'none',
            fontSize: '1.1rem',
            marginTop: 'var(--sai-top, 0px)',
            marginRight: 'var(--sai-right, 0px)',
          }}
        >
          ✕
        </button>

      {/* Book preview */}
      <BookPreview />

      {/* Tags */}
      <div className="flex gap-2 mb-3 flex-wrap">
        <span
          className="inline-block px-3 py-1 text-[0.75rem] tracking-[0.2em]"
          style={{
            border: '1px solid rgba(201, 169, 110, 0.2)',
            color: '#c9a96e',
            fontFamily: "'Cormorant Garamond', serif",
          }}
        >
          {book.era} · {book.year}
        </span>
        {book.unescoRegistered && (
          <span
            className="inline-block px-3 py-1 text-[0.75rem] tracking-[0.15em]"
            style={{
              border: '1px solid rgba(74, 144, 226, 0.3)',
              color: '#4a90e2',
            }}
          >
            UNESCO
          </span>
        )}
        {book.nationalTreasureNo && (
          <span
            className="inline-block px-3 py-1 text-[0.75rem] tracking-[0.15em]"
            style={{
              border: '1px solid rgba(201, 169, 110, 0.15)',
              color: '#8b7d6b',
            }}
          >
            {book.nationalTreasureNo}
          </span>
        )}
      </div>

      {/* Title */}
      <h2
        className="text-[1.7rem] font-light leading-tight mb-1"
        style={{
          fontFamily: "'Cormorant Garamond', serif",
          color: '#e8dcc8',
        }}
      >
        {book.title}
      </h2>
      <p
        className="text-[0.7rem] mb-1"
        style={{
          fontFamily: "'Cormorant Garamond', serif",
          color: '#8b7d6b',
        }}
      >
        {book.titleEn}
      </p>
      <p className="text-[0.75rem] italic mb-4" style={{ color: '#8b7d6b' }}>
        {book.author}
      </p>

      {/* Description */}
      <div
        className="text-[0.78rem] leading-[1.85] mb-5 pt-4"
        style={{
          color: '#9b8e7e',
          borderTop: '1px solid rgba(201, 169, 110, 0.06)',
        }}
      >
        <p className="mb-3">{book.description}</p>
        <p className="text-[0.7rem]" style={{ color: '#6b5d4d' }}>
          <strong>의의:</strong> {book.significance}
        </p>
      </div>

      {/* Specifications */}
      <div
        className="grid grid-cols-2 gap-3 mb-5 text-[0.68rem]"
        style={{ color: '#6b5d4d' }}
      >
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
      </div>

      {/* Auction box */}
      <div
        className="p-5 mb-4 rounded-sm"
        style={{
          background: 'rgba(201, 169, 110, 0.03)',
          border: '1px solid rgba(201, 169, 110, 0.08)',
        }}
      >
        <div
          className="text-[0.75rem] tracking-[0.2em] mb-1"
          style={{ color: '#6b5d4d' }}
        >
          현재 최고 입찰가
        </div>
        <div
          className="text-[2.2rem] font-semibold"
          style={{
            fontFamily: "'Cormorant Garamond', serif",
            color: '#c9a96e',
          }}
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
              color: '#e8dcc8',
              fontFamily: "'Cormorant Garamond', serif",
            }}
            placeholder="입찰가 입력"
            value={bidDraft}
            onChange={(e) => setBidDraft(e.target.value)}
            onFocus={(e) =>
              (e.target.style.borderColor = '#c9a96e')
            }
            onBlur={(e) =>
              (e.target.style.borderColor = 'rgba(201, 169, 110, 0.15)')
            }
          />
          <button
            onClick={handleBid}
            className="py-2.5 px-6 text-[0.78rem] font-semibold tracking-[0.08em] transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0"
            style={{
              background: 'linear-gradient(135deg, #c9a96e, #a8893e)',
              border: 'none',
              color: '#0a0806',
              fontFamily: "'Noto Serif KR', serif",
            }}
          >
            입찰
          </button>
        </div>
      </div>

      {/* Bid history */}
      <div>
        <h4
          className="text-[0.75rem] tracking-[0.2em] mb-3"
          style={{ color: '#6b5d4d' }}
        >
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
              <span
                className="font-semibold"
                style={{ color: '#c9a96e' }}
              >
                {formatKRW(bid.amount)}
              </span>
              <span
                className="block text-[0.75rem]"
                style={{ color: '#4a3f33' }}
              >
                {bid.timestamp}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom decorative */}
      <div className="flex items-center justify-center gap-3 mt-8 mb-4">
        <div className="w-6 h-[1px]" style={{ background: '#2a2218' }} />
        <div
          className="w-1 h-1 rotate-45"
          style={{ border: '1px solid #c9a96e33' }}
        />
        <div className="w-6 h-[1px]" style={{ background: '#2a2218' }} />
      </div>
      </div>
    </>
  );
}

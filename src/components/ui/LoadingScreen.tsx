'use client';

import { useEffect, useState } from 'react';
import { useGalleryStore } from '@/stores/galleryStore';

export default function LoadingScreen() {
  const isLoaded = useGalleryStore((s) => s.isLoaded);
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);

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
            queueMicrotask(() => useGalleryStore.getState().setLoaded(true));
          }
          return 100;
        }
        return next;
      });
    }, 200);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      const t = setTimeout(() => setVisible(false), 1500);
      return () => clearTimeout(t);
    }
  }, [isLoaded]);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[1000] flex flex-col items-center justify-center transition-opacity duration-[1200ms] ${
        isLoaded ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{ background: '#080604' }}
    >
      {/* Logo */}
      <h1
        className="mb-2 text-[3.2rem] font-light tracking-[0.4em]"
        style={{
          fontFamily: "'Cormorant Garamond', serif",
          color: '#c9a96e',
        }}
      >
        古 書 閣
      </h1>

      <p
        className="mb-10 text-[0.7rem] tracking-[0.3em]"
        style={{
          fontFamily: "'Cormorant Garamond', serif",
          color: '#a89478',
        }}
      >
        GOSEORAK — RARE BOOK AUCTION GALLERY
      </p>

      {/* Progress bar */}
      <div className="w-[240px] h-[1px]" style={{ background: '#4a3d2e' }}>
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${Math.min(progress, 100)}%`,
            background: 'linear-gradient(90deg, #c9a96e, #e8d5a8)',
          }}
        />
      </div>

      <p
        className="mt-6 text-[0.65rem] tracking-[0.2em]"
        style={{ color: '#9a8b75' }}
      >
        {progress < 30
          ? 'LOADING GALLERY SPACES'
          : progress < 60
            ? 'PREPARING EXHIBITIONS'
            : progress < 90
              ? 'SETTING UP LIGHTING'
              : 'READY'}
      </p>

      {/* Decorative line */}
      <div className="mt-12 flex items-center gap-4">
        <div className="w-8 h-[1px]" style={{ background: '#4a3d2e' }} />
        <div
          className="w-1.5 h-1.5 rotate-45"
          style={{ border: '1px solid #c9a96e77' }}
        />
        <div className="w-8 h-[1px]" style={{ background: '#4a3d2e' }} />
      </div>
    </div>
  );
}

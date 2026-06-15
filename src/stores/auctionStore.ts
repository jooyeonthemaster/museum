'use client';

import { create } from 'zustand';
import type { Book } from '@/data/books';

/** Cinematic inspect target — where the camera flies and what it looks at. */
export interface FocusTarget {
  /** Camera destination (world). */
  cam: [number, number, number];
  /** Point the camera looks at (the artifact). */
  look: [number, number, number];
}

interface AuctionState {
  selectedBook: Book | null;
  isPanelOpen: boolean;
  hoveredBookId: string | null;
  bidDraft: string;
  auctionEndTime: number;

  // ── Cinematic inspect ──
  focusTarget: FocusTarget | null;
  inspecting: boolean;

  selectBook: (book: Book, focus?: FocusTarget | null) => void;
  closePanel: () => void;
  setHoveredBook: (id: string | null) => void;
  setBidDraft: (value: string) => void;
  setInspecting: (v: boolean) => void;
}

export const useAuctionStore = create<AuctionState>((set) => ({
  selectedBook: null,
  isPanelOpen: false,
  hoveredBookId: null,
  bidDraft: '',
  auctionEndTime: Date.now() + 72 * 60 * 60 * 1000,

  focusTarget: null,
  inspecting: false,

  selectBook: (book, focus = null) =>
    set({
      selectedBook: book,
      isPanelOpen: true,
      bidDraft: '',
      focusTarget: focus,
      inspecting: !!focus,
    }),
  closePanel: () => {
    set({ isPanelOpen: false, hoveredBookId: null, inspecting: false, focusTarget: null });
    // Delay clearing selectedBook until slide-out animation completes
    setTimeout(() => set({ selectedBook: null }), 550);
  },
  setHoveredBook: (id) => set({ hoveredBookId: id }),
  setBidDraft: (value) => set({ bidDraft: value }),
  setInspecting: (v) => set({ inspecting: v }),
}));

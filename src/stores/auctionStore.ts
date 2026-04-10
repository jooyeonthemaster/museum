'use client';

import { create } from 'zustand';
import type { Book } from '@/data/books';

interface AuctionState {
  selectedBook: Book | null;
  isPanelOpen: boolean;
  hoveredBookId: string | null;
  bidDraft: string;
  auctionEndTime: number;

  selectBook: (book: Book) => void;
  closePanel: () => void;
  setHoveredBook: (id: string | null) => void;
  setBidDraft: (value: string) => void;
}

export const useAuctionStore = create<AuctionState>((set) => ({
  selectedBook: null,
  isPanelOpen: false,
  hoveredBookId: null,
  bidDraft: '',
  auctionEndTime: Date.now() + 72 * 60 * 60 * 1000,

  selectBook: (book) =>
    set({
      selectedBook: book,
      isPanelOpen: true,
      bidDraft: '',
    }),
  closePanel: () => {
    set({ isPanelOpen: false, hoveredBookId: null });
    // Delay clearing selectedBook until slide-out animation completes
    setTimeout(() => set({ selectedBook: null }), 550);
  },
  setHoveredBook: (id) => set({ hoveredBookId: id }),
  setBidDraft: (value) => set({ bidDraft: value }),
}));

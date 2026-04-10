'use client';

import { create } from 'zustand';

interface GalleryState {
  currentRoom: string;
  visitedRooms: Set<string>;
  playerPosition: [number, number, number];
  playerRotation: number;
  isLoaded: boolean;
  loadProgress: number;
  isPointerLocked: boolean;

  setCurrentRoom: (roomId: string) => void;
  setPlayerPosition: (pos: [number, number, number]) => void;
  setPlayerRotation: (rot: number) => void;
  setLoaded: (loaded: boolean) => void;
  setLoadProgress: (progress: number) => void;
  setPointerLocked: (locked: boolean) => void;
}

export const useGalleryStore = create<GalleryState>((set) => ({
  currentRoom: 'lobby',
  visitedRooms: new Set(['lobby']),
  playerPosition: [0, 1.7, 5],
  playerRotation: 0,
  isLoaded: false,
  loadProgress: 0,
  isPointerLocked: false,

  setCurrentRoom: (roomId) =>
    set((state) => ({
      currentRoom: roomId,
      visitedRooms: new Set([...state.visitedRooms, roomId]),
    })),
  setPlayerPosition: (pos) => set({ playerPosition: pos }),
  setPlayerRotation: (rot) => set({ playerRotation: rot }),
  setLoaded: (loaded) => set({ isLoaded: loaded }),
  setLoadProgress: (progress) => set({ loadProgress: progress }),
  setPointerLocked: (locked) => set({ isPointerLocked: locked }),
}));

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
  // NOTE: there is intentionally NO "mountedRooms"/proximity-culling state here.
  // All 4 themed rooms are rendered unconditionally (see Scene.tsx). Proximity
  // unmounting used to live here, but it changed the scene's real-time light
  // count on every room transition, forcing a full-scene forward-shader recompile
  // (measured 5000–9500 ms doorway freezes). Keeping the scene constant keeps the
  // light count invariant → zero recompiles. Do NOT reintroduce dynamic mounting.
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

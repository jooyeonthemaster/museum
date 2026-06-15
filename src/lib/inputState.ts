// Shared input state — written by both keyboard/mouse and touch controls,
// read each frame by PlayerController. No React re-renders needed.

export const inputState = {
  // Movement axes (-1 to 1)
  moveX: 0,
  moveZ: 0,

  // Look delta (accumulated between frames, consumed each frame)
  lookDeltaX: 0,
  lookDeltaY: 0,
};

// ── Transient player pose channel ───────────────────────────────
// Written every frame by PlayerController (mutated in place — zero
// allocation), read transiently by consumers that drive their OWN raf
// loop (Minimap). This deliberately bypasses the zustand store so the
// 60fps pose stream does NOT trigger React re-renders. Pose that React
// genuinely needs reactively (currentRoom highlight) still goes through
// the store, but only on change (low frequency).
export const playerPose = {
  x: 0,
  y: 1.65,
  z: 5,
  /** yaw in radians (camera heading) */
  yaw: 0,
};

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

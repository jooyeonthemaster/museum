'use client';

import { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { PLAYER_HEIGHT, PLAYER_SPEED, MOUSE_SENSITIVITY } from '@/lib/constants';
import { inputState, playerPose } from '@/lib/inputState';
import { canWalk, detectZone } from '@/lib/navmesh';
import { useGalleryStore } from '@/stores/galleryStore';
import { useAuctionStore } from '@/stores/auctionStore';

// ── Why rooms are never proximity-unmounted ─────────────────────
// An earlier build unmounted the two perpendicular rooms (+their lights) when
// you stood deep inside a room, to trim draw calls. But three.js forward
// rendering bakes the per-light-type COUNTS into every material's program
// cache key, so adding/removing a room's ~8 lights invalidated EVERY visible
// material and forced a full-scene synchronous shader RECOMPILE on the next
// frame — measured at 5000–9500 ms freezes on every doorway crossing (a cached
// revisit collapsed to 150 ms, isolating new-program compilation as the cause).
// The fix: keep all 4 rooms mounted permanently so the light count is INVARIANT
// across movement → zero recompiles. The steady-state worst case is now the
// lobby (all rooms in view), which prior profiling already confirmed smooth;
// occluded rooms are frustum-culled at raster time, so this is pixel-identical.
export default function PlayerController() {
  const { camera, gl } = useThree();
  const isPanelOpen = useAuctionStore((s) => s.isPanelOpen);
  const inspecting = useAuctionStore((s) => s.inspecting);
  const focusTarget = useAuctionStore((s) => s.focusTarget);
  const setCurrentRoom = useGalleryStore((s) => s.setCurrentRoom);

  const lastRoom = useRef('lobby');
  const velocity = useRef(new THREE.Vector3());
  const dirVec = useRef(new THREE.Vector3());

  // Cinematic inspect targets
  const camTarget = useRef(new THREE.Vector3());
  const lookTarget = useRef(new THREE.Vector3());
  const tmpObj = useRef(new THREE.Object3D());

  // Camera orientation
  const yaw = useRef(0);
  const pitch = useRef(0);
  const eulerRef = useRef(new THREE.Euler(0, 0, 0, 'YXZ'));

  // Mouse drag state
  const isDragging = useRef(false);

  const DAMPING = 0.12;
  const ACCEL = 18;

  useEffect(() => {
    camera.position.set(0, PLAYER_HEIGHT, 5);

    // Keyboard → inputState
    const keysDown = new Set<string>();

    const syncKeys = () => {
      let mx = 0;
      let mz = 0;
      if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) mz -= 1;
      if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) mz += 1;
      if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) mx -= 1;
      if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) mx += 1;
      // Only override if no touch input active (touch sets fractional values)
      if (mx !== 0 || mz !== 0 || !hasTouchMove()) {
        inputState.moveX = mx;
        inputState.moveZ = mz;
      }
    };

    const hasTouchMove = () => {
      const ax = Math.abs(inputState.moveX);
      const az = Math.abs(inputState.moveZ);
      // Touch joystick produces fractional values; keyboard produces exactly 0 or ±1
      return (ax > 0.01 && ax !== 1) || (az > 0.01 && az !== 1);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      keysDown.add(e.code);
      syncKeys();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysDown.delete(e.code);
      syncKeys();
    };

    // Mouse drag → inputState.lookDelta
    const canvas = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return; // handled by MobileControls
      if (e.button === 0) {
        isDragging.current = true;
        canvas.style.cursor = 'grabbing';
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      isDragging.current = false;
      canvas.style.cursor = 'grab';
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if (!isDragging.current) return;
      inputState.lookDeltaX += e.movementX * MOUSE_SENSITIVITY;
      inputState.lookDeltaY += e.movementY * MOUSE_SENSITIVITY;
    };
    const onPointerLeave = () => {
      isDragging.current = false;
      canvas.style.cursor = 'grab';
    };

    canvas.style.cursor = 'grab';

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [camera, gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    // ── Cinematic inspect: fly camera to focus, keep yaw/pitch synced ──
    if (isPanelOpen) {
      if (inspecting && focusTarget) {
        camTarget.current.set(focusTarget.cam[0], focusTarget.cam[1], focusTarget.cam[2]);
        lookTarget.current.set(focusTarget.look[0], focusTarget.look[1], focusTarget.look[2]);
        camera.position.lerp(camTarget.current, Math.min(1, dt * 3));
        tmpObj.current.position.copy(camera.position);
        tmpObj.current.lookAt(lookTarget.current);
        camera.quaternion.slerp(tmpObj.current.quaternion, Math.min(1, dt * 3.5));
        eulerRef.current.setFromQuaternion(camera.quaternion, 'YXZ');
        yaw.current = eulerRef.current.y;
        pitch.current = eulerRef.current.x;
      }
      return;
    }

    // Consume look deltas
    yaw.current -= inputState.lookDeltaX;
    pitch.current -= inputState.lookDeltaY;
    pitch.current = Math.max(-Math.PI / 2.5, Math.min(Math.PI / 2.5, pitch.current));
    inputState.lookDeltaX = 0;
    inputState.lookDeltaY = 0;

    // Apply camera orientation (reuse ref to avoid GC)
    eulerRef.current.set(pitch.current, yaw.current, 0);
    camera.quaternion.setFromEuler(eulerRef.current);

    // Movement from inputState
    const mx = inputState.moveX;
    const mz = inputState.moveZ;
    const dir = dirVec.current.set(mx, 0, mz);
    const vel = velocity.current;

    if (dir.length() > 0.01) {
      dir.normalize();
      dir.applyQuaternion(camera.quaternion);
      dir.y = 0;
      dir.normalize();

      vel.x += (dir.x * PLAYER_SPEED - vel.x) * ACCEL * dt;
      vel.z += (dir.z * PLAYER_SPEED - vel.z) * ACCEL * dt;
    } else {
      const dampFactor = Math.pow(DAMPING, dt * 60);
      vel.x *= dampFactor;
      vel.z *= dampFactor;
      if (Math.abs(vel.x) < 0.001) vel.x = 0;
      if (Math.abs(vel.z) < 0.001) vel.z = 0;
    }

    const nx = camera.position.x + vel.x * dt;
    const nz = camera.position.z + vel.z * dt;

    if (canWalk(nx, camera.position.z)) {
      camera.position.x = nx;
    } else {
      vel.x = 0;
    }
    if (canWalk(camera.position.x, nz)) {
      camera.position.z = nz;
    } else {
      vel.z = 0;
    }

    camera.position.y = PLAYER_HEIGHT;

    // Zone detection (drives HUD/minimap room label only — all rooms stay
    // mounted, so this no longer gates geometry/lights and cannot cause jank).
    const room = detectZone(camera.position.x, camera.position.z);
    if (room !== lastRoom.current && room !== 'corridor') {
      lastRoom.current = room;
      setCurrentRoom(room);
    }

    // Transient pose channel (zero-alloc, no store write → no React
    // re-render). Minimap reads this inside its own raf loop.
    playerPose.x = camera.position.x;
    playerPose.y = camera.position.y;
    playerPose.z = camera.position.z;
    playerPose.yaw = yaw.current;
  });

  return null;
}

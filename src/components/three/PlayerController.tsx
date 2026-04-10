'use client';

import { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import {
  PLAYER_HEIGHT,
  PLAYER_SPEED,
  MOUSE_SENSITIVITY,
  ROOM_WIDTH,
  ROOM_DEPTH,
  CORRIDOR_WIDTH,
} from '@/lib/constants';
import { inputState } from '@/lib/inputState';
import { useGalleryStore } from '@/stores/galleryStore';
import { useAuctionStore } from '@/stores/auctionStore';
import { rooms } from '@/data/rooms';

function canGo(nx: number, nz: number): boolean {
  const RW = ROOM_WIDTH;
  const RD = ROOM_DEPTH;
  const CW = CORRIDOR_WIDTH;
  const hr = 0.35;

  for (const room of rooms) {
    const [rx, , rz] = room.position;
    if (
      Math.abs(nx - rx) < RW / 2 - hr &&
      Math.abs(nz - rz) < RD / 2 - hr
    ) {
      return true;
    }
  }

  const hw = CW / 2 - hr;
  if (Math.abs(nx) < hw && nz > -22 + RD / 2 - hr && nz < -RD / 2 + hr)
    return true;
  if (Math.abs(nx) < hw && nz < 22 - RD / 2 + hr && nz > RD / 2 - hr)
    return true;
  if (Math.abs(nz) < hw && nx > -22 + RW / 2 - hr && nx < -RW / 2 + hr)
    return true;
  if (Math.abs(nz) < hw && nx < 22 - RW / 2 + hr && nx > RW / 2 - hr)
    return true;

  return false;
}

function detectRoom(x: number, z: number): string {
  const RW = ROOM_WIDTH;
  const RD = ROOM_DEPTH;

  for (const room of rooms) {
    const [rx, , rz] = room.position;
    if (Math.abs(x - rx) < RW / 2 && Math.abs(z - rz) < RD / 2) {
      return room.id;
    }
  }
  return 'corridor';
}

export default function PlayerController() {
  const { camera, gl } = useThree();
  const isPanelOpen = useAuctionStore((s) => s.isPanelOpen);
  const setCurrentRoom = useGalleryStore((s) => s.setCurrentRoom);
  const setPlayerPosition = useGalleryStore((s) => s.setPlayerPosition);
  const setPlayerRotation = useGalleryStore((s) => s.setPlayerRotation);

  const lastRoom = useRef('lobby');
  const velocity = useRef(new THREE.Vector3());
  const dirVec = useRef(new THREE.Vector3());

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
    if (isPanelOpen) return;

    const dt = Math.min(delta, 0.05);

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

    if (canGo(nx, camera.position.z)) {
      camera.position.x = nx;
    } else {
      vel.x = 0;
    }
    if (canGo(camera.position.x, nz)) {
      camera.position.z = nz;
    } else {
      vel.z = 0;
    }

    camera.position.y = PLAYER_HEIGHT;

    // Zone detection
    const room = detectRoom(camera.position.x, camera.position.z);
    if (room !== lastRoom.current && room !== 'corridor') {
      lastRoom.current = room;
      setCurrentRoom(room);
    }

    setPlayerPosition([camera.position.x, camera.position.y, camera.position.z]);
    setPlayerRotation(yaw.current);
  });

  return null;
}

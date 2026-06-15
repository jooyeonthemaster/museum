// ════════════════════════════════════════════════════════════════
//  古書閣 — Shared material presets (PBR prop builders)
//  <meshStandardMaterial {...props} /> 로 스프레드. 텍스처는 캐시 공유.
// ════════════════════════════════════════════════════════════════
import * as THREE from 'three';
import { PALETTE } from './constants';
import {
  marbleTexture,
  woodTexture,
  plasterTexture,
  stoneTexture,
  hanjiTexture,
  fabricTexture,
} from './textures';

const NORMAL_SCALE = new THREE.Vector2(1, 1);

export interface StdMatProps {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
  normalScale: THREE.Vector2;
  color?: THREE.ColorRepresentation;
  metalness: number;
  roughness: number;
  envMapIntensity: number;
}

// ── Surface PBR builders (textured) ─────────────────────────────
export function marbleProps(base: number, vein: number, repeat = 3): StdMatProps {
  const t = marbleTexture(base, vein, repeat);
  return {
    map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap,
    normalScale: NORMAL_SCALE, metalness: 0.18, roughness: 0.32, envMapIntensity: 0.9,
  };
}

export function woodProps(base: number, dark: number, repeat = 2, planks = 6): StdMatProps {
  const t = woodTexture(base, dark, repeat, planks);
  return {
    map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap,
    normalScale: new THREE.Vector2(1.2, 1.2), metalness: 0.05, roughness: 0.62, envMapIntensity: 0.5,
  };
}

export function plasterProps(base: number, repeat = 3): StdMatProps {
  const t = plasterTexture(base, repeat);
  return {
    map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap,
    normalScale: new THREE.Vector2(0.7, 0.7), metalness: 0.0, roughness: 0.92, envMapIntensity: 0.35,
  };
}

export function stoneProps(base: number = PALETTE.stone, repeat = 2): StdMatProps {
  const t = stoneTexture(base, repeat);
  return {
    map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap,
    normalScale: new THREE.Vector2(0.9, 0.9), metalness: 0.1, roughness: 0.7, envMapIntensity: 0.5,
  };
}

export function hanjiProps(base: number = PALETTE.hanji, repeat = 1): StdMatProps {
  const t = hanjiTexture(base, repeat);
  return {
    map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap,
    normalScale: new THREE.Vector2(0.4, 0.4), metalness: 0.0, roughness: 0.94, envMapIntensity: 0.3,
  };
}

export function fabricProps(base: number, repeat = 1): StdMatProps {
  const t = fabricTexture(base, repeat);
  return {
    map: t.map, normalMap: t.normalMap, roughnessMap: t.roughnessMap,
    normalScale: new THREE.Vector2(0.8, 0.8), metalness: 0.0, roughness: 0.78, envMapIntensity: 0.4,
  };
}

// ── Solid metal/emissive presets (no texture; rely on IBL) ──────
export const brassProps = {
  color: PALETTE.brass,
  metalness: 0.92,
  roughness: 0.28,
  envMapIntensity: 1.4,
} as const;

export const goldProps = {
  color: PALETTE.brassBright,
  metalness: 0.95,
  roughness: 0.22,
  envMapIntensity: 1.6,
  emissive: PALETTE.brassDeep,
  emissiveIntensity: 0.05,
} as const;

export const darkBrassProps = {
  color: PALETTE.brassDeep,
  metalness: 0.85,
  roughness: 0.4,
  envMapIntensity: 1.1,
} as const;

export const lacquerProps = {
  color: PALETTE.lacquer,
  metalness: 0.15,
  roughness: 0.3,
  envMapIntensity: 0.9,
} as const;

export const darkWoodSolidProps = {
  color: PALETTE.woodDark,
  metalness: 0.06,
  roughness: 0.55,
  envMapIntensity: 0.4,
} as const;

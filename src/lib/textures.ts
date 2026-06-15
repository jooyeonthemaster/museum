// ════════════════════════════════════════════════════════════════
//  古書閣 — Procedural PBR texture engine
//  절차적 캔버스 텍스처 → map + normalMap + roughnessMap (+aoMap).
//  단색 평면을 추방하는 핵심 사실감 레버. SSR-safe, 캐시 공유.
// ════════════════════════════════════════════════════════════════
import * as THREE from 'three';
import { getQuality } from './quality';

// ── SSR guard ───────────────────────────────────────────────────
const hasDOM = typeof document !== 'undefined';

function makeCanvas(size: number): HTMLCanvasElement | null {
  if (!hasDOM) return null;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

// Deterministic PRNG (mulberry32) — stable textures, no flicker
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Value-noise / fbm on a grid ─────────────────────────────────
function buildNoiseField(size: number, scale: number, seed: number): Float32Array {
  const rand = rng(seed);
  const g = Math.max(2, Math.floor(scale));
  const grid = new Float32Array((g + 1) * (g + 1));
  for (let i = 0; i < grid.length; i++) grid[i] = rand();
  const out = new Float32Array(size * size);
  const smooth = (t: number) => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * g;
      const fy = (y / size) * g;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const tx = smooth(fx - x0);
      const ty = smooth(fy - y0);
      const a = grid[y0 * (g + 1) + x0];
      const b = grid[y0 * (g + 1) + x0 + 1];
      const c = grid[(y0 + 1) * (g + 1) + x0];
      const d = grid[(y0 + 1) * (g + 1) + x0 + 1];
      const top = a + (b - a) * tx;
      const bot = c + (d - c) * tx;
      out[y * size + x] = top + (bot - top) * ty;
    }
  }
  return out;
}

function fbm(size: number, seed: number, octaves = 4, baseScale = 4): Float32Array {
  const out = new Float32Array(size * size);
  let amp = 1;
  let sum = 0;
  for (let o = 0; o < octaves; o++) {
    const field = buildNoiseField(size, baseScale * Math.pow(2, o), seed + o * 131);
    for (let i = 0; i < out.length; i++) out[i] += field[i] * amp;
    sum += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}

// ── Height → normal map (Sobel) ─────────────────────────────────
function heightToNormalCanvas(height: Float32Array, size: number, strength: number): HTMLCanvasElement | null {
  const c = makeCanvas(size);
  if (!c) return null;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const at = (x: number, y: number) => {
    const xi = (x + size) % size;
    const yi = (y + size) % size;
    return height[yi * size + xi];
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength;
      const dy = (at(x, y - 1) - at(x, y + 1)) * strength;
      const nz = 1;
      const len = Math.hypot(dx, dy, nz) || 1;
      const i = (y * size + x) * 4;
      img.data[i] = ((dx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((nz / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function fieldToGrayCanvas(field: Float32Array, size: number, lo: number, hi: number): HTMLCanvasElement | null {
  const c = makeCanvas(size);
  if (!c) return null;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < field.length; i++) {
    const v = (lo + (hi - lo) * field[i]) * 255;
    const j = i * 4;
    img.data[j] = img.data[j + 1] = img.data[j + 2] = v;
    img.data[j + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// ── Texture wrapping helpers ────────────────────────────────────
function tex(canvas: HTMLCanvasElement | null, srgb: boolean, repeat = 1): THREE.Texture {
  // SSR fallback: a 1x1 data texture so materials never crash during build
  if (!canvas) {
    const t = new THREE.DataTexture(new Uint8Array([180, 170, 150, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  }
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

export interface PBRSet {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
  aoMap?: THREE.Texture;
}

// ── Cache ───────────────────────────────────────────────────────
const cache = new Map<string, PBRSet>();
function memo(key: string, build: () => PBRSet): PBRSet {
  let v = cache.get(key);
  if (!v) {
    v = build();
    cache.set(key, v);
  }
  return v;
}

const textCache = new Map<string, THREE.Texture>();
function memoTex(key: string, build: () => THREE.Texture): THREE.Texture {
  let v = textCache.get(key);
  if (!v) {
    v = build();
    textCache.set(key, v);
  }
  return v;
}

/**
 * Dispose every cached GPU texture and release the backing canvases, then
 * clear both caches. The procedural engine never disposes during normal play
 * (textures are intentionally shared + cached for the whole session), so this
 * is for explicit teardown — call it when tearing the gallery down or from an
 * HMR boundary so repeated `next dev` edits don't orphan WebGL resources.
 */
export function disposeTextureCaches(): void {
  const drop = (t: THREE.Texture | undefined) => {
    if (!t) return;
    // CanvasTexture retains its <canvas> in .image — let it go.
    (t as { image?: unknown }).image = undefined;
    t.dispose();
  };
  for (const set of cache.values()) {
    drop(set.map);
    drop(set.normalMap);
    drop(set.roughnessMap);
    drop(set.aoMap);
  }
  for (const t of textCache.values()) drop(t);
  cache.clear();
  textCache.clear();
}

// color int → rgb
function rgb(hex: number) {
  return { r: (hex >> 16) & 255, g: (hex >> 8) & 255, b: hex & 255 };
}
function mix(a: number, b: number, t: number) {
  const A = rgb(a), B = rgb(b);
  return `rgb(${Math.round(A.r + (B.r - A.r) * t)},${Math.round(A.g + (B.g - A.g) * t)},${Math.round(A.b + (B.b - A.b) * t)})`;
}

// ════════════════════════════════════════════════════════════════
//  PUBLIC BUILDERS
// ════════════════════════════════════════════════════════════════

/** Veined marble / polished stone floor */
export function marbleTexture(base: number, vein: number, repeat = 3, seed = 7): PBRSet {
  return memo(`marble:${base}:${vein}:${repeat}:${seed}`, () => {
    const S = getQuality().textureSize;
    const c = makeCanvas(S);
    if (!c) return fallbackSet();
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = `rgb(${rgb(base).r},${rgb(base).g},${rgb(base).b})`;
    ctx.fillRect(0, 0, S, S);
    const field = fbm(S, seed, 5, 3);
    const img = ctx.getImageData(0, 0, S, S);
    const B = rgb(base), V = rgb(vein);
    for (let i = 0; i < field.length; i++) {
      const turb = Math.abs(Math.sin(field[i] * 6 * Math.PI));
      const v = Math.pow(field[i], 1.4) * 0.5 + turb * 0.5;
      const t = Math.min(1, Math.max(0, (v - 0.55) * 2.4));
      const j = i * 4;
      img.data[j] = B.r + (V.r - B.r) * t;
      img.data[j + 1] = B.g + (V.g - B.g) * t;
      img.data[j + 2] = B.b + (V.b - B.b) * t;
      img.data[j + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const height = fbm(S, seed + 5, 4, 6);
    const rough = fieldToGrayCanvas(height.map((v) => 0.12 + v * 0.25) as unknown as Float32Array, S, 0, 1);
    return {
      map: tex(c, true, repeat),
      normalMap: tex(heightToNormalCanvas(height, S, 0.6), false, repeat),
      roughnessMap: tex(rough, false, repeat),
    };
  });
}

/** Wood — planks with grain (마루/원목/벽판) */
export function woodTexture(base: number, dark: number, repeat = 2, planks = 6, seed = 21): PBRSet {
  return memo(`wood:${base}:${dark}:${repeat}:${planks}:${seed}`, () => {
    const S = getQuality().textureSize;
    const c = makeCanvas(S);
    if (!c) return fallbackSet();
    const ctx = c.getContext('2d')!;
    const rand = rng(seed);
    const plankH = S / planks;
    const grain = fbm(S, seed + 3, 5, 18);
    for (let p = 0; p < planks; p++) {
      const y0 = p * plankH;
      const shade = 0.82 + rand() * 0.3;
      for (let y = 0; y < plankH; y++) {
        for (let x = 0; x < S; x++) {
          const gy = Math.floor(y0 + y);
          const g = grain[gy * S + x];
          // grain rings along x
          const ring = Math.abs(Math.sin((x / S) * 22 + g * 9 + p)) * 0.5 + 0.5;
          const t = (ring * 0.6 + g * 0.4) * shade;
          ctx.fillStyle = mix(dark, base, Math.min(1, t));
          ctx.fillRect(x, gy, 1, 1);
        }
      }
      // plank seam (dark groove)
      ctx.fillStyle = `rgba(0,0,0,0.55)`;
      ctx.fillRect(0, Math.round(y0), S, 2);
    }
    const height = grain.map((v, i) => {
      const y = Math.floor(i / S);
      const seam = y % plankH < 2 ? 0 : 1;
      return v * seam;
    }) as unknown as Float32Array;
    const rough = fieldToGrayCanvas(grain.map((v) => 0.45 + v * 0.3) as unknown as Float32Array, S, 0, 1);
    return {
      map: tex(c, true, repeat),
      normalMap: tex(heightToNormalCanvas(height, S, 1.1), false, repeat),
      roughnessMap: tex(rough, false, repeat),
    };
  });
}

/** Aged plaster / earthen wall (회벽/흙벽) */
export function plasterTexture(base: number, repeat = 3, seed = 41): PBRSet {
  return memo(`plaster:${base}:${repeat}:${seed}`, () => {
    const S = getQuality().textureSize;
    const c = makeCanvas(S);
    if (!c) return fallbackSet();
    const ctx = c.getContext('2d')!;
    const f1 = fbm(S, seed, 5, 8);
    const f2 = fbm(S, seed + 9, 3, 2);
    const img = ctx.createImageData(S, S);
    for (let i = 0; i < f1.length; i++) {
      const shade = 0.85 + f1[i] * 0.22 - f2[i] * 0.1;
      const col = rgb(base);
      const j = i * 4;
      img.data[j] = Math.min(255, col.r * shade);
      img.data[j + 1] = Math.min(255, col.g * shade);
      img.data[j + 2] = Math.min(255, col.b * shade);
      img.data[j + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const height = f1.map((v, i) => v * 0.7 + f2[i] * 0.3) as unknown as Float32Array;
    const rough = fieldToGrayCanvas(f1.map((v) => 0.7 + v * 0.25) as unknown as Float32Array, S, 0, 1);
    return {
      map: tex(c, true, repeat),
      normalMap: tex(heightToNormalCanvas(height, S, 0.7), false, repeat),
      roughnessMap: tex(rough, false, repeat),
    };
  });
}

/** Hanji paper — fibrous warm sheet (한지) */
export function hanjiTexture(base: number, repeat = 1, seed = 63): PBRSet {
  return memo(`hanji:${base}:${repeat}:${seed}`, () => {
    const S = getQuality().textureSize;
    const c = makeCanvas(S);
    if (!c) return fallbackSet();
    const ctx = c.getContext('2d')!;
    const fibers = fbm(S, seed, 4, 40);
    const blotch = fbm(S, seed + 11, 3, 4);
    const img = ctx.createImageData(S, S);
    const rand = rng(seed + 2);
    for (let i = 0; i < fibers.length; i++) {
      const shade = 0.9 + fibers[i] * 0.14 - blotch[i] * 0.08;
      const col = rgb(base);
      const j = i * 4;
      img.data[j] = Math.min(255, col.r * shade);
      img.data[j + 1] = Math.min(255, col.g * shade);
      img.data[j + 2] = Math.min(255, col.b * shade);
      img.data[j + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    // foxing spots (갈변)
    for (let s = 0; s < 26; s++) {
      const x = rand() * S, y = rand() * S, r = 2 + rand() * 7;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(120,80,40,0.16)');
      g.addColorStop(1, 'rgba(120,80,40,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const rough = fieldToGrayCanvas(fibers.map(() => 0.92) as unknown as Float32Array, S, 0, 1);
    return {
      map: tex(c, true, repeat),
      normalMap: tex(heightToNormalCanvas(fibers, S, 0.35), false, repeat),
      roughnessMap: tex(rough, false, repeat),
    };
  });
}

/** Woven cloth / silk book cover (보/표지천) */
export function fabricTexture(base: number, repeat = 1, seed = 88): PBRSet {
  return memo(`fabric:${base}:${repeat}:${seed}`, () => {
    const S = getQuality().textureSize;
    const c = makeCanvas(S);
    if (!c) return fallbackSet();
    const ctx = c.getContext('2d')!;
    const col = rgb(base);
    ctx.fillStyle = `rgb(${col.r},${col.g},${col.b})`;
    ctx.fillRect(0, 0, S, S);
    const weave = new Float32Array(S * S);
    const period = 6;
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const warp = Math.abs(Math.sin((x / period) * Math.PI));
        const weft = Math.abs(Math.sin((y / period) * Math.PI));
        const over = (Math.floor(x / period) + Math.floor(y / period)) % 2 === 0;
        weave[y * S + x] = over ? warp : weft;
      }
    }
    const img = ctx.getImageData(0, 0, S, S);
    for (let i = 0; i < weave.length; i++) {
      const shade = 0.74 + weave[i] * 0.4;
      const j = i * 4;
      img.data[j] = Math.min(255, col.r * shade);
      img.data[j + 1] = Math.min(255, col.g * shade);
      img.data[j + 2] = Math.min(255, col.b * shade);
      img.data[j + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const rough = fieldToGrayCanvas(weave.map((v) => 0.6 + v * 0.25) as unknown as Float32Array, S, 0, 1);
    return {
      map: tex(c, true, repeat),
      normalMap: tex(heightToNormalCanvas(weave, S, 0.7), false, repeat),
      roughnessMap: tex(rough, false, repeat),
    };
  });
}

/** Granite / dark stone (석재 받침·석각) */
export function stoneTexture(base: number, repeat = 2, seed = 102): PBRSet {
  return memo(`stone:${base}:${repeat}:${seed}`, () => {
    const S = getQuality().textureSize;
    const c = makeCanvas(S);
    if (!c) return fallbackSet();
    const ctx = c.getContext('2d')!;
    const speck = fbm(S, seed, 6, 60);
    const broad = fbm(S, seed + 7, 3, 4);
    const img = ctx.createImageData(S, S);
    const col = rgb(base);
    for (let i = 0; i < speck.length; i++) {
      const shade = 0.7 + broad[i] * 0.3 + (speck[i] - 0.5) * 0.35;
      const j = i * 4;
      img.data[j] = Math.min(255, col.r * shade);
      img.data[j + 1] = Math.min(255, col.g * shade);
      img.data[j + 2] = Math.min(255, col.b * shade);
      img.data[j + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const height = speck.map((v, i) => v * 0.5 + broad[i] * 0.5) as unknown as Float32Array;
    const rough = fieldToGrayCanvas(speck.map((v) => 0.55 + v * 0.3) as unknown as Float32Array, S, 0, 1);
    return {
      map: tex(c, true, repeat),
      normalMap: tex(heightToNormalCanvas(height, S, 0.8), false, repeat),
      roughnessMap: tex(rough, false, repeat),
    };
  });
}

/** Page fore-edge — stacked hanji leaves (책 3면 단면) */
export function pageEdgeTexture(base = 0xe8dcc0, seed = 140): THREE.Texture {
  return memoTex(`pageEdge:${base}:${seed}`, () => {
    const S = 256;
    const c = makeCanvas(S);
    if (!c) return tex(null, true);
    const ctx = c.getContext('2d')!;
    const col = rgb(base);
    ctx.fillStyle = `rgb(${col.r},${col.g},${col.b})`;
    ctx.fillRect(0, 0, S, S);
    const rand = rng(seed);
    // fine horizontal leaf lines
    for (let y = 0; y < S; y++) {
      const v = 0.78 + (Math.sin(y * 1.7 + rand() * 0.4) * 0.5 + 0.5) * 0.22;
      const jitter = (rand() - 0.5) * 0.08;
      ctx.fillStyle = mix(0x8a7a55, base, Math.min(1, v + jitter));
      ctx.fillRect(0, y, S, 1);
    }
    return tex(c, true, 1);
  });
}

/** Title slip (제첨) — vertical calligraphy on a cream label */
export function titleSlipTexture(title: string, seed = 0): THREE.Texture {
  return memoTex(`slip:${title}:${seed}`, () => {
    const W = 160, H = 512;
    if (!hasDOM) return tex(null, true);
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d')!;
    // aged cream paper
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#efe6d2');
    grad.addColorStop(1, '#e3d6ba');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // subtle border
    ctx.strokeStyle = 'rgba(40,28,16,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, W - 12, H - 12);
    // vertical title (세로쓰기), brush ink
    ctx.fillStyle = '#1c130a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = Array.from(title).slice(0, 7);
    const fs = Math.min(70, (H - 60) / chars.length);
    ctx.font = `700 ${fs}px "Noto Serif KR", serif`;
    const startY = H / 2 - ((chars.length - 1) * fs * 1.12) / 2;
    chars.forEach((ch, i) => {
      ctx.fillText(ch, W / 2, startY + i * fs * 1.12);
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });
}

/** Museum nameplate — engraved brass label (명패) */
export function nameplateTexture(title: string, sub: string, treasure?: string): THREE.Texture {
  return memoTex(`plate:${title}:${sub}:${treasure ?? ''}`, () => {
    const W = 512, H = 256;
    if (!hasDOM) return tex(null, true);
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#3a2c1c');
    grad.addColorStop(1, '#241a10');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(201,169,110,0.5)';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, W - 28, H - 28);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8c878';
    ctx.font = '700 58px "Noto Serif KR", serif';
    ctx.fillText(title, W / 2, 96);
    ctx.fillStyle = '#c9a96e';
    ctx.font = '300 28px "Cormorant Garamond", serif';
    ctx.fillText(sub, W / 2, 150);
    if (treasure) {
      ctx.fillStyle = 'rgba(201,169,110,0.75)';
      ctx.font = '400 26px "Noto Serif KR", serif';
      ctx.fillText(treasure, W / 2, 200);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });
}

/** Dancheong painted panel (단청 — eave/beam ornament) */
export function dancheongTexture(c1: number, c2: number, c3: number, repeat = 4, seed = 200): THREE.Texture {
  return memoTex(`dancheong:${c1}:${c2}:${c3}:${repeat}`, () => {
    const S = 256;
    if (!hasDOM) return tex(null, true);
    const cv = document.createElement('canvas');
    cv.width = S; cv.height = S;
    const ctx = cv.getContext('2d')!;
    const C1 = rgb(c1), C2 = rgb(c2), C3 = rgb(c3);
    ctx.fillStyle = `rgb(${C1.r},${C1.g},${C1.b})`;
    ctx.fillRect(0, 0, S, S);
    // concentric lotus-petal bands (머리초)
    const cx = S / 2, cy = S / 2;
    const bands: { col: { r: number; g: number; b: number }; r: number }[] = [
      { col: C2, r: S * 0.42 }, { col: C3, r: S * 0.3 },
      { col: C2, r: S * 0.18 }, { col: C3, r: S * 0.08 },
    ];
    bands.forEach(({ col, r }) => {
      ctx.fillStyle = `rgb(${col.r},${col.g},${col.b})`;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 2; a += 0.01) {
        const petal = 1 + 0.18 * Math.cos(a * 8);
        const rr = r * petal;
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        a === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    });
    // gold outline
    ctx.strokeStyle = '#e8c878';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, S * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, 1);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  });
}

/** Star map engraving (천상열차분야지도) — circular star field */
export function starMapTexture(seed = 1395): THREE.Texture {
  return memoTex(`starmap:${seed}`, () => {
    const S = getQuality().textureSize;
    if (!hasDOM) return tex(null, true);
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const ctx = c.getContext('2d')!;
    // weathered stone bg
    ctx.fillStyle = '#5a5048';
    ctx.fillRect(0, 0, S, S);
    const f = fbm(S, seed, 4, 6);
    const img = ctx.getImageData(0, 0, S, S);
    for (let i = 0; i < f.length; i++) {
      const sh = 0.78 + f[i] * 0.3;
      const j = i * 4;
      img.data[j] = 90 * sh; img.data[j + 1] = 80 * sh; img.data[j + 2] = 72 * sh; img.data[j + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const cx = S / 2, cy = S / 2;
    // engraved concentric circles
    ctx.strokeStyle = 'rgba(20,16,12,0.65)';
    ctx.lineWidth = 1.5;
    [0.96, 0.72, 0.46, 0.2].forEach((r) => {
      ctx.beginPath(); ctx.arc(cx, cy, (S / 2) * r, 0, Math.PI * 2); ctx.stroke();
    });
    // radial division lines (28 수)
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * S * 0.1, cy + Math.sin(a) * S * 0.1);
      ctx.lineTo(cx + Math.cos(a) * S * 0.48, cy + Math.sin(a) * S * 0.48);
      ctx.stroke();
    }
    // stars + constellation links
    const rand = rng(seed);
    const pts: [number, number][] = [];
    for (let i = 0; i < 240; i++) {
      const a = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand()) * S * 0.46;
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      pts.push([x, y]);
      ctx.fillStyle = '#15100b';
      ctx.beginPath();
      ctx.arc(x, y, 1.2 + rand() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(20,16,12,0.4)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < pts.length; i += 3) {
      if (i + 1 < pts.length && Math.hypot(pts[i][0] - pts[i + 1][0], pts[i][1] - pts[i + 1][1]) < 60) {
        ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i + 1][0], pts[i + 1][1]); ctx.stroke();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  });
}

function fallbackSet(): PBRSet {
  return { map: tex(null, true), normalMap: tex(null, false), roughnessMap: tex(null, false) };
}

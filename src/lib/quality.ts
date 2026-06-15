// ════════════════════════════════════════════════════════════════
//  古書閣 — Adaptive quality tiers (mobile optimization, single source)
//  기기 성능을 1회 감지해 high/mid/low 티어로 모든 비용 레버를 스케일한다.
//  모든 컴포넌트는 getQuality()/useQuality()로 이 설정을 읽고 자기 비용을 줄인다.
//  데스크톱/강력기기는 high(기존 품질 유지), 모바일은 mid/low로 자동 강등.
// ════════════════════════════════════════════════════════════════

export type QualityTier = 'high' | 'mid' | 'low';

export interface QualitySettings {
  tier: QualityTier;
  isMobile: boolean;
  isTouch: boolean;
  /** [min, max] device pixel ratio for the Canvas */
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: number;
  /** N8AO ambient occlusion (expensive fullscreen) */
  ao: boolean;
  bloom: boolean;
  /** rotunda floor MeshReflectorMaterial (extra render pass) */
  reflector: boolean;
  /** fake volumetric light shafts */
  godrays: boolean;
  /** 0..1 multiplier applied to all Sparkles counts */
  sparkleScale: number;
  /** procedural PBR texture canvas size (memory + gen cost) */
  textureSize: number;
  /** per-pedestal warm point light (24 lights worst case) */
  pedestalPointLight: boolean;
  /** per-pedestal spotlight kept? (focus light) */
  pedestalSpot: boolean;
  /** how many fill point lights a room may use */
  maxRoomFillLights: number;
  /** corridor hanging lantern point lights kept? */
  corridorLanternLights: boolean;
  /** decorative set-piece accent lights kept? */
  setPieceLights: boolean;
  /** dome / curved-geometry segment multiplier (0..1) */
  segmentScale: number;
}

const HIGH: QualitySettings = {
  tier: 'high', isMobile: false, isTouch: false,
  dpr: [1, 2], shadows: true, shadowMapSize: 2048,
  ao: true, bloom: true, reflector: true, godrays: true,
  sparkleScale: 1, textureSize: 512,
  // Forward rendering loops EVERY lit fragment over EVERY light, and a changing
  // light count recompiles materials (transition jank). The scene had ~70 lights.
  // Trim the purely-decorative ones whose look is carried by emissive meshes /
  // the focus spotlight: drop the per-pedestal warm RIM point (the museum SPOT
  // stays), keep a single room corner-fill (the bright key fill stays). The
  // lantern point-light thinning lives in Rotunda/Corridor (emissive glow kept).
  pedestalPointLight: false, pedestalSpot: true, maxRoomFillLights: 1,
  corridorLanternLights: true, setPieceLights: true, segmentScale: 1,
};

const MID: QualitySettings = {
  tier: 'mid', isMobile: true, isTouch: true,
  dpr: [1, 1.5], shadows: true, shadowMapSize: 1024,
  ao: false, bloom: true, reflector: false, godrays: true,
  sparkleScale: 0.5, textureSize: 384,
  pedestalPointLight: false, pedestalSpot: true, maxRoomFillLights: 2,
  corridorLanternLights: true, setPieceLights: true, segmentScale: 0.75,
};

const LOW: QualitySettings = {
  tier: 'low', isMobile: true, isTouch: true,
  dpr: [1, 1.25], shadows: false, shadowMapSize: 512,
  ao: false, bloom: false, reflector: false, godrays: false,
  sparkleScale: 0.25, textureSize: 256,
  pedestalPointLight: false, pedestalSpot: false, maxRoomFillLights: 1,
  corridorLanternLights: false, setPieceLights: false, segmentScale: 0.5,
};

// ── Detection (client only) ─────────────────────────────────────
function detectGpuWeak(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl') || c.getContext('experimental-webgl')) as WebGLRenderingContext | null;
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const r = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    // common low/older mobile GPUs
    return /Mali-[T4G]|Mali-4|Adreno \(TM\) [123]|Adreno \d{3}\b|PowerVR|Apple A[789]|Apple A1[01]/i.test(r);
  } catch {
    return false;
  }
}

function detect(): QualitySettings {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return HIGH;

  // Explicit override for testing / demo / accessibility:
  //   ?q=low|mid|high  (alias ?quality=).  mid/low also force the mobile
  //   touch UI so the responsive layout can be previewed on desktop.
  try {
    const forced = (new URLSearchParams(window.location.search).get('q') ||
      new URLSearchParams(window.location.search).get('quality') || '').toLowerCase();
    if (forced === 'high') return { ...HIGH };
    if (forced === 'mid') return { ...MID, isMobile: true, isTouch: true };
    if (forced === 'low') return { ...LOW, isMobile: true, isTouch: true };
  } catch {
    /* ignore malformed query */
  }

  const ua = navigator.userAgent || '';
  const isTouch =
    (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches) ||
    'ontouchstart' in window ||
    (navigator.maxTouchPoints || 0) > 0;
  const small = Math.min(window.screen?.width || 9999, window.screen?.height || 9999) < 820;
  const isMobile = /Android|iPhone|iPad|iPod|IEMobile|Mobile|Tablet/i.test(ua) || (isTouch && small);

  // device hints
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4;
  const cores = navigator.hardwareConcurrency || 4;

  if (!isMobile) {
    // desktop — keep full quality unless clearly weak
    return mem <= 2 || cores <= 2 ? { ...MID, isMobile: false, isTouch, dpr: [1, 1.5] } : { ...HIGH, isTouch };
  }

  // mobile — choose mid vs low
  const weak = mem <= 3 || cores <= 4 || detectGpuWeak();
  const base = weak ? LOW : MID;
  return { ...base, isMobile: true, isTouch: true };
}

// ── Memoized singleton ──────────────────────────────────────────
let cached: QualitySettings | null = null;

export function getQuality(): QualitySettings {
  if (cached) return cached;
  cached = detect();
  return cached;
}

/** React hook — stable reference for the session. */
export function useQuality(): QualitySettings {
  return getQuality();
}

/** Scale a particle/instance count by tier, min 0. */
export function scaleCount(n: number): number {
  return Math.max(0, Math.round(n * getQuality().sparkleScale));
}

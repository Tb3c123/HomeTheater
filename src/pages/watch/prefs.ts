export type VideoFit = 'contain' | 'cover';

export const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2] as const;
const FIT_KEY = 'ht:watch:fit';
const RATE_KEY = 'ht:watch:rate';

export function getSavedFit(): VideoFit {
  try {
    const fit = globalThis.localStorage?.getItem(FIT_KEY);
    return fit === 'cover' ? 'cover' : 'contain';
  } catch {
    return 'contain';
  }
}

export function saveFit(fit: VideoFit): void {
  try {
    globalThis.localStorage?.setItem(FIT_KEY, fit);
  } catch {
    // Bộ nhớ có thể bị tắt trong Node hoặc chế độ riêng tư.
  }
}

export function getFilmRate(slug: string): number {
  try {
    const raw = globalThis.sessionStorage?.getItem(RATE_KEY);
    if (!raw) return 1;
    const saved: unknown = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return 1;
    const value = saved as { slug?: unknown; rate?: unknown };
    return value.slug === slug && typeof value.rate === 'number' ? value.rate : 1;
  } catch {
    return 1;
  }
}

export function saveFilmRate(slug: string, rate: number): void {
  try {
    globalThis.sessionStorage?.setItem(RATE_KEY, JSON.stringify({ slug, rate }));
  } catch {
    // Bỏ qua khi sessionStorage không khả dụng.
  }
}

export function nextRate(current: number): number {
  const index = PLAYBACK_RATES.indexOf(current as (typeof PLAYBACK_RATES)[number]);
  return PLAYBACK_RATES[(index + 1 + PLAYBACK_RATES.length) % PLAYBACK_RATES.length];
}

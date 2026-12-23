/** Kiểm tra dữ liệu không tin cậy (API, tệp catalog, localStorage). */
export type Dict = Record<string, unknown>;

export const isDict = (v: unknown): v is Dict =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export const dict = (v: unknown): Dict => (isDict(v) ? v : {});

export const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

export const str = (v: unknown): string =>
  typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';

export const num = (v: unknown, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

/** Trả URL tuyệt đối http(s), ngược lại chuỗi rỗng (chặn `javascript:`, `data:`). */
export function httpUrl(v: unknown, base?: string): string {
  const raw = str(v).trim();
  if (!raw) return '';
  try {
    const url = new URL(raw, base);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

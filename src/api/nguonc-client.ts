import { Capacitor } from '@capacitor/core';
import { LruCache } from '../core/lru-cache';
import { dict } from '../core/safe';
import { toDetail, toPage } from './kkphim-mapper';
import type { FilmDetail, PaginatedFilms } from './types';

const TIMEOUT_MS = 12000;
const PAGE_SIZE = 12;
const cache = new LruCache<unknown>();

/** Web/Docker dùng `/api` proxy cùng domain để không lộ URL nguồn; native APK/Vite dev dùng URL cố định. */
function apiBase(): string {
  if (
    typeof window !== 'undefined' &&
    !Capacitor.isNativePlatform() &&
    location.protocol.startsWith('http') &&
    location.port !== '5173'
  ) {
    return '/api';
  }
  return 'https://phimapi.com';
}

async function getJson(path: string, query: Record<string, string | number> = {}): Promise<unknown> {
  const params = Object.entries(query)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&');
  const url = apiBase() + path + (params ? `?${params}` : '');
  const hit = cache.get(url);
  if (hit !== undefined) return hit;

  // AbortController thay cho AbortSignal.timeout vì TV cũ chưa có.
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  let body: unknown;
  try {
    const res = await fetch(url, { signal: abort.signal });
    if (!res.ok) throw new Error(`Nguồn phim báo lỗi ${res.status}.`);
    body = await res.json();
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Nguồn phim')) throw err;
    throw new Error('Không tải được dữ liệu. Hãy kiểm tra mạng rồi thử lại.');
  } finally {
    clearTimeout(timer);
  }
  // KKPhim trả `status: true` hoặc `"success"` tùy endpoint.
  const { status } = dict(body);
  if (status !== true && status !== 'success') throw new Error('Không tìm thấy nội dung yêu cầu.');
  cache.set(url, body);
  return body;
}

const seg = encodeURIComponent;
const films = async (path: string, page: number, query = {}): Promise<PaginatedFilms> =>
  toPage(await getJson(`/v1/api${path}`, { ...query, page, limit: PAGE_SIZE }));

export const getLatest = async (page = 1): Promise<PaginatedFilms> =>
  toPage(await getJson('/danh-sach/phim-moi-cap-nhat', { page }));

export const getList = (slug: string, page = 1) => films(`/danh-sach/${seg(slug)}`, page);
export const getByGenre = (slug: string, page = 1) => films(`/the-loai/${seg(slug)}`, page);
export const getByCountry = (slug: string, page = 1) => films(`/quoc-gia/${seg(slug)}`, page);
export const getByYear = (year: number | string, page = 1) => films(`/nam/${seg(year)}`, page);
/** KKPhim xếp ngôn ngữ vào danh sách `phim-vietsub`, `phim-thuyet-minh`, `phim-long-tieng`. */
export const getByLanguage = (slug: string, page = 1) => getList(`phim-${slug}`, page);

export const searchFilms = (keyword: string, page = 1) =>
  films('/tim-kiem', page, { keyword: keyword.trim() });

export const getFilm = async (slug: string): Promise<FilmDetail> =>
  toDetail(await getJson(`/phim/${seg(slug)}`));

export const clearApiCache = () => cache.clear();

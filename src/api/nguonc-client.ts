import { LruCache } from '../core/lru-cache';
import { dict } from '../core/safe';
import { getSettings } from '../core/storage';
import { toDetail, toPage } from './nguonc-mapper';
import type { FilmDetail, PaginatedFilms } from './types';

const TIMEOUT_MS = 12000;
const cache = new LruCache<unknown>();

async function getJson(path: string, query: Record<string, string | number> = {}): Promise<unknown> {
  const params = Object.entries(query)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&');
  const { proxyUrl, baseUrl } = getSettings();
  const url = (proxyUrl.trim() || baseUrl).replace(/\/+$/, '') + path + (params ? `?${params}` : '');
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
  if (dict(body).status !== 'success') throw new Error('Không tìm thấy nội dung yêu cầu.');
  cache.set(url, body);
  return body;
}

const seg = encodeURIComponent;
const films = async (path: string, page: number): Promise<PaginatedFilms> =>
  toPage(await getJson(`/films${path}`, { page }));

export const getLatest = (page = 1) => films('/phim-moi-cap-nhat', page);
export const getList = (slug: string, page = 1) => films(`/danh-sach/${seg(slug)}`, page);
export const getByGenre = (slug: string, page = 1) => films(`/the-loai/${seg(slug)}`, page);
export const getByCountry = (slug: string, page = 1) => films(`/quoc-gia/${seg(slug)}`, page);
export const getByYear = (year: number | string, page = 1) =>
  films(`/nam-phat-hanh/${seg(year)}`, page);
export const getByLanguage = (slug: string, page = 1) => films(`/ngon-ngu/${seg(slug)}`, page);

export const searchFilms = async (keyword: string, page = 1): Promise<PaginatedFilms> =>
  toPage(await getJson('/films/search', { keyword: keyword.trim(), page }));

export const getFilm = async (slug: string): Promise<FilmDetail> =>
  toDetail(await getJson(`/film/${seg(slug)}`));

export const clearApiCache = () => cache.clear();

import type { AppSettings, FilmItem, WatchProgress } from '../api/types';
import { dict, httpUrl, isDict, list, str } from './safe';

const PREFIX = 'ht:';
/** Địa chỉ mặc định cũ (NguonC), tự chuyển sang nguồn mới. */
const LEGACY_BASE_URL = 'https://phim.nguonc.com/api';
const MAX_SEARCH = 12;
const MAX_FILMS = 100;
const MAX_PROGRESS = 200;

export const DEFAULT_SETTINGS: AppSettings = {
  baseUrl: 'https://phimapi.com',
  proxyUrl: '',
  nasCatalogUrl: '',
  directUrls: {},
  virtualKeyboard: true,
  theme: 'dark',
};

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key) ?? 'null');
  } catch {
    return null;
  }
}

/** Trả `false` nếu không ghi được (hết dung lượng, chế độ riêng tư). */
function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const films = (key: string): FilmItem[] =>
  list(read(key)).filter((f): f is FilmItem => isDict(f) && typeof f.slug === 'string');

const putFirst = (key: string, film: FilmItem) =>
  write(key, [film, ...films(key).filter((f) => f.slug !== film.slug)].slice(0, MAX_FILMS));

export const getWatchLater = () => films('watchLater');
export const addWatchLater = (film: FilmItem) => putFirst('watchLater', film);
export const removeWatchLater = (slug: string) =>
  write('watchLater', getWatchLater().filter((f) => f.slug !== slug));

export const getHistory = () => films('history');
export const addHistory = (film: FilmItem) => putFirst('history', film);
export const clearHistory = () => write('history', []);

const progressMap = () => dict(read('progress')) as Record<string, WatchProgress>;

export const getProgress = (slug: string, episodeSlug: string): WatchProgress | undefined =>
  progressMap()[`${slug}/${episodeSlug}`];

export function saveProgress(p: Omit<WatchProgress, 'updatedAt'>): boolean {
  const map = progressMap();
  map[`${p.slug}/${p.episodeSlug}`] = { ...p, updatedAt: Date.now() };
  const newest = Object.entries(map)
    .sort((a, b) => b[1].updatedAt - a[1].updatedAt)
    .slice(0, MAX_PROGRESS);
  return write('progress', Object.fromEntries(newest));
}

export const getSearchHistory = (): string[] =>
  list(read('searchHistory')).filter((k): k is string => typeof k === 'string');

export function addSearchHistory(keyword: string): void {
  const k = keyword.trim();
  if (!k) return;
  const rest = getSearchHistory().filter((x) => x.toLowerCase() !== k.toLowerCase());
  write('searchHistory', [k, ...rest].slice(0, MAX_SEARCH));
}

export const clearSearchHistory = () => write('searchHistory', []);

export function getSettings(): AppSettings {
  const s = dict(read('settings'));
  const direct = Object.entries(dict(s.directUrls)).filter(([, url]) => httpUrl(url));
  const base = httpUrl(s.baseUrl);
  const legacy = base.replace(/\/+$/, '') === LEGACY_BASE_URL;
  return {
    baseUrl: (!legacy && base) || DEFAULT_SETTINGS.baseUrl,
    proxyUrl: str(s.proxyUrl),
    nasCatalogUrl: str(s.nasCatalogUrl),
    directUrls: Object.fromEntries(direct) as Record<string, string>,
    virtualKeyboard:
      typeof s.virtualKeyboard === 'boolean' ? s.virtualKeyboard : DEFAULT_SETTINGS.virtualKeyboard,
    theme: s.theme === 'light' ? 'light' : 'dark',
  };
}

export const saveSettings = (patch: Partial<AppSettings>) =>
  write('settings', { ...getSettings(), ...patch });

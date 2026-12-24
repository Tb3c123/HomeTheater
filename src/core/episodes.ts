import type { EpisodeItem, EpisodeServer, FilmDetail, FilmItem } from '../api/types';
import { getProgress } from './storage';

/** Chỉ giữ trường của thẻ phim để localStorage không phình vì dữ liệu chi tiết. */
export const toFilmItem = (f: FilmDetail): FilmItem => ({
  slug: f.slug,
  name: f.name,
  originalName: f.originalName,
  thumb: f.thumb,
  poster: f.poster,
  description: f.description.slice(0, 400),
  year: f.year,
  quality: f.quality,
  language: f.language,
  currentEpisode: f.currentEpisode,
  totalEpisodes: f.totalEpisodes,
});

export const plainText = (html: string): string =>
  new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '';

export const serverIndex = (servers: EpisodeServer[], raw: string | null): number =>
  Math.min(Math.max(0, Math.floor(Number(raw) || 0)), Math.max(0, servers.length - 1));

/** Tập nên xem: tập mở gần nhất; nếu đã xem hết thì tập kế; chưa xem gì thì tập đầu. */
export function resumeEpisode(slug: string, items: EpisodeItem[]) {
  let index = -1;
  let newest = 0;
  items.forEach((e, i) => {
    const p = getProgress(slug, e.slug);
    if (p && p.updatedAt > newest) {
      newest = p.updatedAt;
      index = i;
    }
  });
  if (index < 0) return { episode: items[0], started: false };
  const p = getProgress(slug, items[index]!.slug)!;
  const done = p.duration > 0 && p.time >= p.duration - 15;
  return { episode: items[done && items[index + 1] ? index + 1 : index], started: true };
}

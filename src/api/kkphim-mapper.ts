import { dict, httpUrl, list, num, str } from '../core/safe';
import type { CategoryGroup, EpisodeServer, FilmDetail, FilmItem, PaginatedFilms } from './types';

const CDN = 'https://phimimg.com';

/** Các endpoint `/v1/api` trả đường dẫn ảnh tương đối, cần ghép CDN. */
function image(v: unknown, cdn: string): string {
  const path = str(v).trim();
  if (!path) return '';
  if (/^https?:/i.test(path)) return httpUrl(path);
  return httpUrl(`${cdn.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`);
}

function toFilm(raw: unknown, cdn: string): FilmItem {
  const m = dict(raw);
  return {
    slug: str(m.slug),
    name: str(m.name),
    originalName: str(m.origin_name),
    // KKPhim: `poster_url` là ảnh dọc, `thumb_url` là ảnh ngang (ngược quy ước của app).
    thumb: image(m.poster_url, cdn) || image(m.thumb_url, cdn),
    poster: image(m.thumb_url, cdn) || image(m.poster_url, cdn),
    description: str(m.content),
    year: str(m.year),
    quality: str(m.quality),
    language: str(m.lang),
    currentEpisode: str(m.episode_current),
    totalEpisodes: num(parseInt(str(m.episode_total), 10)),
  };
}

/** Nhận cả dạng gốc `{ items, pagination }` lẫn dạng `{ data: { items, params } }`. */
export function toPage(raw: unknown): PaginatedFilms {
  const body = dict(raw);
  const data = isV1(body) ? dict(body.data) : body;
  const cdn = httpUrl(data.APP_DOMAIN_CDN_IMAGE) || CDN;
  const paginate = dict(data.pagination ?? dict(data.params).pagination);
  return {
    title: str(data.titlePage),
    items: list(data.items).map((i) => toFilm(i, cdn)).filter((f) => f.slug),
    page: num(paginate.currentPage, 1),
    totalPages: num(paginate.totalPages, 1),
    totalItems: num(paginate.totalItems),
  };
}

const isV1 = (body: Record<string, unknown>) => Object.keys(dict(body.data)).length > 0;

/** Bỏ giá trị giữ chỗ "Đang cập nhật". */
const names = (values: unknown[]): string[] =>
  values.map(str).filter((v) => v && v.toLowerCase() !== 'đang cập nhật');

function toCategories(movie: Record<string, unknown>): CategoryGroup[] {
  const group = (name: string, v: unknown) => ({
    name,
    items: names(list(v).map((i) => dict(i).name)),
  });
  return [group('Thể loại', movie.category), group('Quốc gia', movie.country)].filter(
    (g) => g.items.length,
  );
}

function toServers(raw: unknown): EpisodeServer[] {
  const servers = list(raw).map((server) => {
    const s = dict(server);
    const items = list(s.server_data).map((item) => {
      const e = dict(item);
      return {
        // Giao diện tự thêm chữ "Tập" nên bỏ tiền tố trùng.
        name: str(e.name).replace(/^Tập\s+/i, ''),
        slug: str(e.slug),
        embed: httpUrl(e.link_embed),
        m3u8: httpUrl(e.link_m3u8),
      };
    });
    return { name: str(s.server_name), items: items.filter((e) => e.slug) };
  });
  return servers.filter((s) => s.items.length);
}

function tmdbUrl(raw: unknown): string {
  const { id, type } = dict(raw);
  const kind = type === 'tv' || type === 'movie' ? type : '';
  return kind && str(id) ? `https://www.themoviedb.org/${kind}/${encodeURIComponent(str(id))}` : '';
}

function imdbUrl(raw: unknown): string {
  const id = str(dict(raw).id);
  return /^tt\d+$/.test(id) ? `https://www.imdb.com/title/${id}` : '';
}

export function toDetail(raw: unknown): FilmDetail {
  const body = dict(raw);
  const m = dict(body.movie);
  const rawTime = str(m.time).trim();
  const time = /^(phút\/tập|đang cập nhật|\?\s*phút)$/i.test(rawTime) ? '' : rawTime;
  return {
    ...toFilm(m, CDN),
    time,
    director: names(list(m.director)).join(', '),
    casts: names(list(m.actor)).join(', '),
    categories: toCategories(m),
    episodes: toServers(body.episodes),
    tmdbUrl: tmdbUrl(m.tmdb),
    imdbUrl: imdbUrl(m.imdb),
  };
}

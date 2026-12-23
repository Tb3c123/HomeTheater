import { dict, httpUrl, list, num, str } from '../core/safe';
import type { CategoryGroup, EpisodeServer, FilmDetail, FilmItem, PaginatedFilms } from './types';

export function toFilm(raw: unknown): FilmItem {
  const m = dict(raw);
  return {
    slug: str(m.slug),
    name: str(m.name),
    originalName: str(m.original_name),
    thumb: httpUrl(m.thumb_url_webp) || httpUrl(m.thumb_url),
    poster: httpUrl(m.poster_url_webp) || httpUrl(m.poster_url),
    description: str(m.description),
    year: str(m.year),
    quality: str(m.quality),
    language: str(m.language),
    currentEpisode: str(m.current_episode),
    totalEpisodes: num(m.total_episodes),
  };
}

export function toPage(raw: unknown): PaginatedFilms {
  const body = dict(raw);
  const paginate = dict(body.paginate);
  return {
    title: str(dict(body.cat).title),
    items: list(body.items).map(toFilm).filter((f) => f.slug),
    page: num(paginate.current_page, 1),
    totalPages: num(paginate.total_page, 1),
    totalItems: num(paginate.total_items),
  };
}

/** API trả `category` là object đánh số: { "1": { group, list } }. */
function toCategories(raw: unknown): CategoryGroup[] {
  return Object.values(dict(raw)).map((entry) => {
    const { group, list: items } = dict(entry);
    return { name: str(dict(group).name), items: list(items).map((i) => str(dict(i).name)) };
  });
}

function toServers(raw: unknown): EpisodeServer[] {
  return list(raw).map((server) => {
    const s = dict(server);
    const items = list(s.items).map((item) => {
      const e = dict(item);
      return { name: str(e.name), slug: str(e.slug), embed: httpUrl(e.embed) };
    });
    return { name: str(s.server_name), items: items.filter((e) => e.slug) };
  });
}

export function toDetail(raw: unknown): FilmDetail {
  const m = dict(dict(raw).movie);
  return {
    ...toFilm(m),
    time: str(m.time),
    director: str(m.director),
    casts: str(m.casts),
    categories: toCategories(m.category),
    episodes: toServers(m.episodes),
    tmdbUrl: httpUrl(dict(m.tmdb).url),
    imdbUrl: httpUrl(dict(m.imdb).url),
  };
}

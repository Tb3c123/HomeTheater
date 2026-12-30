import { fetchNasCatalog } from '../../api/nas-catalog';
import { getFilm } from '../../api/nguonc-client';
import type { EpisodeItem, EpisodeServer, FilmItem } from '../../api/types';
import { resumeEpisode, serverIndex, toFilmItem } from '../../core/episodes';
import { href, type Route } from '../../core/router';
import { httpUrl } from '../../core/safe';
import { getSettings } from '../../core/storage';

export interface WatchSource {
  slug: string;
  episodeSlug: string;
  title: string;
  film?: FilmItem;
  /** URL .m3u8/.mp4 phát trực tiếp; rỗng thì dùng `embed`. */
  direct: string;
  embed: string;
  detail: string;
  prev?: string;
  next?: string;
  otherServer?: { label: string; to: string };
  servers?: EpisodeServer[];
  serverIndex?: number;
  /** Server dự phòng chưa thử, có cùng tập và có luồng phát trực tiếp. */
  fallback?: string;
  /** Đã thử dự phòng: nút Thử lại quay về server đầu tiên. */
  retry?: string;
}

const isMedia = (url: string) => !!url && /\.(m3u8|mp4)$/i.test(new URL(url).pathname);

function directUrl(slug: string, episode: EpisodeItem): string {
  const override = getSettings().directUrls[`${slug}/${episode.slug}`];
  const own = httpUrl(episode.directUrl) || httpUrl(override);
  return own || episode.m3u8 || (isMedia(episode.embed) ? episode.embed : '');
}

/** Danh sách server đã thử nằm trên URL (`tried=0,1`) nên không cần giữ trạng thái. */
function findFallback(slug: string, servers: EpisodeServer[], s: number, ep: EpisodeItem, tried: number[]) {
  const used = [...tried, s];
  for (let step = 1; step < servers.length; step++) {
    const n = (s + step) % servers.length;
    const list = servers[n]!.items;
    // Chỉ nhận đúng tập (không đoán theo thứ tự) để không nhảy nhầm tập.
    const same = list.find((e) => e.slug === ep.slug) ?? list.find((e) => e.name === ep.name);
    if (used.includes(n) || !same || !directUrl(slug, same)) continue;
    return href('watch', [slug, same.slug], { server: String(n), tried: used.join(',') });
  }
  return undefined;
}

async function nasSource(route: Route): Promise<WatchSource> {
  const url = httpUrl(route.query.get('u') ?? route.query.get('url'));
  if (!url) throw new Error('Địa chỉ phát không hợp lệ.');
  const { nasCatalogUrl } = getSettings();
  // Catalog lỗi vẫn phát được, chỉ mất tên và nút chuyển tập.
  const all = nasCatalogUrl ? await fetchNasCatalog(nasCatalogUrl).catch(() => []) : [];
  const found = all.find((i) => i.url === url);
  const group = found ? all.filter((i) => i.group === found.group) : [];
  const at = group.findIndex((i) => i.url === url);
  const to = (i: number) => {
    const item = at < 0 ? undefined : group[i];
    return item ? href('watch', ['nas'], { u: item.url }) : undefined;
  };
  return {
    slug: 'nas',
    episodeSlug: url,
    title: found?.title ?? 'Phim trên NAS',
    direct: url,
    embed: '',
    detail: href('home'),
    prev: to(at - 1),
    next: to(at + 1),
  };
}

export async function loadSource(route: Route): Promise<WatchSource> {
  const [slug = '', wanted] = route.params;
  const hasUrl = route.query.has('u') || route.query.has('url');
  if (hasUrl && (!slug || slug === 'nas')) return nasSource(route);
  const film = await getFilm(slug);
  const servers = film.episodes;
  const s = serverIndex(servers, route.query.get('server'));
  const items: EpisodeItem[] = servers[s]?.items ?? [];
  const episode = wanted ? items.find((e) => e.slug === wanted) : resumeEpisode(slug, items).episode;
  if (!episode) throw new Error('Không tìm thấy tập phim này trên server đã chọn.');
  const at = items.indexOf(episode);
  const to = (ep: EpisodeItem | undefined, server = s) =>
    ep ? href('watch', [slug, ep.slug], { server: String(server) }) : undefined;

  let otherServer: WatchSource['otherServer'];
  for (let step = 1; step < servers.length && !otherServer; step++) {
    const n = (s + step) % servers.length;
    const list = servers[n]!.items;
    const same = list.find((e) => e.slug === episode.slug) ?? list[at];
    const link = to(same, n);
    if (link) otherServer = { label: servers[n]!.name || `Server ${n + 1}`, to: link };
  }
  const tried = (route.query.get('tried') ?? '').split(',').filter(Boolean).map(Number);
  const first = tried[0];
  return {
    slug,
    episodeSlug: episode.slug,
    title: `${film.name} · Tập ${episode.name}`,
    film: toFilmItem(film),
    direct: directUrl(slug, episode),
    embed: episode.embed,
    detail: href('detail', [slug], { server: String(s) }),
    prev: to(items[at - 1]),
    next: to(items[at + 1]),
    otherServer,
    servers,
    serverIndex: s,
    fallback: findFallback(slug, servers, s, episode, tried),
    retry: first === undefined ? undefined : to(episode, first),
  };
}

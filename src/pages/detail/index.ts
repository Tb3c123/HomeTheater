import { getFilm } from '../../api/nguonc-client';
import type { FilmDetail } from '../../api/types';
import { plainText, resumeEpisode, serverIndex, toFilmItem } from '../../core/episodes';
import { href } from '../../core/router';
import { addWatchLater, getWatchLater, removeWatchLater } from '../../core/storage';
import { button, h, link } from '../../ui/dom';
import { errorState } from '../../ui/states';
import type { PageContext } from '../context';
import { episodePicker } from './episodes';

function image(src: string, cls: string): HTMLElement {
  const img = h('img', { class: cls, alt: '', decoding: 'async' });
  img.onerror = () => img.remove();
  img.src = src;
  return img;
}

function laterButton(film: FilmDetail): HTMLButtonElement {
  const saved = () => getWatchLater().some((f) => f.slug === film.slug);
  const label = () => (saved() ? '✓ Đã lưu' : '+ Xem sau');
  const el = button(label(), 'd:later', () => {
    const ok = saved() ? removeWatchLater(film.slug) : addWatchLater(toFilmItem(film));
    el.textContent = ok ? label() : 'Không lưu được (bộ nhớ đầy)';
  });
  return el;
}

const external = (url: string, label: string) =>
  h(
    'a',
    {
      class: 'chip',
      href: url,
      target: '_blank',
      rel: 'noopener noreferrer',
      'data-focusable': 'true',
      'data-key': `d:${label}`,
    },
    `${label} ↗`,
  );

function header(film: FilmDetail, server: number): HTMLElement {
  const meta = [film.year, film.quality, film.language, film.time, film.currentEpisode];
  const facts: [string, string][] = [
    ...film.categories.map((c): [string, string] => [c.name, c.items.join(', ')]),
    ['Đạo diễn', film.director],
    ['Diễn viên', film.casts],
  ];
  const { episode, started } = resumeEpisode(film.slug, film.episodes[server]?.items ?? []);
  const actions = h('div', { class: 'actions' });
  if (episode) {
    const to = href('watch', [film.slug, episode.slug], { server: String(server) });
    const text = started ? `▶ Xem tiếp tập ${episode.name}` : '▶ Xem ngay';
    const watch = link(to, 'd:watch', 'btn btn-primary', text);
    watch.setAttribute('data-autofocus', '');
    actions.append(watch);
  }
  actions.append(laterButton(film));
  if (film.tmdbUrl) actions.append(external(film.tmdbUrl, 'TMDB'));
  if (film.imdbUrl) actions.append(external(film.imdbUrl, 'IMDb'));

  const info = h(
    'div',
    { class: 'detail-info' },
    h('h1', {}, film.name),
    h('p', { class: 'dim' }, film.originalName),
    h('p', { class: 'dim' }, meta.filter(Boolean).join(' · ')),
    actions,
    h('p', { class: 'detail-desc' }, plainText(film.description)),
    ...facts.filter(([, v]) => v).map(([k, v]) => h('p', { class: 'detail-fact' }, `${k}: ${v}`)),
  );
  const fallback = h('span', { class: 'card-fallback' }, film.name);
  const poster = h('div', { class: 'card-poster detail-poster' }, fallback);
  if (film.thumb) poster.append(image(film.thumb, 'loaded'));
  const el = h('section', { class: 'detail-head' }, poster, info);
  if (film.poster) el.prepend(image(film.poster, 'detail-backdrop'));
  return el;
}

export async function detailPage(ctx: PageContext): Promise<void> {
  const { view, route, ready, reload, back } = ctx;
  const backBtn = button('‹ Quay lại', 'd:back', back);
  const loading = h('div', { class: 'hero skeleton' });
  view.append(backBtn, loading);
  let film: FilmDetail;
  try {
    film = await getFilm(route.params[0] ?? '');
  } catch (err) {
    loading.remove();
    view.append(errorState(err, reload, 'd:retry'));
    return;
  }
  loading.remove();
  const server = serverIndex(film.episodes, route.query.get('server'));
  let head = header(film, server);
  const picker = episodePicker(film, server, (next) => {
    // Nút “Xem ngay” phải theo server đang chọn.
    const fresh = header(film, next);
    head.replaceWith(fresh);
    head = fresh;
  });
  view.append(head, picker);
  ready();
}

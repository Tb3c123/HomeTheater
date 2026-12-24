import { getLatest, getList } from '../api/nguonc-client';
import type { PaginatedFilms } from '../api/types';
import { href } from '../core/router';
import { getHistory, getWatchLater } from '../core/storage';
import { h } from '../ui/dom';
import { createFilmRow } from '../ui/film-row';
import { emptyState, errorState } from '../ui/states';
import type { PageContext } from './context';
import { hero } from './hero';

const ROWS = [
  { id: 'moi', title: 'Mới cập nhật', load: () => getLatest() },
  { id: 'phim-bo', title: 'Phim bộ', load: () => getList('phim-bo') },
  { id: 'phim-le', title: 'Phim lẻ', load: () => getList('phim-le') },
  { id: 'tv-shows', title: 'TV Shows', load: () => getList('tv-shows') },
  { id: 'hoat-hinh', title: 'Hoạt hình', load: () => getList('hoat-hinh') },
];

export async function homePage({ view, ready, reload }: PageContext): Promise<void> {
  const top = h('div', { class: 'hero-slot' }, h('div', { class: 'hero skeleton' }));
  const rows = ROWS.map((def) => ({
    ...def,
    row: createFilmRow(def.id, def.title, href('browse', [def.id])),
  }));
  const saved = [
    { id: 'xem-tiep', title: 'Xem tiếp', films: getHistory(), more: '' },
    { id: 'xem-sau', title: 'Xem sau', films: getWatchLater(), more: href('browse', ['xem-sau']) },
  ].flatMap(({ id, title, films, more }) => {
    if (!films.length) return [];
    const row = createFilmRow(id, title, more);
    row.setFilms(films.slice(0, 20));
    return [row.el];
  });
  view.append(top, ...saved, ...rows.map((r) => r.row.el));

  const fillRow = async ({ id, load, row }: (typeof rows)[number]) => {
    let data: PaginatedFilms;
    try {
      data = await load();
    } catch (err) {
      row.setMessage(errorState(err, reload, `retry:${id}`));
      if (id === 'moi') top.textContent = '';
      return;
    }
    if (data.items.length) row.setFilms(data.items);
    else row.setMessage(emptyState('Chưa có phim trong mục này.'));
    if (id !== 'moi') return;
    top.textContent = '';
    const first = data.items[0];
    if (first) top.append(hero(first));
    ready();
  };
  await Promise.all(rows.map(fillRow));
}

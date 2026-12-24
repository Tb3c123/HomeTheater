import type { FilmItem } from '../api/types';
import { h, link } from './dom';
import { filmCard } from './film-card';
import { skeletonCards } from './states';

/** Một hàng phim cuộn ngang; D-pad tự cuộn nhờ `scrollIntoView` khi đổi focus. */
export function createFilmRow(id: string, title: string, moreHref: string) {
  const track = h('div', { class: 'row-track' }, ...skeletonCards(7));
  const el = h('section', { class: 'row' }, h('h2', {}, title), track);

  return {
    el,
    setFilms(films: FilmItem[]): void {
      track.textContent = '';
      track.append(...films.map((f) => filmCard(f, id)));
      if (moreHref) track.append(link(moreHref, `${id}:more`, 'card-more', 'Xem tất cả ›'));
    },
    setMessage(node: Node): void {
      track.textContent = '';
      track.append(node);
    },
  };
}

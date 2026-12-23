import type { FilmItem, NasCatalogItem } from '../api/types';
import { href } from '../core/router';
import { h, link } from './dom';

interface CardData {
  title: string;
  image: string;
  badges: string[];
  to: string;
  key: string;
}

function poster(image: string, title: string): HTMLElement {
  const box = h('div', { class: 'card-poster' }, h('span', { class: 'card-fallback' }, title));
  if (!image) return box;
  const img = h('img', { alt: '', loading: 'lazy', decoding: 'async' });
  // Ảnh lỗi thì gỡ đi để lộ tên phim dự phòng phía dưới.
  img.onerror = () => img.remove();
  img.onload = () => img.classList.add('loaded');
  img.src = image;
  box.append(img);
  return box;
}

export function card(data: CardData): HTMLAnchorElement {
  const frame = poster(data.image, data.title);
  const badges = data.badges.filter(Boolean).map((b) => h('span', { class: 'badge' }, b));
  if (badges.length) frame.append(h('div', { class: 'badges' }, ...badges));
  const el = link(data.to, data.key, 'card', frame, h('span', { class: 'card-title' }, data.title));
  el.title = data.title;
  return el;
}

export const filmCard = (film: FilmItem, scope: string) =>
  card({
    title: film.name,
    image: film.thumb || film.poster,
    badges: [film.quality, film.currentEpisode],
    to: href('detail', [film.slug]),
    key: `${scope}:${film.slug}`,
  });

export const nasCard = (item: NasCatalogItem, index: number) =>
  card({
    title: item.title,
    image: item.poster ?? '',
    badges: [item.group ?? ''],
    to: href('watch', ['nas'], { u: item.url }),
    key: `nas:${index}`,
  });

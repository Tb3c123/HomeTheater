import type { FilmItem } from '../api/types';
import { href } from '../core/router';
import { addWatchLater, getWatchLater, removeWatchLater } from '../core/storage';
import { button, h, link } from '../ui/dom';

function laterButton(film: FilmItem): HTMLButtonElement {
  const saved = () => getWatchLater().some((f) => f.slug === film.slug);
  const label = () => (saved() ? '✓ Đã lưu xem sau' : '+ Xem sau');
  const el = button(label(), 'hero:later', () => {
    const ok = saved() ? removeWatchLater(film.slug) : addWatchLater(film);
    el.textContent = ok ? label() : 'Không lưu được (bộ nhớ đầy)';
  });
  return el;
}

export function hero(film: FilmItem): HTMLElement {
  const watch = link(href('watch', [film.slug]), 'hero:watch', 'btn btn-primary', 'Xem ngay');
  watch.setAttribute('data-autofocus', '');
  const meta = [film.year, film.quality, film.language, film.currentEpisode].filter(Boolean);
  const info = h(
    'div',
    { class: 'hero-info' },
    h('h1', {}, film.name),
    h('p', { class: 'dim' }, meta.join(' · ')),
    h('p', { class: 'hero-desc' }, film.description.replace(/<[^>]*>/g, '')),
    h('div', { class: 'actions' }, watch, laterButton(film)),
  );
  const el = h('section', { class: 'hero' }, info);
  const image = film.poster || film.thumb;
  if (image) {
    const img = h('img', { class: 'hero-art', alt: '', decoding: 'async' });
    img.onerror = () => img.remove();
    img.src = image;
    el.append(img);
  }
  return el;
}

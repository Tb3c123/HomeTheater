import type { FilmDetail } from '../../api/types';
import { href } from '../../core/router';
import { getProgress } from '../../core/storage';
import { button, fill, h, link } from '../../ui/dom';
import { emptyState } from '../../ui/states';

/** Tab server + lưới tập. Đổi tab không tạo mục lịch sử mới. */
export function episodePicker(
  film: FilmDetail,
  initial: number,
  onServer: (index: number) => void,
): HTMLElement {
  if (!film.episodes.length) return emptyState('Phim này chưa có tập nào để phát.');
  const grid = h('div', { class: 'episodes' });

  const tabs = film.episodes.map((server, i) => {
    const label = server.name || `Server ${i + 1}`;
    return button(label, `d:server:${i}`, () => select(i, true), 'chip');
  });

  function select(index: number, byUser: boolean): void {
    tabs.forEach((t, i) => {
      if (i === index) t.setAttribute('aria-current', 'true');
      else t.removeAttribute('aria-current');
    });
    const items = film.episodes[index]?.items ?? [];
    fill(
      grid,
      ...items.map((e) => {
        const to = href('watch', [film.slug, e.slug], { server: String(index) });
        const seen = getProgress(film.slug, e.slug);
        const el = link(to, `d:ep:${e.slug}`, 'chip episode', e.name || e.slug);
        if (seen) {
          const percent = seen.duration > 0 ? Math.round((seen.time / seen.duration) * 100) : 0;
          el.classList.add('seen');
          el.append(h('small', {}, percent ? `đã xem ${Math.min(100, percent)}%` : 'đã mở'));
        }
        return el;
      }),
    );
    if (!byUser) return;
    const query = { server: String(index) };
    history.replaceState(history.state, '', href('detail', [film.slug], query));
    onServer(index);
  }

  select(initial, false);
  return h(
    'section',
    {},
    h('h2', {}, 'Server'),
    h('div', { class: 'server-tabs' }, ...tabs),
    h('h2', {}, 'Tập phim'),
    grid,
  );
}

import { href } from '../../core/router';
import type { SpatialNav } from '../../core/spatial-nav';
import * as store from '../../core/storage';
import { button, fill, h, link } from '../../ui/dom';
import { statusLine } from './field';

export function historySection(nav: SpatialNav): HTMLElement {
  const status = statusLine();
  const films = h('div', { class: 'chips' });
  const words = h('div', { class: 'chips' });

  const show = () => {
    const watched = store.getHistory().map((f) =>
      link(href('detail', [f.slug]), `s:h:${f.slug}`, 'chip', f.name),
    );
    const searched = store.getSearchHistory().map((q) =>
      link(href('search', [], { q }), `s:q:${q}`, 'chip', q),
    );
    fill(films, ...(watched.length ? watched : ['Chưa có lịch sử xem.']));
    fill(words, ...(searched.length ? searched : ['Chưa có lịch sử tìm kiếm.']));
  };

  /** Phải nhấn hai lần để không xóa nhầm bằng remote. */
  const clear = (label: string, key: string, run: () => void) => {
    let armed = false;
    const el = button(label, key, () => {
      if (!armed) {
        armed = true;
        el.textContent = 'Nhấn lần nữa để xóa';
        return;
      }
      armed = false;
      el.textContent = label;
      run();
      show();
      const ok = !(key === 's:ch' ? store.getHistory() : store.getSearchHistory()).length;
      if (ok) status.ok('Đã xóa.');
      else status.error('Không xóa được lịch sử.');
      nav.focus(el);
    });
    el.addEventListener('blur', () => {
      armed = false;
      el.textContent = label;
    });
    return el;
  };

  show();
  return h(
    'section',
    {},
    h('h2', {}, 'Lịch sử xem'),
    films,
    clear('Xóa lịch sử xem', 's:ch', store.clearHistory),
    h('h2', {}, 'Lịch sử tìm kiếm'),
    words,
    clear('Xóa lịch sử tìm kiếm', 's:cs', store.clearSearchHistory),
    status.el,
  );
}

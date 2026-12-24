import { href } from '../../core/router';
import type { SpatialNav } from '../../core/spatial-nav';
import { button, h, link } from '../../ui/dom';
import { FILTERS, TABS } from './options';

function chip(path: string[], label: string, active: boolean): HTMLAnchorElement {
  const el = link(href('browse', path), `chip:${path.join('/')}`, 'chip', label);
  if (active) el.setAttribute('aria-current', 'true');
  return el;
}

/** Thanh mục + bảng lọc thu gọn (đóng được bằng phím Back). */
export function filterBar(head: string, value: string, nav: SpatialNav): HTMLElement {
  const panel = h(
    'div',
    { class: 'filter-panel', hidden: '' },
    h('p', { class: 'dim' }, 'Nguồn phim chỉ lọc được một tiêu chí mỗi lần.'),
    ...FILTERS.map((group) =>
      h(
        'div',
        { class: 'filter-group' },
        h('h2', {}, group.label),
        ...group.options.map(([slug, label]) =>
          chip([group.id, slug], label, head === group.id && value === slug),
        ),
      ),
    ),
  );
  let release: (() => void) | undefined;
  const close = () => {
    release?.();
    release = undefined;
    panel.hidden = true;
    nav.focus(toggle);
  };
  const toggle = button('Bộ lọc ▾', 'filter:toggle', () => {
    if (!panel.hidden) return close();
    panel.hidden = false;
    release = nav.pushBack(close);
  }, 'chip');
  const tabs = TABS.map(([slug, label]) => chip([slug], label, head === slug));
  return h('div', { class: 'filters' }, h('div', { class: 'chips' }, ...tabs, toggle), panel);
}

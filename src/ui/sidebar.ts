import { href, type Route } from '../core/router';
import { h, link } from './dom';
import { icon, type IconName } from './icons';

const ITEMS: { id: string; label: string; icon: IconName; to: string }[] = [
  { id: 'home', label: 'Trang chủ', icon: 'home', to: href('home') },
  { id: 'phim-bo', label: 'Phim bộ', icon: 'series', to: href('browse', ['phim-bo']) },
  { id: 'phim-le', label: 'Phim lẻ', icon: 'movie', to: href('browse', ['phim-le']) },
  { id: 'tv-shows', label: 'TV Shows', icon: 'tv', to: href('browse', ['tv-shows']) },
  { id: 'search', label: 'Tìm kiếm', icon: 'search', to: href('search') },
  { id: 'xem-sau', label: 'Xem sau', icon: 'later', to: href('browse', ['xem-sau']) },
  { id: 'settings', label: 'Cài đặt', icon: 'settings', to: href('settings') },
];

export function createSidebar() {
  const links = ITEMS.map((item) => {
    const el = link(item.to, `nav:${item.id}`, 'nav-item', icon(item.icon));
    el.append(h('span', { class: 'nav-label' }, item.label));
    el.setAttribute('aria-label', item.label);
    return { id: item.id, el };
  });
  const el = h('nav', { class: 'sidebar', 'aria-label': 'Menu chính' }, ...links.map((l) => l.el));

  return {
    el,
    setActive(route: Route): void {
      const id = route.name === 'browse' ? (route.params[0] ?? 'phim-bo') : route.name;
      for (const l of links) {
        if (l.id === id) l.el.setAttribute('aria-current', 'page');
        else l.el.removeAttribute('aria-current');
      }
    },
  };
}

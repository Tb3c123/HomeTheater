import type { EpisodeServer } from '../../api/types';
import { href } from '../../core/router';
import type { SpatialNav } from '../../core/spatial-nav';
import { button, fill, focusAttrs, h } from '../../ui/dom';

interface DrawerOptions {
  root: HTMLElement;
  nav: SpatialNav;
  slug: string;
  currentEpisodeSlug: string;
  servers: EpisodeServer[];
  initialServer: number;
  onSelect: (to: string) => void;
  onClose?: () => void;
}

export function createEpisodeDrawer(opts: DrawerOptions) {
  let serverIndex = Math.max(0, Math.min(opts.initialServer, opts.servers.length - 1));
  let openState = false;
  let popBack: (() => void) | undefined;
  const backdrop = h('div', { class: 'drawer-backdrop', hidden: '' });
  const panel = h('section', { class: 'drawer', role: 'dialog', 'aria-label': 'Chọn tập' });
  const heading = h('header', { class: 'drawer-head' }, h('h2', {}, 'Chọn tập'));
  const content = h('div', { class: 'drawer-content' });
  heading.append(button('✕', 'watch-drawer-close', close, 'drawer-close'));
  panel.append(heading, content);
  backdrop.append(panel);
  opts.root.append(backdrop);

  function render(): void {
    const tabs = h('div', { class: 'drawer-servers', role: 'tablist' });
    const grid = h('div', { class: 'drawer-grid' });
    if (opts.servers.length > 1) opts.servers.forEach((server, index) => {
      const tab = button(server.name, `watch-server-${index}`, () => {
        serverIndex = index;
        render();
      }, index === serverIndex ? 'is-current' : '');
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', String(index === serverIndex));
      tabs.append(tab);
    });
    const items = opts.servers[serverIndex]?.items ?? [];
    items.forEach((episode, index) => {
      const current = episode.slug === opts.currentEpisodeSlug;
      const key = `watch-episode-${index}`;
      const item = h('button', { type: 'button', class: `drawer-episode${current ? ' is-current' : ''}`,
        ...focusAttrs(key) }, episode.name);
      item.addEventListener('click', () => {
        opts.onSelect(href('watch', [opts.slug, episode.slug], { server: String(serverIndex) }));
      });
      item.setAttribute('aria-current', String(current));
      item.setAttribute('aria-label', `Tập ${episode.name}${current ? ', đang xem' : ''}`);
      grid.append(item);
    });
    fill(content, ...(opts.servers.length > 1 ? [tabs] : []), grid);
  }

  function open(): void {
    if (openState) return;
    openState = true;
    backdrop.hidden = false;
    popBack = opts.nav.pushBack(close);
    const current = panel.querySelector<HTMLElement>('[aria-current="true"]');
    opts.nav.focus(current ?? panel.querySelector<HTMLElement>('[data-focusable="true"]'));
  }

  function close(): void {
    if (!openState) return;
    openState = false;
    backdrop.hidden = true;
    popBack?.();
    popBack = undefined;
    opts.onClose?.();
  }

  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) close(); });
  render();
  return {
    open,
    close,
    isOpen: () => openState,
    destroy(): void {
      close();
      backdrop.remove();
    },
  };
}

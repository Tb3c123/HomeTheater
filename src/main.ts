import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/cards.css';
import './styles/pages.css';
import './styles/detail.css';
import './styles/watch.css';
import './styles/watch-player.css';
import './styles/watch-drawer.css';
import './styles/settings.css';
import { bindAndroidBack, createExitGuard, exitApp } from './core/capacitor-back';
import { createRouter, type Route } from './core/router';
import { createSpatialNav } from './core/spatial-nav';
import { getSettings } from './core/storage';
import { applyTheme } from './core/theme';
import { browsePage } from './pages/browse';
import type { PageContext } from './pages/context';
import { detailPage } from './pages/detail';
import { homePage } from './pages/home';
import { searchPage } from './pages/search';
import { settingsPage } from './pages/settings';
import { watchPage } from './pages/watch';
import { fill, h } from './ui/dom';
import { createSidebar } from './ui/sidebar';

const app = document.getElementById('app')!;
const main = h('main', { class: 'main', 'data-zone': 'main' });
const sidebar = createSidebar();
const exitToast = h(
  'div',
  { class: 'exit-toast', role: 'status', 'aria-live': 'polite' },
  'Bấm Back thêm lần nữa để thoát',
);
const exitGuard = createExitGuard({
  onWarn: (show) => exitToast.classList.toggle('show', show),
  onExit: exitApp,
});
const nav = createSpatialNav(() => {
  if (!router.back()) exitGuard.press();
});
let turn = 0;
let cleanups: (() => void)[] = [];

async function render(route: Route): Promise<void> {
  const current = ++turn;
  cleanups.splice(0).forEach((run) => run());
  (document.activeElement as HTMLElement | null)?.blur();
  nav.reset();
  if (route.name !== 'home') exitGuard.reset();
  sidebar.setActive(route);
  const view = h('div', {});
  fill(main, view);

  const restore = (final: boolean) => {
    if (current === turn) nav.restore(final);
  };
  const ctx: PageContext = {
    view,
    route,
    nav,
    ready: () => restore(false),
    reload: () => void render(route).then(() => restore(true)),
    replace: (to) => router.replace(to),
    back: () => router.back(),
    onLeave: (cleanup) => cleanups.push(cleanup),
  };
  if (route.name === 'home') await homePage(ctx);
  else if (route.name === 'browse') await browsePage(ctx);
  else if (route.name === 'search') await searchPage(ctx);
  else if (route.name === 'detail') await detailPage(ctx);
  else if (route.name === 'watch') await watchPage(ctx);
  else settingsPage(ctx);
  restore(true);
}

const router = createRouter(render);
applyTheme(getSettings().theme);
app.append(sidebar.el, main, exitToast);
nav.start();
bindAndroidBack();
router.start();

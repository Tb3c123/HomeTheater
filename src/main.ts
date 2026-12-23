import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/cards.css';
import './styles/pages.css';
import { createRouter, type Route } from './core/router';
import { createSpatialNav } from './core/spatial-nav';
import { browsePage } from './pages/browse';
import type { PageContext } from './pages/context';
import { homePage } from './pages/home';
import { placeholderPage } from './pages/placeholder';
import { searchPage } from './pages/search';
import { fill, h } from './ui/dom';
import { createSidebar } from './ui/sidebar';

const app = document.getElementById('app')!;
const main = h('main', { class: 'main', 'data-zone': 'main' });
const sidebar = createSidebar();
const nav = createSpatialNav(() => router.back());
let turn = 0;

async function render(route: Route): Promise<void> {
  const current = ++turn;
  (document.activeElement as HTMLElement | null)?.blur();
  nav.reset();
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
  };
  if (route.name === 'home') await homePage(ctx);
  else if (route.name === 'browse') await browsePage(ctx);
  else if (route.name === 'search') await searchPage(ctx);
  else placeholderPage(ctx, () => router.back());
  restore(true);
}

const router = createRouter(render);
app.append(sidebar.el, main);
nav.start();
router.start();

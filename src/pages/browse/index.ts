import { fetchNasCatalog } from '../../api/nas-catalog';
import { href } from '../../core/router';
import { getHistory, getSettings, getWatchLater } from '../../core/storage';
import { h, link } from '../../ui/dom';
import { filmCard, nasCard } from '../../ui/film-card';
import { emptyState, errorState, grid, pager, skeletonCards } from '../../ui/states';
import { filterBar } from './filters';
import { resolveView } from './options';
import type { PageContext } from '../context';

const NAS_PAGE = 30;

interface Result {
  cards: HTMLElement[];
  page: number;
  totalPages: number;
  empty: string;
  action?: Node;
}

async function loadView(head: string, value: string, page: number): Promise<Result> {
  if (head === 'xem-sau' || head === 'lich-su') {
    const films = head === 'xem-sau' ? getWatchLater() : getHistory();
    const empty = head === 'xem-sau' ? 'Chưa có phim nào trong Xem sau.' : 'Chưa có lịch sử xem.';
    return { cards: films.map((f) => filmCard(f, head)), page: 1, totalPages: 1, empty };
  }
  if (head === 'nas') {
    const url = getSettings().nasCatalogUrl;
    if (!url) {
      const action = link(href('settings'), 'nas:settings', 'btn', 'Mở Cài đặt');
      return { cards: [], page: 1, totalPages: 1, empty: 'Chưa cấu hình catalog NAS.', action };
    }
    const items = await fetchNasCatalog(url);
    const totalPages = Math.max(1, Math.ceil(items.length / NAS_PAGE));
    const current = Math.min(page, totalPages);
    const start = (current - 1) * NAS_PAGE;
    const cards = items.slice(start, start + NAS_PAGE).map((it, i) => nasCard(it, start + i));
    return { cards, page: current, totalPages, empty: 'Catalog NAS đang trống.' };
  }
  const data = await resolveView(head, value).load(page);
  return {
    cards: data.items.map((f) => filmCard(f, 'browse')),
    page: data.page,
    totalPages: data.totalPages,
    empty: 'Không có phim phù hợp.',
  };
}

export async function browsePage({ view, route, nav, ready, reload }: PageContext): Promise<void> {
  const [head = 'phim-bo', value = ''] = route.params;
  const page = Math.max(1, Math.floor(Number(route.query.get('page')) || 1));
  const body = h('div', {}, grid(skeletonCards(10)));
  view.append(h('h1', {}, resolveView(head, value).title), filterBar(head, value, nav), body);
  if (head === 'nas') view.querySelector('h1')!.textContent = 'Nguồn NAS';

  try {
    const result = await loadView(head, value, page);
    body.textContent = '';
    if (!result.cards.length) {
      body.append(emptyState(result.empty, ...(result.action ? [result.action] : [])));
    } else {
      result.cards[0]!.setAttribute('data-autofocus', '');
      body.append(grid(result.cards));
    }
    if (result.totalPages > 1) {
      const path = value ? [head, value] : [head];
      const to = (p: number) => href('browse', path, { page: String(p) });
      body.append(pager(result.page, result.totalPages, to));
    }
  } catch (err) {
    body.textContent = '';
    body.append(errorState(err, reload));
  }
  ready();
}

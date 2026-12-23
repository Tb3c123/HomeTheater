import type { PaginatedFilms } from '../api/types';
import { clearSearchHistory, getSearchHistory } from '../core/storage';
import { button, fill, h } from '../ui/dom';
import { filmCard } from '../ui/film-card';
import { emptyState, errorState, grid, skeletonCards } from '../ui/states';

interface ResultHooks {
  stale: () => boolean;
  onPage: (page: number) => void;
  onOpen: () => void;
  retry: () => void;
}

export async function renderResults(
  box: HTMLElement,
  load: () => Promise<PaginatedFilms>,
  hooks: ResultHooks,
): Promise<void> {
  fill(box, grid(skeletonCards(5)));
  try {
    const data = await load();
    if (hooks.stale()) return;
    if (!data.items.length) return fill(box, emptyState('Không tìm thấy phim phù hợp.'));
    const cards = data.items.map((f) => filmCard(f, 'search'));
    for (const c of cards) c.addEventListener('click', hooks.onOpen);
    fill(box, h('p', { class: 'dim' }, `Tìm thấy ${data.totalItems} phim.`), grid(cards));
    if (data.totalPages <= 1) return;
    const step = (label: string, page: number, key: string) =>
      page >= 1 && page <= data.totalPages
        ? button(label, key, () => hooks.onPage(page))
        : h('span', { class: 'btn btn-off' }, label);
    box.append(
      h(
        'div',
        { class: 'pager' },
        step('‹ Trước', data.page - 1, 'page:prev'),
        h('span', { class: 'dim' }, `Trang ${data.page} / ${data.totalPages}`),
        step('Sau ›', data.page + 1, 'page:next'),
      ),
    );
  } catch (err) {
    if (!hooks.stale()) fill(box, errorState(err, hooks.retry));
  }
}

export function historyChips(pick: (keyword: string) => void, clear: () => void): Node[] {
  const words = getSearchHistory();
  if (!words.length) return [];
  const chips = words.map((w) => button(w, `recent:${w}`, () => pick(w), 'chip'));
  const wipe = button('Xóa lịch sử', 'recent:clear', () => {
    clearSearchHistory();
    clear();
  }, 'chip');
  return [h('h2', {}, 'Vừa tìm'), h('div', { class: 'chips' }, ...chips, wipe)];
}

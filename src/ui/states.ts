import { button, h, link } from './dom';

export const skeletonCards = (count: number): HTMLElement[] =>
  Array.from({ length: count }, () =>
    h('div', { class: 'card skeleton', 'aria-hidden': 'true' }, h('div', { class: 'card-poster' })),
  );

export const grid = (cards: Node[]) => h('div', { class: 'grid' }, ...cards);

export function emptyState(message: string, ...actions: Node[]): HTMLElement {
  return h('div', { class: 'state' }, h('p', {}, message), ...actions);
}

export function errorState(err: unknown, retry: () => void, key = 'retry'): HTMLElement {
  const message = err instanceof Error ? err.message : 'Đã có lỗi xảy ra.';
  const el = emptyState(message, button('Thử lại', key, retry));
  el.setAttribute('role', 'alert');
  return el;
}

/** Phân trang Trước/Sau; đầu hoặc cuối danh sách thì nút không nhận focus. */
export function pager(page: number, total: number, toPage: (p: number) => string): HTMLElement {
  const step = (label: string, target: number, key: string) =>
    target >= 1 && target <= total
      ? link(toPage(target), key, 'btn', label)
      : h('span', { class: 'btn btn-off' }, label);
  return h(
    'div',
    { class: 'pager' },
    step('‹ Trước', page - 1, 'page:prev'),
    h('span', { class: 'dim' }, `Trang ${page} / ${total}`),
    step('Sau ›', page + 1, 'page:next'),
  );
}

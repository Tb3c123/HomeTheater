import { searchFilms } from '../api/nguonc-client';
import { href } from '../core/router';
import * as store from '../core/storage';
import { button, fill, focusAttrs, h } from '../ui/dom';
import { createVirtualKbd } from '../ui/virtual-kbd';
import type { PageContext } from './context';
import { historyChips, renderResults } from './search-results';

const DEBOUNCE_MS = 450;
const MIN_CHARS = 2;

export async function searchPage({ view, route, nav, ready }: PageContext): Promise<void> {
  const input = h('input', {
    type: 'text',
    class: 'search-input',
    placeholder: 'Nhập tên phim…',
    'aria-label': 'Từ khóa tìm kiếm',
    autocomplete: 'off',
    ...focusAttrs('search:input'),
  });
  input.value = route.query.get('q') ?? '';
  const results = h('div', { class: 'results' });
  const recent = h('div', {});
  const slot = h('div', {});
  let timer = 0;
  let turn = 0;

  async function run(page = 1, commit = false): Promise<void> {
    window.clearTimeout(timer);
    const q = input.value.trim();
    const current = ++turn;
    // Lưu từ khóa vào URL (không tạo mục lịch sử) để Back từ phim còn nguyên kết quả.
    const query = q ? { q, ...(page > 1 ? { page: String(page) } : {}) } : undefined;
    history.replaceState(history.state, '', href('search', [], query));
    if (commit) store.addSearchHistory(q);
    showRecent();
    if (q.length < MIN_CHARS) return fill(results, `Nhập ít nhất ${MIN_CHARS} ký tự.`);
    await renderResults(results, () => searchFilms(q, page), {
      stale: () => current !== turn,
      onPage: (p) => void run(p).then(() => nav.restore(true)),
      onOpen: () => store.addSearchHistory(q),
      retry: () => void run(page),
    });
  }

  function showRecent(): void {
    fill(recent, ...historyChips((keyword) => {
      input.value = keyword;
      void run(1, true);
      nav.focus(input);
    }, () => {
      showRecent();
      nav.focus(input);
    }));
  }

  input.addEventListener('input', () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (input.isConnected) void run();
    }, DEBOUNCE_MS);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') void run(1, true);
  });

  let release: (() => void) | undefined;
  const toggle = button('', 'search:toggle', () => setKbd(!slot.firstChild, true));

  function setKbd(open: boolean, byUser: boolean): void {
    release?.();
    release = undefined;
    fill(slot);
    // Đang dùng bàn phím ảo thì chặn bàn phím hệ thống của TV.
    input.setAttribute('inputmode', open ? 'none' : 'search');
    toggle.textContent = open ? 'Ẩn bàn phím' : 'Bàn phím ảo';
    if (open) {
      slot.append(createVirtualKbd({ input, onDone: () => {
        void run(1, true);
        setKbd(false, false);
        nav.focus(toggle);
      } }));
      release = nav.pushBack(() => {
        setKbd(false, true);
        nav.focus(toggle);
      });
    }
    if (byUser) store.saveSettings({ virtualKeyboard: open });
  }

  toggle.setAttribute('data-autofocus', '');
  view.append(h('h1', {}, 'Tìm kiếm'), h('div', { class: 'search-bar' }, input, toggle));
  view.append(slot, recent, results);
  const restored = !!input.value;
  setKbd(!restored && store.getSettings().virtualKeyboard, false);
  if (restored) await run(Math.max(1, Number(route.query.get('page')) || 1));
  else showRecent();
  ready();
}

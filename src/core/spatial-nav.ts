import { pickNearest, type Direction } from './spatial-geometry';

const ARROWS: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};
// 461 = Back của webOS, 10009 = Back của Tizen.
const BACK_KEYS = ['Escape', 'Backspace', 'GoBack', 'BrowserBack'];
const BACK_CODES = [461, 10009];

const routeKey = () => location.hash || '#/home';
const inMain = (el: Element) => !!el.closest('[data-zone="main"]');

function focusables(): HTMLElement[] {
  const scope = document.querySelector('[data-modal]') ?? document;
  return Array.from(scope.querySelectorAll<HTMLElement>('[data-focusable="true"]')).filter(
    (el) => el.getClientRects().length > 0 && !el.hasAttribute('disabled'),
  );
}

function focusEl(el: HTMLElement | null | undefined): void {
  if (!el) return;
  el.focus({ preventScroll: true });
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: calm ? 'auto' : 'smooth' });
}

export function createSpatialNav(onBack: () => void) {
  const memory = new Map<string, string>();
  let backStack: (() => void)[] = [];

  const remembered = (all: HTMLElement[]) => {
    const key = memory.get(routeKey());
    return key ? all.find((el) => el.dataset.key === key) : undefined;
  };
  const fallback = (all: HTMLElement[]) =>
    all.find((el) => el.hasAttribute('data-autofocus')) ?? all.find(inMain) ?? all[0];

  function move(dir: Direction): void {
    const all = focusables();
    const current = document.activeElement as HTMLElement | null;
    if (!current || !all.includes(current)) return focusEl(remembered(all) ?? fallback(all));
    const from = current.getBoundingClientRect();
    const main = inMain(current);
    const same = all.filter((el) => el !== current && inMain(el) === main);
    const other = all.filter((el) => inMain(el) !== main);
    let next = pickNearest(from, same, dir);
    if (!next && dir === 'left' && main) {
      next = other.find((el) => el.hasAttribute('aria-current')) ?? other[0];
    } else if (!next && dir === 'right' && !main) {
      next = remembered(other) ?? pickNearest(from, other, dir) ?? fallback(other);
    } else if (!next && window.matchMedia('(max-width: 767px)').matches) {
      next = pickNearest(from, other, dir); // Mobile: thanh điều hướng nằm dưới đáy.
    }
    focusEl(next);
  }

  function goBack(): void {
    const handler = backStack.pop();
    if (handler) handler();
    else onBack();
  }

  function onKey(e: KeyboardEvent): void {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const target = e.target as HTMLElement;
    const input = target instanceof HTMLInputElement ? target : null;
    const dir = ARROWS[e.key];
    if (dir) {
      // Trong ô nhập, mũi tên ngang di chuyển con trỏ cho tới khi chạm mép.
      if (input && dir === 'left' && (input.selectionStart ?? 0) > 0) return;
      if (input && dir === 'right' && (input.selectionEnd ?? 0) < input.value.length) return;
      e.preventDefault();
      move(dir);
    } else if (BACK_KEYS.includes(e.key) || BACK_CODES.includes(e.keyCode)) {
      if (input && e.key === 'Backspace') return;
      e.preventDefault();
      if (!e.repeat) goBack();
    } else if (e.key === 'Enter' && !input && target.dataset.focusable === 'true') {
      e.preventDefault();
      if (!e.repeat) target.click();
    }
  }

  return {
    start(): void {
      document.addEventListener('keydown', onKey);
      document.addEventListener('focusin', (e) => {
        const el = e.target as HTMLElement;
        if (el.dataset.key && inMain(el)) memory.set(routeKey(), el.dataset.key);
      });
    },
    /** Đặt focus cho trang vừa dựng; không giành lại nếu người dùng đã tự di chuyển. */
    restore(final: boolean): void {
      const active = document.activeElement;
      if (active && active !== document.body) return;
      const all = focusables();
      const saved = remembered(all);
      if (saved) focusEl(saved);
      else if (final || !memory.has(routeKey())) focusEl(all.filter(inMain).length ? fallback(all) : null);
    },
    /** Đăng ký đóng overlay bằng Back; trả về hàm hủy đăng ký. */
    pushBack(handler: () => void): () => void {
      backStack.push(handler);
      return () => {
        backStack = backStack.filter((x) => x !== handler);
      };
    },
    reset(): void {
      backStack = [];
    },
    focus: focusEl,
  };
}

export type SpatialNav = ReturnType<typeof createSpatialNav>;

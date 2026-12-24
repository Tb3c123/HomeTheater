import type { SpatialNav } from '../../core/spatial-nav';
import { button, h } from '../../ui/dom';

const WAIT_SEC = 5;

interface Options {
  root: HTMLElement;
  nav: SpatialNav;
  go: () => void;
  onCancel: () => void;
}

/** Hộp đếm ngược chuyển tập. Khi mở, D-pad chỉ đi giữa hai nút trong hộp. */
export function createAutoNext({ root, nav, go, onCancel }: Options) {
  let timer = 0;
  let box: HTMLElement | null = null;
  let unback = () => {};

  function close(): void {
    window.clearInterval(timer);
    unback();
    if (!box) return;
    box.remove();
    box = null;
    root.setAttribute('data-modal', '');
  }

  function cancel(): void {
    close();
    onCancel();
  }

  function next(): void {
    close();
    go();
  }

  function show(): void {
    close();
    let left = WAIT_SEC;
    const text = () => `Chuyển tập tiếp theo sau ${left}s...`;
    const message = h('p', { class: 'autonext-text', role: 'status' }, text());
    const now = button('Chuyển ngay', 'w:autonext', next);
    const stop = button('Hủy', 'w:autocancel', cancel);
    box = h('div', { class: 'autonext' }, message, now, stop);
    // Chuyển `data-modal` sang hộp để focus không lọt xuống thanh điều khiển.
    root.removeAttribute('data-modal');
    box.setAttribute('data-modal', '');
    root.append(box);
    unback = nav.pushBack(cancel);
    nav.focus(now);
    timer = window.setInterval(() => {
      left -= 1;
      if (left <= 0) return next();
      message.textContent = text();
    }, 1000);
  }

  return { show, close, isOpen: () => !!box };
}

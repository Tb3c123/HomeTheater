import type { DirectHlsAdapter } from '../../player/hls-adapter';
import { button } from '../../ui/dom';
import type { WatchSource } from './source';

/** Nút vừa dùng được focus lại sau khi chuyển tập/server. */
let lastKey = '';

interface Actions {
  go: (to: string) => void;
  seek: (sec: number) => void;
}

const REPEAT_MS = 250;

/** Nút tua: chạy ngay khi nhấn, lặp đều tới khi thả phím/con trỏ hoặc mất focus. */
function holdButton(label: string, key: string, act: () => void): HTMLButtonElement {
  let timer = 0;
  const stop = () => {
    window.clearInterval(timer);
    timer = 0;
  };
  const start = () => {
    stop();
    act();
    timer = window.setInterval(() => (el.isConnected ? act() : stop()), REPEAT_MS);
  };
  // `detail` = 0 là click không kèm con trỏ; nhấn chuột/chạm đã tua ở `pointerdown`.
  const el = button(label, key, () => {});
  el.addEventListener('click', (e) => {
    if (!e.detail) act();
  });
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    // Chặn SpatialNav biến Enter thành click (tránh tua hai lần).
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) start();
  });
  el.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') stop();
  });
  el.addEventListener('pointerdown', (e) => {
    if (e.button === 0) start();
  });
  for (const type of ['blur', 'pointerup', 'pointercancel', 'pointerleave']) {
    el.addEventListener(type, stop);
  }
  return el;
}

export function controls(src: WatchSource, hls: DirectHlsAdapter | undefined, actions: Actions) {
  const step = (label: string, key: string, to: string | undefined) => {
    if (!to) return undefined;
    return button(label, key, () => {
      lastKey = key;
      actions.go(to);
    });
  };
  const play = hls ? button('▶ Phát', 'w:play', () => hls.toggle()) : undefined;
  const seek = (label: string, sec: number) =>
    hls ? holdButton(label, `w:seek${sec}`, () => actions.seek(sec)) : undefined;
  const server = src.otherServer;

  const all = [
    step('⏮ Tập trước', 'w:prev', src.prev),
    seek('‹ 10s', -10),
    play,
    seek('10s ›', 10),
    step('Tập tiếp theo ⏭', 'w:next', src.next),
    server && step(`Đổi server: ${server.label}`, 'w:server', server.to),
  ].filter((el): el is HTMLButtonElement => !!el);

  const first = all.find((el) => el.dataset.key === lastKey) ?? play ?? all[0];
  first?.setAttribute('data-autofocus', '');
  return { all, play };
}

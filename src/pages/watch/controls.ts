import type { DirectHlsAdapter } from '../../player/hls-adapter';
import { button } from '../../ui/dom';
import type { WatchSource } from './source';

/** Nút vừa dùng được focus lại sau khi chuyển tập/server. */
let lastKey = '';

interface Actions {
  go: (to: string) => void;
  seek: (sec: number) => void;
  onLock?: () => void;
  onRate?: () => void;
  onFit?: () => void;
  onDrawer?: () => void;
  onFullscreen?: () => void;
  rateLabel?: string;
  fitLabel?: string;
}

const REPEAT_MS = 250;

/** Nút tua: chạy ngay khi nhấn, lặp đều tới khi thả phím/con trỏ hoặc mất focus. */
function holdButton(label: string, key: string, act: (el: HTMLButtonElement) => void, cls = 'btn'): HTMLButtonElement {
  let timer = 0;
  let pulseTimer = 0;
  const pulse = (el: HTMLButtonElement) => {
    el.classList.add('is-pulse');
    window.clearTimeout(pulseTimer);
    pulseTimer = window.setTimeout(() => el.classList.remove('is-pulse'), 260);
  };
  const stop = () => {
    window.clearInterval(timer);
    timer = 0;
  };
  const start = () => {
    stop();
    act(el);
    pulse(el);
    timer = window.setInterval(() => (el.isConnected ? act(el) : stop()), REPEAT_MS);
  };
  const el = button(label, key, () => {}, cls);
  el.addEventListener('click', (e) => {
    if (!e.detail) { act(el); pulse(el); }
  });
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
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
    }, 'hud-chip');
  };

  const play = hls ? button('▶', 'w:play', () => hls.toggle(), 'hud-round hud-play') : undefined;
  play?.setAttribute('aria-label', 'Phát hoặc dừng');
  const center = hls
    ? [
        holdButton('↺10', 'w:seek-10', () => actions.seek(-10), 'hud-round'),
        play!,
        holdButton('10↻', 'w:seek10', () => actions.seek(10), 'hud-round'),
      ]
    : [];

  const lock = actions.onLock ? button('🔒 Khóa', 'w:lock', actions.onLock, 'hud-chip touch-only') : undefined;
  const rate = hls && actions.onRate ? button(actions.rateLabel ?? '1x', 'w:rate', actions.onRate, 'hud-chip') : undefined;
  const fit = hls && actions.onFit ? button(actions.fitLabel ?? 'Vừa khung', 'w:fit', actions.onFit, 'hud-chip') : undefined;
  const topRight = [lock, rate, fit].filter((el): el is HTMLButtonElement => !!el);

  const hasDrawer = !!actions.onDrawer && (src.servers?.length ?? 0) > 0;
  const drawerBtn = hasDrawer ? button('☰ Tập & Server', 'w:drawer', actions.onDrawer!, 'hud-chip') : undefined;
  const server = !hasDrawer && src.otherServer ? step(`Đổi server: ${src.otherServer.label}`, 'w:server', src.otherServer.to) : undefined;
  const fsBtn = actions.onFullscreen ? button('⛶ Toàn MH', 'w:fs', actions.onFullscreen, 'hud-chip touch-only') : undefined;

  const bottomLeft = [step('⏮ Trước', 'w:prev', src.prev), step('Tiếp ⏭', 'w:next', src.next)].filter(
    (el): el is HTMLButtonElement => !!el,
  );
  const bottomRight = [drawerBtn, server, fsBtn].filter((el): el is HTMLButtonElement => !!el);

  const all = [...center, ...bottomLeft, ...bottomRight, ...topRight];
  const first = all.find((el) => el.dataset.key === lastKey) ?? play ?? all[0];
  first?.setAttribute('data-autofocus', '');
  return { center, topRight, bottomLeft, bottomRight, all, play, rate, fit, fsBtn };
}

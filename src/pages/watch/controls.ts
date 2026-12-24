import type { DirectHlsAdapter } from '../../player/hls-adapter';
import { button, h } from '../../ui/dom';
import type { WatchSource } from './source';

/** Nút vừa dùng được focus lại sau khi chuyển tập/server. */
let lastKey = '';

interface Actions {
  back: HTMLButtonElement;
  go: (to: string) => void;
}

function toggleFullscreen(): void {
  // Toàn màn hình cả trang (không chỉ khung phát) để còn nguyên khi chuyển tập.
  if (document.fullscreenElement) void document.exitFullscreen();
  else void document.documentElement.requestFullscreen?.();
}

export function controls(src: WatchSource, hls: DirectHlsAdapter | undefined, actions: Actions) {
  const step = (label: string, key: string, to: string | undefined) => {
    if (!to) return undefined;
    return button(label, key, () => {
      lastKey = key;
      actions.go(to);
    });
  };
  const play = hls
    ? button('▶ Phát', 'w:play', () => (hls.paused ? hls.play() : hls.pause()))
    : undefined;
  const seek = (label: string, sec: number) =>
    hls ? button(label, `w:seek${sec}`, () => hls.seekBy(sec)) : undefined;
  const external =
    !hls && src.embed
      ? h(
          'a',
          {
            class: 'btn',
            href: src.embed,
            target: '_blank',
            rel: 'noopener noreferrer',
            'data-focusable': 'true',
            'data-key': 'w:external',
          },
          'Mở player ngoài ↗',
        )
      : undefined;
  const server = src.otherServer;

  const all = [
    actions.back,
    step('⏮ Tập trước', 'w:prev', src.prev),
    seek('« 30s', -30),
    seek('‹ 10s', -10),
    play,
    seek('10s ›', 10),
    seek('30s »', 30),
    step('Tập tiếp theo ⏭', 'w:next', src.next),
    server && step(`Đổi server: ${server.label}`, 'w:server', server.to),
    external,
    button('⛶ Toàn màn hình', 'w:full', toggleFullscreen),
  ].filter((el): el is HTMLButtonElement | HTMLAnchorElement => !!el);

  const first =
    all.find((el) => el.dataset.key === lastKey) ?? play ?? external ?? actions.back;
  actions.back.removeAttribute('data-autofocus');
  first.setAttribute('data-autofocus', '');
  return { all, play };
}

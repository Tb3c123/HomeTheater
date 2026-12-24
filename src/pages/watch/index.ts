import { addHistory, getProgress, saveProgress } from '../../core/storage';
import type { PlayerAdapter } from '../../player/adapter';
import { EmbedFrameAdapter } from '../../player/embed-adapter';
import { DirectHlsAdapter } from '../../player/hls-adapter';
import { button, fill, h } from '../../ui/dom';
import { errorState } from '../../ui/states';
import type { PageContext } from '../context';
import { createAutoNext } from './autonext';
import { controls } from './controls';
import { createOverlay } from './overlay';
import { createSeekbar } from './seekbar';
import { loadSource, type WatchSource } from './source';

export async function watchPage(ctx: PageContext): Promise<void> {
  const { view, route, nav, ready, reload, replace, back, onLeave } = ctx;
  const stage = h('div', { class: 'watch-stage' }, h('p', { class: 'dim' }, 'Đang tải…'));
  const title = h('p', { class: 'watch-title' });
  const buttons = h('div', { class: 'watch-buttons' });
  const bar = h('div', { class: 'watch-bar' }, title, buttons);
  const top = h('div', { class: 'watch-top' });
  // `data-modal` khiến D-pad chỉ đi trong trang xem, không lọt ra menu phía sau.
  const root = h('div', { class: 'watch', 'data-modal': '' }, stage, top, bar);
  view.append(root);

  let source: WatchSource | undefined;
  let switching = 0;
  const leave = () => {
    window.clearTimeout(switching);
    if (document.fullscreenElement) void document.exitFullscreen();
    const to = source?.detail ?? '';
    const from: unknown = history.state?.from;
    // Đến từ chính trang chi tiết thì lùi lịch sử, tránh Back bị lặp hai lần.
    if (!to || (typeof from === 'string' && from.split('?')[0] === to.split('?')[0])) back();
    else replace(to);
  };
  const backBtn = button('← Quay lại', 'w:back', leave);
  backBtn.setAttribute('data-autofocus', '');
  top.append(backBtn);
  ready();

  try {
    source = await loadSource(route);
  } catch (err) {
    if (view.isConnected) fill(stage, errorState(err, reload, 'w:retry'));
    return;
  }
  if (!view.isConnected) return;
  const src = source;
  title.textContent = src.title;

  let player: PlayerAdapter | undefined;
  let hls: DirectHlsAdapter | undefined;
  let playBtn: HTMLButtonElement | undefined;
  let seekbar: ReturnType<typeof createSeekbar> | undefined;
  const autoNext = createAutoNext({
    root,
    nav,
    go: () => replace(src.next!),
    onCancel: () => overlay.show(true),
  });
  const fail = (message: string) => {
    autoNext.close();
    player?.destroy();
    player = undefined;
    const to = src.fallback;
    if (to) {
      fill(stage, h('p', { class: 'watch-notice', role: 'status' }, 'Đang thử server dự phòng...'));
      switching = window.setTimeout(() => replace(to), 1200);
      return;
    }
    const retry = src.retry;
    fill(stage, errorState(new Error(message), retry ? () => replace(retry) : reload, 'w:retry'));
    seekbar?.el.remove();
    overlay.show();
    nav.focus(stage.querySelector<HTMLElement>('[data-key="w:retry"]'));
  };
  if (src.direct) {
    const video = (player = hls = new DirectHlsAdapter({
      url: src.direct,
      slug: src.slug,
      episodeSlug: src.episodeSlug,
      onState: (playing) => {
        if (playing) autoNext.close();
        if (playBtn) playBtn.textContent = playing ? '❚❚ Dừng' : '▶ Phát';
      },
      onTime: (time, duration) => seekbar?.update(time, duration),
      onEnded: () => (src.next ? autoNext.show() : overlay.show(true)),
      onError: fail,
    }));
    seekbar = createSeekbar(video);
    bar.insertBefore(seekbar.el, buttons);
    root.append(seekbar.toast);
  } else if (src.embed) player = new EmbedFrameAdapter(src.embed);

  const seek = (sec: number) => {
    seekbar?.seek(sec);
    overlay.show(); // Giữ nút tua bằng chuột/chạm cũng không để HUD tự ẩn.
  };
  const made = controls(src, hls, { go: replace, seek });
  playBtn = made.play;
  buttons.append(...made.all);
  // Chỉ giữ focus mặc định ở nút Quay lại khi hàng nút đáy trống.
  if (made.all.length) backBtn.removeAttribute('data-autofocus');

  const overlay = createOverlay(root, [top, bar], nav, {
    // Hết player (đang đổi server/màn hình lỗi) thì phím đi thẳng tới nút đang focus.
    modal: () => autoNext.isOpen() || !player,
    onOk: () => hls?.toggle(),
  });
  // Back: đóng thanh điều khiển trước, nhấn tiếp mới rời trang.
  const onBack = () => {
    if (overlay.hidden() || !player) return leave();
    overlay.hide();
    nav.pushBack(onBack);
  };
  nav.pushBack(onBack);
  onLeave(() => {
    window.clearTimeout(switching);
    autoNext.close();
    seekbar?.destroy();
    overlay.destroy();
    player?.destroy();
  });

  if (src.film) addHistory(src.film);
  // Đánh dấu tập mở gần nhất (kể cả nguồn nhúng), giữ nguyên vị trí đã xem.
  const seen = getProgress(src.slug, src.episodeSlug);
  saveProgress({
    slug: src.slug,
    episodeSlug: src.episodeSlug,
    time: seen?.time ?? 0,
    duration: seen?.duration ?? 0,
  });

  fill(stage);
  if (player) player.mount(stage);
  else fail('Tập này chưa có nguồn phát.');
  const active = document.activeElement;
  if (!active || active === document.body || active === backBtn) overlay.show(true);
}

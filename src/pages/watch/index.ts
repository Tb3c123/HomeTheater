import { addHistory, getProgress, saveProgress } from '../../core/storage';
import type { PlayerAdapter } from '../../player/adapter';
import { EmbedFrameAdapter } from '../../player/embed-adapter';
import { DirectHlsAdapter } from '../../player/hls-adapter';
import { button, fill, h } from '../../ui/dom';
import { errorState } from '../../ui/states';
import type { PageContext } from '../context';
import { controls } from './controls';
import { createOverlay } from './overlay';
import { loadSource, type WatchSource } from './source';

export async function watchPage(ctx: PageContext): Promise<void> {
  const { view, route, nav, ready, reload, replace, back, onLeave } = ctx;
  const stage = h('div', { class: 'watch-stage' }, h('p', { class: 'dim' }, 'Đang tải…'));
  const title = h('p', { class: 'watch-title' });
  const buttons = h('div', { class: 'watch-buttons' });
  const bar = h('div', { class: 'watch-bar' }, title, buttons);
  const hint = h('div', { class: 'watch-hint' }, 'Nhấn phím bất kỳ để hiện điều khiển');
  // `data-modal` khiến D-pad chỉ đi trong trang xem, không lọt ra menu phía sau.
  const root = h('div', { class: 'watch', 'data-modal': '' }, stage, bar, hint);
  view.append(root);

  let source: WatchSource | undefined;
  const leave = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    const to = source?.detail ?? '';
    const from: unknown = history.state?.from;
    // Đến từ chính trang chi tiết thì lùi lịch sử, tránh Back bị lặp hai lần.
    if (!to || (typeof from === 'string' && from.split('?')[0] === to.split('?')[0])) back();
    else replace(to);
  };
  const backBtn = button('← Quay lại', 'w:back', leave);
  backBtn.setAttribute('data-autofocus', '');
  buttons.append(backBtn);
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
  const fail = (message: string) => {
    player?.destroy();
    player = undefined;
    fill(stage, errorState(new Error(message), reload, 'w:retry'));
    overlay.show(true);
  };
  if (src.direct) {
    player = hls = new DirectHlsAdapter({
      url: src.direct,
      slug: src.slug,
      episodeSlug: src.episodeSlug,
      onState: (playing) => {
        if (playBtn) playBtn.textContent = playing ? '❚❚ Dừng' : '▶ Phát';
      },
      onEnded: () => (src.next ? replace(src.next) : overlay.show(true)),
      onError: fail,
    });
  } else if (src.embed) player = new EmbedFrameAdapter(src.embed);

  const made = controls(src, hls, { back: backBtn, go: replace });
  playBtn = made.play;
  buttons.textContent = '';
  buttons.append(...made.all);

  const overlay = createOverlay(root, bar, nav);
  // Back: đóng thanh điều khiển trước, nhấn tiếp mới rời trang.
  const onBack = () => {
    if (overlay.hidden() || !player) return leave();
    overlay.hide();
    nav.pushBack(onBack);
  };
  nav.pushBack(onBack);
  onLeave(() => {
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
  if (!active || active === document.body) overlay.show(true);
}

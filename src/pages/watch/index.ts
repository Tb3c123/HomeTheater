import { addHistory, getProgress, saveProgress } from '../../core/storage';
import type { PlayerAdapter } from '../../player/adapter';
import { EmbedFrameAdapter } from '../../player/embed-adapter';
import { DirectHlsAdapter } from '../../player/hls-adapter';
import { fill, h } from '../../ui/dom';
import { errorState } from '../../ui/states';
import type { PageContext } from '../context';
import { createAutoNext } from './autonext';
import { controls } from './controls';
import { createEpisodeDrawer } from './drawer';
import { createTouchGestures } from './gestures';
import { buildWatchShell, createFullscreenController, createLockController, createMediaPrefs } from './hud';
import { createOverlay } from './overlay';
import { createSeekbar } from './seekbar';
import { loadSource, type WatchSource } from './source';
export async function watchPage(ctx: PageContext): Promise<void> {
  const { view, route, nav, ready, reload, replace, back, onLeave } = ctx;
  let source: WatchSource | undefined;
  let switching = 0;
  let fs: ReturnType<typeof createFullscreenController> | undefined;
  let fsBtn: HTMLButtonElement | undefined;
  const leave = () => {
    window.clearTimeout(switching);
    if (fs) void fs.exit();
    const to = source?.detail ?? '';
    const from: unknown = history.state?.from;
    if (!to || (typeof from === 'string' && from.split('?')[0] === to.split('?')[0])) back();
    else replace(to);
  };
  const ui = buildWatchShell(leave);
  const { root, stage, title, top, topRight, center, bar, actions, bottomLeft, bottomRight, backBtn } = ui;
  fs = createFullscreenController(root, (label) => { if (fsBtn) fsBtn.textContent = label; });
  view.append(root);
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
  const autoNext = createAutoNext({ root, nav, go: () => replace(src.next!), onCancel: () => overlay.show(true) });
  const drawer = src.servers?.length
    ? createEpisodeDrawer({
        root, nav, slug: src.slug, currentEpisodeSlug: src.episodeSlug,
        servers: src.servers, initialServer: src.serverIndex ?? 0,
        onSelect: replace, onClose: () => overlay.show(true),
      })
    : undefined;
  const fail = (message: string) => {
    autoNext.close();
    player?.destroy();
    player = undefined;
    if (src.fallback) {
      fill(stage, h('p', { class: 'watch-notice', role: 'status' }, 'Đang thử server dự phòng...'));
      switching = window.setTimeout(() => replace(src.fallback!), 1200);
      return;
    }
    fill(stage, errorState(new Error(message), src.retry ? () => replace(src.retry!) : reload, 'w:retry'));
    seekbar?.el.remove();
    overlay.show();
    nav.focus(stage.querySelector<HTMLElement>('[data-key="w:retry"]'));
  };
  if (src.direct) {
    const video = (player = hls = new DirectHlsAdapter({
      url: src.direct, slug: src.slug, episodeSlug: src.episodeSlug,
      onState: (playing) => {
        if (playing) autoNext.close();
        if (playBtn) playBtn.textContent = playing ? '❚❚' : '▶';
      },
      onTime: (time, duration) => seekbar?.update(time, duration),
      onEnded: () => (src.next ? autoNext.show() : overlay.show(true)),
      onError: fail,
    }));
    seekbar = createSeekbar(video, (active) => overlay.hold(active));
    bar.insertBefore(seekbar.el, actions);
    root.append(seekbar.toast);
  } else if (src.embed) player = new EmbedFrameAdapter(src.embed);
  const prefs = createMediaPrefs(src.slug, hls);
  root.append(prefs.boostBadge);
  const lock = createLockController(root, () => overlay.show(false), () => overlay.hide());
  const made = controls(src, hls, {
    go: replace,
    seek: (sec) => {
      seekbar?.seek(sec, undefined, Math.abs(sec), true);
      overlay.show();
    },
    onLock: lock.lock,
    onRate: () => { if (made.rate) made.rate.textContent = prefs.cycleRate(); overlay.show(); },
    onFit: () => { if (made.fit) made.fit.textContent = prefs.toggleFit(); overlay.show(); },
    onDrawer: drawer ? () => { overlay.hide(); drawer.open(); } : undefined,
    onFullscreen: () => { void fs?.toggle(); },
    rateLabel: prefs.rateLabel(),
    fitLabel: prefs.fitLabel(),
  });
  fsBtn = made.fsBtn;
  playBtn = made.play;
  topRight.append(...made.topRight);
  center.append(...made.center);
  bottomLeft.append(...made.bottomLeft);
  bottomRight.append(...made.bottomRight);
  if (made.all.length) backBtn.removeAttribute('data-autofocus');
  const overlay = createOverlay(root, [top, center, bar], nav, {
    modal: () => autoNext.isOpen() || !!drawer?.isOpen() || lock.isLocked() || !player,
    onOk: () => hls?.toggle(),
    onSeek: (sec) => seekbar?.seek(sec),
  });
  const gestures = createTouchGestures({
    stage,
    root,
    onToggleHud: () => overlay.toggle(),
    onSeek: (sec, side, total) => seekbar?.seek(sec, side, total),
    onBoost: (active) => prefs.setBoost(active),
    isLocked: lock.isLocked,
    onLockedTap: lock.flash,
  });
  const onBack = () => {
    if (lock.isLocked()) { lock.unlock(); nav.pushBack(onBack); return; }
    if (overlay.hidden() || !player) return leave();
    overlay.hide();
    nav.pushBack(onBack);
  };
  nav.pushBack(onBack);
  onLeave(() => {
    window.clearTimeout(switching);
    fs?.destroy();
    lock.destroy();
    autoNext.close();
    drawer?.destroy();
    gestures.destroy();
    seekbar?.destroy();
    overlay.destroy();
    player?.destroy();
  });
  if (src.film) addHistory(src.film);
  const seen = getProgress(src.slug, src.episodeSlug);
  saveProgress({ slug: src.slug, episodeSlug: src.episodeSlug, time: seen?.time ?? 0, duration: seen?.duration ?? 0 });
  fill(stage);
  if (player) player.mount(stage);
  else fail('Tập này chưa có nguồn phát.');
  const active = document.activeElement;
  if (!active || active === document.body || active === backBtn) overlay.show(true);
}

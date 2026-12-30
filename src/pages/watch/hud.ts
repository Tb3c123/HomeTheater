import type { DirectHlsAdapter } from '../../player/hls-adapter';
import { button, h } from '../../ui/dom';
import { getFilmRate, getSavedFit, nextRate, saveFilmRate, saveFit, type VideoFit } from './prefs';

export function buildWatchShell(onLeave: () => void) {
  const stage = h('div', { class: 'watch-stage' }, h('p', { class: 'dim' }, 'Đang tải…'));
  const title = h('p', { class: 'watch-title' });
  const topLeft = h('div', { class: 'watch-top-left' });
  const topRight = h('div', { class: 'watch-top-right' });
  const top = h('div', { class: 'watch-top' }, topLeft, topRight);
  const center = h('div', { class: 'watch-center' });
  const bottomLeft = h('div', { class: 'watch-group' });
  const bottomRight = h('div', { class: 'watch-group' });
  const actions = h('div', { class: 'watch-actions' }, bottomLeft, bottomRight);
  const bar = h('div', { class: 'watch-bar' }, actions);
  const root = h('div', { class: 'watch', 'data-modal': '' }, stage, top, center, bar);
  const backBtn = button('←', 'w:back', onLeave, 'hud-chip');
  backBtn.setAttribute('aria-label', 'Quay lại');
  backBtn.setAttribute('data-autofocus', '');
  topLeft.append(backBtn, title);
  return { root, stage, title, top, topRight, center, bar, actions, bottomLeft, bottomRight, backBtn };
}

type NativeFullscreen = { isFullscreen(): boolean; enterFullscreen(): void; exitFullscreen(): void };
type FullscreenRoot = HTMLElement & { webkitRequestFullscreen?: () => void };

export function isFullscreenActive(): boolean {
  const native = (window as Window & { HomeTheaterNative?: NativeFullscreen }).HomeTheaterNative;
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return !!native?.isFullscreen() || !!document.fullscreenElement || !!doc.webkitFullscreenElement;
}

export function createFullscreenController(root: HTMLElement, onLabel: (label: string) => void) {
  const native = (window as Window & { HomeTheaterNative?: NativeFullscreen }).HomeTheaterNative;
  const sync = () => {
    const active = isFullscreenActive();
    root.classList.toggle('is-fs', active);
    onLabel(active ? '✕ Thu nhỏ' : '⛶ Toàn MH');
  };
  const change = () => sync();
  document.addEventListener('fullscreenchange', change);
  document.addEventListener('webkitfullscreenchange', change);
  sync();

  async function enter(): Promise<boolean> {
    if (native) native.enterFullscreen();
    else {
      const docEl = document.documentElement as FullscreenRoot;
      const target = root as FullscreenRoot;
      try {
        if (docEl.requestFullscreen) await docEl.requestFullscreen({ navigationUI: 'hide' });
        else if (target.requestFullscreen) await target.requestFullscreen();
        else if (docEl.webkitRequestFullscreen) docEl.webkitRequestFullscreen();
        else if ((root.querySelector('video') as HTMLVideoElement & { webkitEnterFullscreen?: () => void } | null)?.webkitEnterFullscreen) {
          (root.querySelector('video') as HTMLVideoElement & { webkitEnterFullscreen: () => void }).webkitEnterFullscreen();
        } else return false;
        await screen.orientation?.lock?.('landscape').catch(() => {});
      } catch { return false; }
    }
    sync();
    return isFullscreenActive();
  }

  async function exit(): Promise<boolean> {
    if (!isFullscreenActive()) return true;
    if (native) native.exitFullscreen();
    else {
      screen.orientation?.unlock?.();
      try { await document.exitFullscreen?.(); } catch { return false; }
    }
    sync();
    return !isFullscreenActive();
  }

  return {
    enter, exit,
    toggle: () => isFullscreenActive() ? exit() : enter(),
    destroy: () => {
      document.removeEventListener('fullscreenchange', change);
      document.removeEventListener('webkitfullscreenchange', change);
    },
  };
}

export function createLockController(root: HTMLElement, onUnlock: () => void, onLock: () => void) {
  let locked = false;
  let timer = 0;
  const pill = button('🔒 Bấm để mở khóa', 'w:unlock', () => set(false), 'lock-pill');
  root.append(pill);

  function flash(): void {
    pill.classList.add('show');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => pill.classList.remove('show'), 3000);
  }

  function set(next: boolean): void {
    locked = next;
    root.classList.toggle('is-locked', next);
    if (next) {
      onLock();
      flash();
    } else {
      window.clearTimeout(timer);
      pill.classList.remove('show');
      onUnlock();
    }
  }

  return {
    isLocked: () => locked,
    lock: () => set(true),
    unlock: () => set(false),
    flash,
    destroy: () => window.clearTimeout(timer),
  };
}

export function createMediaPrefs(slug: string, hls: DirectHlsAdapter | undefined) {
  let rate = getFilmRate(slug);
  let fit: VideoFit = getSavedFit();
  hls?.setRate(rate);
  hls?.setFit(fit);
  const boostBadge = h('div', { class: 'boost-badge', 'aria-live': 'polite' }, '2x ⏩');

  return {
    boostBadge,
    rateLabel: () => `${rate}x`,
    fitLabel: () => (fit === 'cover' ? 'Phóng đầy' : 'Vừa khung'),
    cycleRate(): string {
      rate = nextRate(rate);
      saveFilmRate(slug, rate);
      hls?.setRate(rate);
      return `${rate}x`;
    },
    toggleFit(): string {
      fit = fit === 'contain' ? 'cover' : 'contain';
      saveFit(fit);
      hls?.setFit(fit);
      return fit === 'cover' ? 'Phóng đầy' : 'Vừa khung';
    },
    setBoost(active: boolean): void {
      boostBadge.classList.toggle('show', active);
      hls?.setRate(active ? 2 : rate);
    },
  };
}

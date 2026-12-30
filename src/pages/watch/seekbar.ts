import { focusAttrs, h } from '../../ui/dom';

const STEP_SEC = 10;
const TOAST_MS = 900;

/** `mm:ss`, hoặc `hh:mm:ss` khi phim dài từ 1 giờ. */
export function formatTime(sec: number, withHours = sec >= 3600): string {
  const total = Number.isFinite(sec) && sec > 0 ? Math.floor(sec) : 0;
  const two = (n: number) => String(n).padStart(2, '0');
  const minutes = Math.floor(total / 60);
  const tail = `${two(withHours ? minutes % 60 : minutes)}:${two(total % 60)}`;
  return withHours ? `${two(Math.floor(total / 3600))}:${tail}` : tail;
}

interface SeekTarget {
  seekBy(sec: number): void;
  seekTo(ratio: number): void;
  toggle(): void;
}

export function shouldShowSeekToast(silent: boolean): boolean {
  return !silent;
}

export function createSeekbar(player: SeekTarget, onScrub?: (active: boolean) => void) {
  const thumb = h('span', { class: 'seek-thumb' });
  const fillEl = h('div', { class: 'seek-fill' }, thumb);
  const track = h('div', { class: 'seek-track' }, fillEl);
  const label = h('span', { class: 'seek-time' }, '00:00 / 00:00');
  const el = h(
    'div',
    { class: 'seek', role: 'slider', tabindex: '0', 'aria-label': 'Thanh tiến độ', ...focusAttrs('w:seekbar') },
    track,
    label,
  );
  const toast = h('div', { class: 'seek-toast', 'aria-live': 'polite' });
  let timer = 0;
  let totalDur = 0;
  let dragging = false;

  function ratioOf(clientX: number): number {
    const box = track.getBoundingClientRect();
    return box.width ? Math.min(1, Math.max(0, (clientX - box.left) / box.width)) : 0;
  }

  function paint(time: number, duration: number): void {
    const total = Number.isFinite(duration) && duration > 0 ? duration : 0;
    const hours = total >= 3600;
    fillEl.style.width = `${total ? Math.min(100, (time / total) * 100) : 0}%`;
    const text = `${formatTime(time, hours)} / ${formatTime(total, hours)}`;
    label.textContent = text;
    el.setAttribute('aria-valuetext', text);
  }

  function showToast(text: string, side?: 'left' | 'right'): void {
    toast.textContent = text;
    toast.className = `seek-toast show${side ? ` is-${side}` : ''}`;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => toast.classList.remove('show'), TOAST_MS);
  }

  function seek(sec: number, side?: 'left' | 'right', total = Math.abs(sec), silent = false): void {
    player.seekBy(sec);
    if (!shouldShowSeekToast(silent)) return;
    const prefix = sec > 0 ? '+' : '-';
    const arrow = side === 'left' ? '« ' : side === 'right' ? ' »' : '';
    showToast(side === 'left' ? `${arrow}${prefix}${total}s` : `${prefix}${total}s${arrow}`, side);
  }

  el.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    e.stopPropagation();
    seek(e.key === 'ArrowLeft' ? -STEP_SEC : STEP_SEC);
  });
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = true;
    el.classList.add('is-scrubbing');
    el.setPointerCapture?.(e.pointerId);
    onScrub?.(true);
    const r = ratioOf(e.clientX);
    if (totalDur) paint(r * totalDur, totalDur);
    player.seekTo(r);
  });
  el.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const r = ratioOf(e.clientX);
    if (totalDur) paint(r * totalDur, totalDur);
    player.seekTo(r);
  });
  const endDrag = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    el.classList.remove('is-scrubbing');
    if (el.hasPointerCapture?.(e.pointerId)) el.releasePointerCapture(e.pointerId);
    onScrub?.(false);
  };
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);
  el.addEventListener('click', (e) => {
    if (!e.detail) player.toggle();
  });

  return {
    el,
    toast,
    seek,
    update(time: number, duration: number): void {
      if (Number.isFinite(duration) && duration > 0) totalDur = duration;
      if (!dragging) paint(time, duration);
    },
    destroy(): void {
      window.clearTimeout(timer);
    },
  };
}

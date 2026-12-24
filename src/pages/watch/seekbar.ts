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

export function createSeekbar(player: SeekTarget) {
  const fillEl = h('div', { class: 'seek-fill' });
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

  function seek(sec: number): void {
    player.seekBy(sec);
    toast.textContent = `${sec > 0 ? '+' : '-'}${Math.abs(sec)}s`;
    toast.classList.add('show');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => toast.classList.remove('show'), TOAST_MS);
  }

  el.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    // Trái/Phải trên thanh là tua, không để D-pad chuyển focus.
    e.preventDefault();
    e.stopPropagation();
    seek(e.key === 'ArrowLeft' ? -STEP_SEC : STEP_SEC);
  });
  el.addEventListener('click', (e) => {
    // `detail` = 0 là OK/Enter từ remote; khác 0 là bấm chuột/chạm vào vị trí.
    if (!e.detail) return player.toggle();
    const box = track.getBoundingClientRect();
    if (box.width) player.seekTo((e.clientX - box.left) / box.width);
  });

  return {
    el,
    toast,
    seek,
    update(time: number, duration: number): void {
      const total = Number.isFinite(duration) && duration > 0 ? duration : 0;
      const hours = total >= 3600;
      fillEl.style.width = `${total ? Math.min(100, (time / total) * 100) : 0}%`;
      const text = `${formatTime(time, hours)} / ${formatTime(total, hours)}`;
      label.textContent = text;
      el.setAttribute('aria-valuetext', text);
    },
    destroy(): void {
      window.clearTimeout(timer);
    },
  };
}

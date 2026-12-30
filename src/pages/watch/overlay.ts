import type { SpatialNav } from '../../core/spatial-nav';

const IDLE_MS = 4000;
const BACK_KEYS = ['Escape', 'Backspace', 'GoBack', 'BrowserBack'];

/** Ẩn/hiện HUD 3 tầng (Top, Center, Bottom) & điều khiển D-pad kiểu Netflix/YouTube TV. */
export function createOverlay(
  root: HTMLElement,
  parts: HTMLElement[],
  nav: SpatialNav,
  opts: { modal: () => boolean; onOk: () => void; onSeek?: (sec: number) => void },
) {
  let timer = 0;
  let steal = 0;
  let last: HTMLElement | null = null;
  let paused = false;
  const hidden = () => root.classList.contains('bar-off');
  const defaultFocus = () =>
    root.querySelector<HTMLElement>('[data-autofocus]') ??
    parts.map((p) => p.querySelector<HTMLElement>('[data-focusable="true"]')).find(Boolean) ??
    null;
  const inHud = (el: Element | null) => parts.some((p) => p.contains(el));

  function arm(): void {
    window.clearTimeout(timer);
    if (paused) return;
    timer = window.setTimeout(() => {
      if (!opts.modal() && !paused) hide();
    }, IDLE_MS);
  }

  function show(focus = false): void {
    root.classList.remove('bar-off');
    if (focus) nav.focus(last?.isConnected ? last : defaultFocus());
    arm();
  }

  function hide(): void {
    window.clearTimeout(timer);
    const active = document.activeElement;
    if (active instanceof HTMLElement && inHud(active)) active.blur();
    root.classList.add('bar-off');
  }

  function toggle(): void {
    if (hidden()) show(false);
    else hide();
  }

  const onKey = (e: KeyboardEvent) => {
    const back = BACK_KEYS.includes(e.key) || e.keyCode === 461 || e.keyCode === 10009;
    if (back || opts.modal()) return;
    if (hidden() || !root.contains(document.activeElement)) {
      e.preventDefault();
      e.stopPropagation();
      // Chuẩn YouTube TV / Netflix: Trái/Phải tua ngay ±10s, OK phát/dừng, Lên/Xuống gọi HUD.
      if (e.key === 'Enter' && !e.repeat) opts.onOk();
      else if (e.key === 'ArrowLeft') opts.onSeek?.(-10);
      else if (e.key === 'ArrowRight') opts.onSeek?.(10);
      show(true);
    } else arm();
  };
  const onBlur = () => {
    window.clearTimeout(steal);
    steal = window.setTimeout(() => {
      if (document.activeElement instanceof HTMLIFrameElement) show(true);
    }, 600);
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') show(false);
  };
  const onHudClick = () => arm();

  for (const part of parts) {
    part.addEventListener('focusin', (e) => {
      last = e.target as HTMLElement;
    });
    part.addEventListener('pointerdown', onHudClick);
  }
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('blur', onBlur);
  root.addEventListener('pointermove', onMove);
  arm();

  return {
    hidden,
    hide,
    show,
    toggle,
    hold(active: boolean): void {
      paused = active;
      if (active) window.clearTimeout(timer);
      else arm();
    },
    destroy(): void {
      window.clearTimeout(timer);
      window.clearTimeout(steal);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('blur', onBlur);
      root.removeEventListener('pointermove', onMove);
    },
  };
}

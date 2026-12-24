import type { SpatialNav } from '../../core/spatial-nav';

const IDLE_MS = 4000;
const BACK_KEYS = ['Escape', 'Backspace', 'GoBack', 'BrowserBack'];

/** Ẩn/hiện HUD (vùng trên và thanh đáy) và giữ focus không lọt vào iframe. Trả về hàm dọn dẹp. */
export function createOverlay(
  root: HTMLElement,
  [top, bar]: [HTMLElement, HTMLElement],
  nav: SpatialNav,
  opts: { modal: () => boolean; onOk: () => void },
) {
  let timer = 0;
  let steal = 0;
  let last: HTMLElement | null = null;
  const hidden = () => root.classList.contains('bar-off');
  const defaultFocus = () =>
    bar.querySelector<HTMLElement>('[data-autofocus]') ??
    top.querySelector<HTMLElement>('[data-autofocus]');
  const inHud = (el: Element | null) => top.contains(el) || bar.contains(el);

  function arm(): void {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (!opts.modal()) hide();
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
    // Bỏ focus trong HUD trước khi ẩn; `blur` cũng dừng nút tua đang giữ.
    if (active instanceof HTMLElement && inHud(active)) active.blur();
    root.classList.add('bar-off');
  }

  // Phím đầu tiên khi thanh đang ẩn chỉ dùng để gọi thanh, không bấm nhầm nút.
  const onKey = (e: KeyboardEvent) => {
    const back = BACK_KEYS.includes(e.key) || e.keyCode === 461 || e.keyCode === 10009;
    // Hộp chuyển tập hoặc màn hình lỗi đang mở thì để phím đi thẳng tới nút trong đó.
    if (back || opts.modal()) return;
    if (hidden() || !root.contains(document.activeElement)) {
      e.preventDefault();
      e.stopPropagation();
      // OK/Enter trên video: phát/dừng ngay, đồng thời gọi thanh điều khiển.
      if (e.key === 'Enter' && !e.repeat) opts.onOk();
      show(true);
    } else arm();
  };
  // Iframe chiếm focus thì phím remote không về app: để cú bấm kịp nhận rồi lấy lại.
  const onBlur = () => {
    window.clearTimeout(steal);
    steal = window.setTimeout(() => {
      if (document.activeElement instanceof HTMLIFrameElement) show(true);
    }, 600);
  };
  const onPointer = () => show();

  bar.addEventListener('focusin', (e) => {
    last = e.target as HTMLElement;
  });
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('blur', onBlur);
  root.addEventListener('mousemove', onPointer);
  root.addEventListener('click', onPointer);
  arm();

  return {
    hidden,
    hide,
    show,
    destroy(): void {
      window.clearTimeout(timer);
      window.clearTimeout(steal);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('blur', onBlur);
    },
  };
}

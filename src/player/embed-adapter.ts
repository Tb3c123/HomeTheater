import { h } from '../ui/dom';
import type { PlayerAdapter } from './adapter';

/** Player nhúng của nguồn: khác miền nên app không điều khiển và không đọc được gì bên trong. */
export class EmbedFrameAdapter implements PlayerAdapter {
  private el: HTMLElement | null = null;

  constructor(private url: string) {}

  mount(container: HTMLElement): void {
    // Không cấp allow-popups / allow-top-navigation để quảng cáo không chiếm app.
    const frame = h('iframe', {
      class: 'player-frame',
      src: this.url,
      title: 'Trình phát của nguồn phim',
      sandbox: 'allow-scripts allow-same-origin allow-presentation',
      allow: 'autoplay; fullscreen; encrypted-media; picture-in-picture',
      allowfullscreen: '',
      referrerpolicy: 'strict-origin-when-cross-origin',
      tabindex: '-1',
    });
    // Trình duyệt không cho biết iframe khác miền có bị chặn hay không, nên luôn ghi chú.
    const note = h(
      'p',
      { class: 'player-note' },
      'Khung trống hoặc báo lỗi? Máy chủ có thể chặn nhúng — chọn “Mở player ngoài”.',
    );
    this.el = h('div', { class: 'player-embed' }, frame, note);
    container.append(this.el);
  }

  destroy(): void {
    this.el?.remove();
    this.el = null;
  }
}

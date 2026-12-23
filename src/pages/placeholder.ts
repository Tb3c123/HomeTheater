import { button, h } from '../ui/dom';
import type { PageContext } from './context';

const TITLES: Record<string, string> = {
  detail: 'Chi tiết phim',
  watch: 'Trình phát',
  settings: 'Cài đặt',
};

/** Tạm thời; Giai đoạn 3 thay bằng trang thật. */
export function placeholderPage({ view, route }: PageContext, onBack: () => void): void {
  const back = button('‹ Quay lại', 'back', onBack, 'btn btn-primary');
  back.setAttribute('data-autofocus', '');
  view.append(
    h('h1', {}, TITLES[route.name] ?? 'Trang'),
    h('p', { class: 'dim' }, 'Màn hình này đang được xây dựng.'),
    back,
  );
}

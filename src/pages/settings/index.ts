import { clearApiCache } from '../../api/nguonc-client';
import { getSettings, saveSettings } from '../../core/storage';
import { applyTheme } from '../../core/theme';
import { button, h } from '../../ui/dom';
import type { PageContext } from '../context';
import { statusLine } from './field';
import { historySection } from './history';

function generalSection(): HTMLElement {
  const status = statusLine();
  const themeLabel = () =>
    `Giao diện: ${getSettings().theme === 'light' ? 'Sáng' : 'Tối (Phòng chiếu)'}`;
  const themeBtn = button(themeLabel(), 's:theme', () => {
    const next = getSettings().theme === 'light' ? 'dark' : 'light';
    if (!saveSettings({ theme: next })) return status.error('Không lưu được giao diện.');
    applyTheme(next);
    themeBtn.textContent = themeLabel();
    status.ok(`Đã chuyển sang giao diện ${next === 'light' ? 'Sáng' : 'Tối'}.`);
  });
  themeBtn.setAttribute('data-autofocus', '');

  const kbdLabel = () => `Bàn phím ảo khi tìm kiếm: ${getSettings().virtualKeyboard ? 'Bật' : 'Tắt'}`;
  const kbdBtn = button(kbdLabel(), 's:kbd', () => {
    if (!saveSettings({ virtualKeyboard: !getSettings().virtualKeyboard })) {
      return status.error('Không lưu được cài đặt bàn phím.');
    }
    kbdBtn.textContent = kbdLabel();
    status.ok('Đã lưu cài đặt bàn phím.');
  });

  const cacheBtn = button('Xóa bộ nhớ đệm tạm', 's:cache', () => {
    clearApiCache();
    status.ok('Đã làm mới bộ nhớ đệm.');
  });

  return h(
    'section',
    {},
    h('h2', {}, 'Hiển thị & Điều khiển'),
    h('div', { class: 'actions' }, themeBtn, kbdBtn, cacheBtn),
    status.el,
  );
}

export function settingsPage({ view, nav, ready }: PageContext): void {
  view.append(h('h1', {}, 'Cài đặt'), generalSection(), historySection(nav));
  ready();
}

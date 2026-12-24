import { clearApiCache } from '../../api/nguonc-client';
import { httpUrl } from '../../core/safe';
import { DEFAULT_SETTINGS, getSettings, saveSettings } from '../../core/storage';
import { button, h } from '../../ui/dom';
import type { PageContext } from '../context';
import { directSection } from './direct';
import { field, statusLine } from './field';
import { historySection } from './history';

/** Chấp nhận http(s) đầy đủ hoặc đường dẫn cùng máy chủ (ví dụ `/api-proxy`). */
const isAddress = (v: string) => !v || /^\/(?!\/)/.test(v) || !!httpUrl(v);

function sourceSection(): HTMLElement {
  const s = getSettings();
  const status = statusLine();
  const base = field('Địa chỉ API nguồn phim', 's:base', s.baseUrl, DEFAULT_SETTINGS.baseUrl);
  const proxy = field('Địa chỉ proxy (thay cho API khi bị chặn CORS)', 's:proxy', s.proxyUrl, '/api-proxy');
  const nas = field('Catalog NAS (.json hoặc .m3u)', 's:nas', s.nasCatalogUrl, 'https://…/catalog.json');

  function save(): void {
    const baseUrl = base.input.value.trim() || DEFAULT_SETTINGS.baseUrl;
    const proxyUrl = proxy.input.value.trim();
    const nasCatalogUrl = nas.input.value.trim();
    if (!httpUrl(baseUrl)) return status.error('Địa chỉ API phải bắt đầu bằng http:// hoặc https://');
    if (!isAddress(proxyUrl)) return status.error('Địa chỉ proxy phải là http(s) hoặc bắt đầu bằng /');
    if (!isAddress(nasCatalogUrl)) return status.error('Địa chỉ catalog phải là http(s) hoặc bắt đầu bằng /');
    if (!saveSettings({ baseUrl, proxyUrl, nasCatalogUrl })) {
      return status.error('Không lưu được (bộ nhớ đầy hoặc đang ở chế độ riêng tư).');
    }
    clearApiCache();
    base.input.value = baseUrl;
    status.ok('Đã lưu cài đặt nguồn phim.');
  }

  for (const f of [base, proxy, nas]) {
    f.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') save();
    });
  }
  base.input.setAttribute('data-autofocus', '');

  const kbdLabel = () => `Bàn phím ảo: ${getSettings().virtualKeyboard ? 'Bật' : 'Tắt'}`;
  const kbd = button(kbdLabel(), 's:kbd', () => {
    if (!saveSettings({ virtualKeyboard: !getSettings().virtualKeyboard })) {
      return status.error('Không lưu được cài đặt bàn phím.');
    }
    kbd.textContent = kbdLabel();
    status.ok('Đã lưu cài đặt bàn phím.');
  });

  return h(
    'section',
    {},
    h('h2', {}, 'Nguồn phim'),
    base.el,
    proxy.el,
    nas.el,
    h('div', { class: 'actions' }, button('Lưu', 's:save', save, 'btn btn-primary'), kbd),
    status.el,
  );
}

export function settingsPage({ view, nav, ready }: PageContext): void {
  view.append(h('h1', {}, 'Cài đặt'), sourceSection(), directSection(nav), historySection(nav));
  ready();
}

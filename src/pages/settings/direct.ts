import { httpUrl } from '../../core/safe';
import type { SpatialNav } from '../../core/spatial-nav';
import { getSettings, saveSettings } from '../../core/storage';
import { button, fill, h } from '../../ui/dom';
import { field, statusLine } from './field';

/** Gán URL .m3u8/.mp4 của chủ sở hữu cho một tập (khóa `slug/tap-slug`). */
export function directSection(nav: SpatialNav): HTMLElement {
  const key = field('Khóa phim/tập', 's:dkey', '', 'ten-phim/tap-1');
  const url = field('URL phát trực tiếp (.m3u8 / .mp4)', 's:durl', '', 'https://…/tap-1.m3u8');
  const status = statusLine();
  const saved = h('ul', { class: 'entries' });

  function list(): void {
    fill(
      saved,
      ...Object.entries(getSettings().directUrls).map(([k, v]) => {
        const remove = button('Xóa', `s:del:${k}`, () => {
          const next = getSettings().directUrls;
          delete next[k];
          if (!saveSettings({ directUrls: next })) return status.error('Không xóa được.');
          list();
          status.ok(`Đã xóa ${k}.`);
          nav.focus(key.input);
        });
        return h('li', {}, h('span', {}, `${k} → ${v}`), remove);
      }),
    );
  }

  function save(): void {
    const k = key.input.value.trim().replace(/^\/+|\/+$/g, '');
    const v = httpUrl(url.input.value);
    if (!/^[^/\s]+\/[^/\s]+$/.test(k)) return status.error('Khóa phải có dạng ten-phim/tap-1.');
    if (!v || !/\.(m3u8|mp4)$/i.test(new URL(v).pathname)) {
      return status.error('URL phải là http(s) và kết thúc bằng .m3u8 hoặc .mp4.');
    }
    const directUrls = { ...getSettings().directUrls, [k]: v };
    if (!saveSettings({ directUrls })) return status.error('Không lưu được (bộ nhớ đầy).');
    key.input.value = '';
    url.input.value = '';
    list();
    status.ok(`Đã lưu URL cho ${k}.`);
  }

  for (const f of [key, url]) {
    f.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') save();
    });
  }
  list();
  return h(
    'section',
    {},
    h('h2', {}, 'URL phát trực tiếp'),
    key.el,
    url.el,
    h('div', { class: 'actions' }, button('Thêm URL', 's:dsave', save)),
    status.el,
    saved,
  );
}

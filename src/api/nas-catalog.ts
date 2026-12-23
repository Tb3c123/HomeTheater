import { dict, httpUrl, str } from '../core/safe';
import type { NasCatalogItem } from './types';

const MEDIA = /\.(m3u8|mp4)$/i;

function item(title: string, url: string, poster: string, group: string): NasCatalogItem {
  const out: NasCatalogItem = { title, url };
  if (poster) out.poster = poster;
  if (group) out.group = group;
  return out;
}

function parseJson(text: string, base?: string): NasCatalogItem[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Tệp catalog JSON không hợp lệ.');
  }
  if (!Array.isArray(data)) throw new Error('Catalog JSON phải là một mảng.');
  return data.flatMap((raw) => {
    const r = dict(raw);
    const title = str(r.title).trim();
    const url = httpUrl(r.url, base);
    return title && url ? [item(title, url, httpUrl(r.poster, base), str(r.group))] : [];
  });
}

function parseM3u(text: string, base?: string): NasCatalogItem[] {
  const out: NasCatalogItem[] = [];
  let info: { title: string; poster: string; group: string } | null = null;
  for (const line of text.split(/\r?\n/).map((l) => l.trim())) {
    if (line.startsWith('#EXTINF:')) {
      const attr = (name: string) => new RegExp(`${name}="([^"]*)"`).exec(line)?.[1] ?? '';
      // Bỏ các giá trị trong ngoặc kép để dấu phẩy bên trong không cắt nhầm tên.
      const bare = line.replace(/="[^"]*"/g, '');
      const comma = bare.indexOf(',');
      info = {
        title: comma < 0 ? '' : bare.slice(comma + 1).trim(),
        poster: httpUrl(attr('tvg-logo'), base),
        group: attr('group-title'),
      };
    } else if (line && !line.startsWith('#') && info) {
      const url = httpUrl(line, base);
      if (url && MEDIA.test(new URL(url).pathname)) {
        const fallback = url.split('/').pop() ?? url;
        out.push(item(info.title || fallback, url, info.poster, info.group));
      }
      info = null;
    }
  }
  return out;
}

export function parseCatalog(text: string, base?: string): NasCatalogItem[] {
  const body = text.replace(/^\uFEFF/, '').trim();
  if (body.startsWith('[') || body.startsWith('{')) return parseJson(body, base);
  if (body.startsWith('#EXTM3U') || body.includes('#EXTINF:')) return parseM3u(body, base);
  throw new Error('Định dạng catalog không được hỗ trợ (cần .json hoặc .m3u).');
}

export async function fetchNasCatalog(catalogUrl: string): Promise<NasCatalogItem[]> {
  const url = httpUrl(catalogUrl, location.href);
  if (!url) throw new Error('Địa chỉ catalog NAS không hợp lệ.');
  let text: string;
  try {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(String(res.status));
    text = await res.text();
  } catch {
    throw new Error('Không tải được catalog NAS. Kiểm tra địa chỉ, mạng và quyền CORS.');
  }
  return parseCatalog(text, url);
}

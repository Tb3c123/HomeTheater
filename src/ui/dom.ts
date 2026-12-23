type Attrs = Record<string, string | undefined>;

/** Tạo phần tử; chuỗi con luôn là text node nên an toàn với dữ liệu từ API. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value !== undefined) el.setAttribute(name, value);
  }
  el.append(...children);
  return el;
}

/** Thuộc tính chung của mọi phần tử chọn được bằng D-pad. */
export const focusAttrs = (key: string): Attrs => ({
  'data-focusable': 'true',
  'data-key': key,
});

export const link = (to: string, key: string, cls: string, ...children: (Node | string)[]) =>
  h('a', { href: to, class: cls, ...focusAttrs(key) }, ...children);

export function button(label: string, key: string, onClick: () => void, cls = 'btn') {
  const el = h('button', { type: 'button', class: cls, ...focusAttrs(key) }, label);
  el.addEventListener('click', onClick);
  return el;
}

/** Thay toàn bộ nội dung (TV cũ chưa có `replaceChildren`). */
export function fill(el: Element, ...children: (Node | string)[]): void {
  el.textContent = '';
  el.append(...children);
}

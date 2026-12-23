import { button, h } from './dom';

const ROWS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

interface KbdOptions {
  input: HTMLInputElement;
  onDone: () => void;
}

/** Bàn phím ảo: sửa ô nhập rồi phát sự kiện `input` như gõ thật. */
export function createVirtualKbd({ input, onDone }: KbdOptions): HTMLElement {
  const type = (next: string) => {
    input.value = next;
    input.dispatchEvent(new Event('input'));
  };
  const key = (label: string, onPress: () => void, cls = '') =>
    button(label, `kbd:${label}`, onPress, `kbd-key ${cls}`);

  const rows = ROWS.map((chars) =>
    h(
      'div',
      { class: 'kbd-row' },
      ...chars.split('').map((c) => key(c, () => type(input.value + c.toLowerCase()))),
    ),
  );
  const actions = h(
    'div',
    { class: 'kbd-row' },
    key('Dấu cách', () => type(`${input.value} `), 'kbd-wide'),
    key('Xóa', () => type(input.value.slice(0, -1)), 'kbd-mid'),
    key('Xóa hết', () => type(''), 'kbd-mid'),
    key('Tìm', onDone, 'kbd-mid kbd-done'),
  );
  return h('div', { class: 'kbd', role: 'group', 'aria-label': 'Bàn phím ảo' }, ...rows, actions);
}

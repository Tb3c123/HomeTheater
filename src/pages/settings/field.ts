import { focusAttrs, h } from '../../ui/dom';

export function field(label: string, key: string, value: string, placeholder: string) {
  // type="text": ô type="url" không có vị trí con trỏ nên D-pad phải sẽ bị kẹt.
  const input = h('input', {
    type: 'text',
    inputmode: 'url',
    class: 'field-input',
    placeholder,
    autocomplete: 'off',
    spellcheck: 'false',
    ...focusAttrs(key),
  });
  input.value = value;
  const el = h('label', { class: 'field' }, h('span', { class: 'dim' }, label), input);
  return { el, input };
}

export function statusLine() {
  const el = h('p', { class: 'status', role: 'status' });
  const set = (text: string, cls: string) => {
    el.textContent = text;
    el.className = `status ${cls}`;
  };
  return {
    el,
    ok: (text: string) => set(text, 'status-ok'),
    error: (text: string) => set(text, 'status-error'),
  };
}

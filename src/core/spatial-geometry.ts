export type Direction = 'up' | 'down' | 'left' | 'right';

/** Sai số khi các phần tử cùng một hàng lệch nhau vài pixel. */
const BAND = 24;

const midX = (r: DOMRect) => r.left + r.width / 2;
const midY = (r: DOMRect) => r.top + r.height / 2;
const gapX = (a: DOMRect, b: DOMRect) => Math.max(0, a.left - b.right, b.left - a.right);

function isBeyond(from: DOMRect, to: DOMRect, dir: Direction): boolean {
  if (dir === 'left') return midX(to) < from.left + 2;
  if (dir === 'right') return midX(to) > from.right - 2;
  if (dir === 'up') return midY(to) < from.top + 2;
  return midY(to) > from.bottom - 2;
}

/**
 * Ngang: chỉ xét phần tử cùng hàng, lấy cái gần nhất.
 * Dọc: lấy hàng gần nhất trước, rồi phần tử thẳng cột nhất trong hàng đó.
 */
export function pickNearest(
  from: DOMRect,
  candidates: HTMLElement[],
  dir: Direction,
): HTMLElement | undefined {
  const horizontal = dir === 'left' || dir === 'right';
  const scored = candidates.flatMap((el) => {
    const to = el.getBoundingClientRect();
    if (!isBeyond(from, to, dir)) return [];
    if (horizontal) {
      if (Math.min(from.bottom, to.bottom) - Math.max(from.top, to.top) <= 0) return [];
      const main = Math.abs(midX(to) - midX(from));
      return [{ el, main, cross: Math.abs(midY(to) - midY(from)), center: 0 }];
    }
    const main = Math.max(0, dir === 'down' ? to.top - from.bottom : from.top - to.bottom);
    return [{ el, main, cross: gapX(from, to), center: Math.abs(midX(to) - midX(from)) }];
  });
  if (!scored.length) return undefined;
  const limit = Math.min(...scored.map((s) => s.main)) + (horizontal ? 0 : BAND);
  return scored
    .filter((s) => s.main <= limit)
    .sort((a, b) => a.cross - b.cross || a.center - b.center)[0]?.el;
}

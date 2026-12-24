import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickNearest } from '../src/core/spatial-geometry';

const box = (left: number, top: number, width = 40, height = 30) =>
  ({ left, top, right: left + width, bottom: top + height, width, height } as DOMRect);
const el = (rect: DOMRect) => ({ getBoundingClientRect: () => rect }) as HTMLElement;

test('horizontal navigation picks closest element in the same row', () => {
  const from = box(0, 0);
  assert.equal(pickNearest(from, [el(box(100, 0)), el(box(55, 2)), el(box(30, 80))], 'right')?.getBoundingClientRect().left, 55);
});

test('vertical navigation prefers nearest row then aligned column', () => {
  const from = box(0, 0);
  const aligned = el(box(0, 70)); const near = el(box(70, 50));
  assert.equal(pickNearest(from, [near, aligned], 'down'), aligned);
});

test('navigation returns undefined when no candidate lies in direction', () => {
  assert.equal(pickNearest(box(0, 0), [el(box(0, 40))], 'left'), undefined);
  assert.equal(pickNearest(box(0, 0), [el(box(0, 0))], 'down'), undefined);
});

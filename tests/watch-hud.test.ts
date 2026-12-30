import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classifyTapZone } from '../src/pages/watch/gestures';
import { getFilmRate, getSavedFit, nextRate, saveFilmRate, saveFit } from '../src/pages/watch/prefs';
import { shouldShowSeekToast } from '../src/pages/watch/seekbar';

class MemoryStorage {
  private values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
}

test('nextRate xoay vòng qua các tốc độ phát', () => {
  assert.equal(nextRate(0.75), 1);
  assert.equal(nextRate(2), 0.75);
});

test('lưu tỷ lệ khung hình an toàn', () => {
  const storage = new MemoryStorage();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  assert.equal(getSavedFit(), 'contain');
  saveFit('cover');
  assert.equal(getSavedFit(), 'cover');
});

test('tốc độ giữ theo phim và trở về 1x khi đổi phim', () => {
  const storage = new MemoryStorage();
  Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: storage });
  saveFilmRate('phim-a', 1.5);
  assert.equal(getFilmRate('phim-a'), 1.5);
  assert.equal(getFilmRate('phim-b'), 1);
});

test('phân vùng chạm theo phần trăm chiều rộng', () => {
  assert.equal(classifyTapZone(34, 100), 'left');
  assert.equal(classifyTapZone(50, 100), 'center');
  assert.equal(classifyTapZone(66, 100), 'right');
});

test('nút tua HUD im lặng, gesture vẫn hiện thông báo tua', () => {
  assert.equal(shouldShowSeekToast(true), false);
  assert.equal(shouldShowSeekToast(false), true);
});

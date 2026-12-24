import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addHistory, addSearchHistory, addWatchLater, clearHistory, clearSearchHistory,
  DEFAULT_SETTINGS, getHistory, getProgress, getSearchHistory, getSettings, getWatchLater, removeWatchLater,
  saveProgress, saveSettings,
} from '../src/core/storage';

const data = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: (k: string) => data.get(k) ?? null,
  setItem: (k: string, v: string) => { data.set(k, v); },
} });
const film = (slug: string) => ({ slug, name: slug });
afterEach(() => data.clear());

test('watchLater adds to front, deduplicates, and removes by slug', () => {
  addWatchLater(film('a') as never); addWatchLater(film('b') as never); addWatchLater(film('a') as never);
  assert.deepEqual(getWatchLater().map((f) => f.slug), ['a', 'b']);
  removeWatchLater('a'); assert.deepEqual(getWatchLater().map((f) => f.slug), ['b']);
});

test('history moves repeated film to front and clears', () => {
  addHistory(film('a') as never); addHistory(film('b') as never); addHistory(film('a') as never);
  assert.deepEqual(getHistory().map((f) => f.slug), ['a', 'b']);
  clearHistory(); assert.deepEqual(getHistory(), []);
});

test('progress stores and retrieves by film and episode', () => {
  assert.equal(saveProgress({ slug: 'f', episodeSlug: 'e', time: 42, duration: 100 }), true);
  assert.equal(getProgress('f', 'e')?.time, 42);
  assert.equal(getProgress('f', 'other'), undefined);
});

test('search history trims, deduplicates case-insensitively, and clears', () => {
  addSearchHistory('  Dune '); addSearchHistory('dune'); addSearchHistory('  ');
  assert.deepEqual(getSearchHistory(), ['dune']);
  clearSearchHistory(); assert.deepEqual(getSearchHistory(), []);
});

test('settings apply defaults and reject unsafe URLs', () => {
  assert.equal(DEFAULT_SETTINGS.baseUrl, 'https://phimapi.com');
  assert.equal(getSettings().virtualKeyboard, true);
  saveSettings({ baseUrl: 'javascript:alert(1)', directUrls: { ok: 'https://media.test/a.mp4', bad: 'file:///x' } });
  const settings = getSettings();
  assert.equal(settings.baseUrl, 'https://phimapi.com');
  assert.deepEqual(settings.directUrls, { ok: 'https://media.test/a.mp4' });
});

test('settings migrate the legacy NguonC base URL to KKPhim', () => {
  data.set('ht:settings', JSON.stringify({ baseUrl: 'https://phim.nguonc.com/api' }));
  assert.equal(getSettings().baseUrl, 'https://phimapi.com');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../src/pages/watch/source';
import { formatTime } from '../src/pages/watch/seekbar';
import { clearApiCache } from '../src/api/nguonc-client';
import type { Route } from '../src/core/router';

const server = (name: string, slugs: string[]) => ({
  server_name: name,
  server_data: slugs.map((slug) => ({ name: slug, slug, link_m3u8: `https://${name}.test/${slug}.m3u8` })),
});
const body = { status: true, movie: { slug: 'movie', name: 'Movie' }, episodes: [
  server('a', ['ep1']), server('b', ['ep2']), server('c', ['ep1']),
] };
const route = (query: Record<string, string>): Route => ({ name: 'watch', params: ['movie', 'ep1'], query: new URLSearchParams(query) });
const load = (query: Record<string, string>) => {
  clearApiCache();
  globalThis.fetch = async () => new Response(JSON.stringify(body), { status: 200 });
  return loadSource(route(query));
};

test('fallback skips servers without the episode and stops after all are tried', async () => {
  const first = await load({ server: '0' });
  assert.equal(first.direct, 'https://a.test/ep1.m3u8');
  assert.equal(first.fallback, '#/watch/movie/ep1?server=2&tried=0');
  assert.equal(first.retry, undefined);
  const last = await load({ server: '2', tried: '0' });
  assert.equal(last.fallback, undefined);
  assert.equal(last.retry, '#/watch/movie/ep1?server=0');
});

test('formatTime uses mm:ss and hh:mm:ss', () => {
  assert.equal(formatTime(65.9), '01:05');
  assert.equal(formatTime(3725), '01:02:05');
  assert.equal(formatTime(5, true), '00:00:05');
  assert.equal(formatTime(NaN), '00:00');
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSource } from '../src/pages/watch/source';
import { clearApiCache } from '../src/api/nguonc-client';
import type { Route } from '../src/core/router';

const route = (slug: string, episode = '', server = ''): Route => ({ name: 'watch', params: [slug, episode], query: new URLSearchParams(server ? { server } : {}) });
const body = { status: true, movie: { slug: 'movie', name: 'Movie' }, episodes: [
  { server_name: 'Embed', server_data: [{ name: 'Tập 1', slug: 'ep1', link_embed: 'https://embed.test/e' }, { name: 'Tập 2', slug: 'ep2', link_embed: 'https://embed.test/e2' }] },
  { server_name: 'Direct', server_data: [{ name: 'Tập 1', slug: 'ep1', link_m3u8: 'https://media.test/ep1.m3u8' }] },
] };

test('watch source keeps embed, adjacent episodes, alternate server and detail route', async () => {
  clearApiCache();
  globalThis.fetch = async () => new Response(JSON.stringify(body), { status: 200 });
  const source = await loadSource(route('movie', 'ep1'));
  assert.equal(source.embed, 'https://embed.test/e'); assert.equal(source.prev, undefined);
  assert.match(source.next ?? '', /ep2/); assert.match(source.otherServer?.to ?? '', /server=1/);
  assert.match(source.detail, /^#\/detail\/movie/);
});

test('watch source selects KKPhim direct HLS media URL', async () => {
  clearApiCache();
  globalThis.fetch = async () => new Response(JSON.stringify(body), { status: 200 });
  const source = await loadSource(route('movie', 'ep1', '1'));
  assert.equal(source.direct, 'https://media.test/ep1.m3u8');
  assert.equal(source.title, 'Movie · Tập 1');
});

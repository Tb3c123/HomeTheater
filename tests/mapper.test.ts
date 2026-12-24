import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toDetail as toKkDetail, toPage as toKkPage } from '../src/api/kkphim-mapper';
import { toDetail, toPage } from '../src/api/nguonc-mapper';
import { parseCatalog } from '../src/api/nas-catalog';

test('NguonC mapper uses WebP and safely maps pagination, categories and episodes', () => {
  const page = toPage({ paginate: { current_page: 2, total_page: 5, total_items: 41 }, items: [
    { slug: 'ok', thumb_url_webp: 'https://img.test/a.webp' }, { name: 'missing slug' },
  ] });
  assert.deepEqual([page.page, page.totalPages, page.totalItems], [2, 5, 41]);
  assert.equal(page.items.length, 1); assert.equal(page.items[0]?.thumb, 'https://img.test/a.webp');
  const detail = toDetail({ movie: { category: { 1: { group: { name: 'Genre' }, list: [{ name: 'Drama' }] } },
    episodes: [{ server_name: 'S1', items: [{ name: '1', slug: 'ep', embed: 'javascript:x' }] }] } });
  assert.deepEqual(detail.categories[0], { name: 'Genre', items: ['Drama'] });
  assert.equal(detail.episodes[0]?.items[0]?.embed, '');
});

test('KKPhim mapper maps direct HLS, image orientation, CDN and episode labels', () => {
  const page = toKkPage({ data: { APP_DOMAIN_CDN_IMAGE: 'https://phimimg.com/',
    items: [{ slug: 'movie', poster_url: 'poster.webp', thumb_url: 'thumb.webp' }],
    pagination: { currentPage: 2, totalPages: 4, totalItems: 40 } } });
  assert.deepEqual([page.page, page.totalPages, page.totalItems], [2, 4, 40]);
  assert.equal(page.items[0]?.thumb, 'https://phimimg.com/poster.webp');
  assert.equal(page.items[0]?.poster, 'https://phimimg.com/thumb.webp');
  const detail = toKkDetail({ movie: { slug: 'movie', name: 'Film' }, episodes: [
    { server_name: 'KK', server_data: [{ name: 'Tập 1', slug: 'tap-1', link_m3u8: 'https://media.test/1.m3u8' }] },
  ] });
  assert.equal(detail.episodes[0]?.items[0]?.name, '1');
  assert.equal(detail.episodes[0]?.items[0]?.m3u8, 'https://media.test/1.m3u8');
});

test('NAS JSON catalog resolves relative URLs and drops invalid entries', () => {
  const rows = parseCatalog('[{"title":"Film","url":"/movie.mp4","poster":"/p.webp"},{"title":"bad","url":"javascript:x"}]', 'https://nas.test/list.json');
  assert.deepEqual(rows, [{ title: 'Film', url: 'https://nas.test/movie.mp4', poster: 'https://nas.test/p.webp' }]);
});

test('NAS M3U preserves commas in quoted attributes and accepts only media URLs', () => {
  const rows = parseCatalog('#EXTM3U\n#EXTINF:-1 group-title="Drama, Asia",Movie, Part 1\nmovie.m3u8\n#EXTINF:-1,Ignore\npage.html', 'https://nas.test/list.m3u');
  assert.equal(rows.length, 1); assert.equal(rows[0]?.title, 'Movie, Part 1');
  assert.equal(rows[0]?.group, 'Drama, Asia');
});

test('NAS catalog rejects malformed JSON and unknown formats', () => {
  assert.throws(() => parseCatalog('{bad'), /JSON/);
  assert.throws(() => parseCatalog('hello'), /không được hỗ trợ/);
});

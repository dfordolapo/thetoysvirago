import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import productPageHandler from '../api/product-page.js';

function createMockRes() {
  const headers = {};
  return {
    statusCode: 200,
    headers,
    body: null,
    setHeader(k, v) {
      headers[k.toLowerCase()] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    send(payload) {
      this.body = payload;
      return this;
    }
  };
}

test('base-catalog-data.json includes all homepage bestsellers with valid Admin categories', () => {
  const catalog = JSON.parse(fs.readFileSync(new URL('../public/base-catalog-data.json', import.meta.url), 'utf8'));
  assert.ok(Array.isArray(catalog) && catalog.length >= 100);
  const byId = new Map(catalog.map((p) => [p.id, p]));
  const validCategories = new Set(['lingerie', 'toys', 'lubes', 'bdsm', 'games']);

  for (const bestsellerId of ['bdsm-kit-essentials', 'rose-blossom', 'sceptre-wand', 'pulsating-rose', 'kailin-water-lube', 'sucking-rabbit']) {
    const item = byId.get(bestsellerId);
    assert.ok(item, `Missing hardcoded bestseller ${bestsellerId} in base-catalog-data.json`);
    assert.ok(validCategories.has(item.category), `Invalid Admin category "${item.category}" for ${bestsellerId}`);
    assert.ok(item.price > 0, `Missing price for ${bestsellerId}`);
  }
});

test('product-page handler renders hardcoded fallback products cleanly (including .html suffix)', async () => {
  const req = {
    method: 'GET',
    headers: { host: 'www.thetoysvirago.shop', 'x-forwarded-proto': 'https' },
    query: { id: 'bdsm-kit-essentials.html' }
  };
  const res = createMockRes();
  await productPageHandler(req, res);
  assert.equal(res.statusCode, 200);
  assert.match(String(res.body), /Bondage Essentials Kit/);
  assert.match(String(res.body), /"https:\/\/schema\.org"/i);
});

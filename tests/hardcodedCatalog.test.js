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
  assert.doesNotMatch(String(res.body), /Admin Vault/i);
  assert.match(String(res.body), /btn-install-trigger/);
  assert.match(String(res.body), /footer-accordion/);
  assert.match(String(res.body), /Terms &amp; Conditions/);
  assert.match(String(res.body), /grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
});

test('src/main.js has no TDZ references to PRODUCT_DATABASE before its declaration', () => {
  const mainSrc = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const declIdx = mainSrc.indexOf('const PRODUCT_DATABASE = {');
  assert.ok(declIdx > 0, 'PRODUCT_DATABASE declaration not found');
  const beforeDecl = mainSrc.slice(0, declIdx);
  assert.equal(beforeDecl.includes('PRODUCT_DATABASE'), false, 'Found PRODUCT_DATABASE reference before const declaration (TDZ crash risk)');
});

test('storefront sync preserves local products missing from a lightweight Supabase read', () => {
  const mainSrc = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.equal(mainSrc.includes('const staleLocal = customProds.filter'), false);
  assert.match(mainSrc, /const preservedLocal = customProds\.filter/);
  assert.match(mainSrc, /customProds = \[\.\.\.mappedRemote, \.\.\.preservedLocal\]/);
});

test('catalog reset clears search, category, and secondary filters together', () => {
  const mainSrc = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(mainSrc, /function resetAllCatalogFilters\(clearSearch = false\)/);
  const resetIdx = mainSrc.indexOf('function resetAllCatalogFilters(');
  const resetBody = mainSrc.slice(resetIdx, resetIdx + 2000);
  assert.match(resetBody, /if \(clearSearch && searchInput\) searchInput\.value = ''/);
  assert.match(resetBody, /sessionStorage\.removeItem\('ttv_products_active_cat'\)/);
  assert.match(resetBody, /filterProducts\(true\)/);
  const resetBtnIdx = mainSrc.indexOf("btnResetSearch.addEventListener('click'");
  assert.match(mainSrc.slice(resetBtnIdx, resetBtnIdx + 220), /resetAllCatalogFilters\(true\)/);
});

test('Supabase upsert verifies public read visibility before reporting success', () => {
  const supabaseSrc = fs.readFileSync(new URL('../src/supabase.js', import.meta.url), 'utf8');
  assert.match(supabaseSrc, /\.eq\('id', product\.id\)/);
  assert.match(supabaseSrc, /isVisibilityError: true/);
  assert.match(supabaseSrc, /region: product\.region \|\| 'all'/);
  assert.match(supabaseSrc, /is_abuja:/);
});

test('saving a product clears stale delete tombstone', () => {
  const adminSrc = fs.readFileSync(new URL('../src/admin.js', import.meta.url), 'utf8');
  assert.match(adminSrc, /function removeDeletedProductId\(id\)/);
  const saveIdx = adminSrc.indexOf('saveCustomProducts(currentCustomProducts);');
  assert.match(adminSrc.slice(saveIdx, saveIdx + 120), /removeDeletedProductId\(id\)/);
  assert.match(adminSrc, /if \(pinnedProduct && pinnedProduct\.id\) deletedIds\.delete\(pinnedProduct\.id\)/);
});

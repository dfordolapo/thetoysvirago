import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import productPageHandler from '../api/product-page.js';
import { getCartPairingRecommendation } from '../src/modules/cartPairings.js';
import {
  CART_UNDO_STORAGE_KEY,
  CART_UNDO_TTL_MS,
  createRemovedCartEntry,
  persistRemovedCartEntry,
  clearPersistedRemovedCartEntry,
  resolveRemovedCartEntry,
  restoreRemovedCartItem
} from '../src/modules/cartUndo.js';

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
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}

test('PDP renders related products, sticky bar, lube upsell, hidden promo, top-nav Saved Items, and lingerie size guide', async () => {
  const res = createMockRes();
  await productPageHandler({
    method: 'GET',
    headers: { host: 'www.thetoysvirago.shop', 'x-forwarded-proto': 'https' },
    query: { id: 'zebra-set' }
  }, res);
  assert.equal(res.statusCode, 200);
  const html = String(res.body);
  assert.match(html, /pdp-related-section/);
  assert.match(html, /You May Also Like/);
  assert.match(html, /id="pdp-sticky-bar"/);
  assert.match(html, /id="cart-lube-upsell"/);
  assert.match(html, /class="promo-row" hidden/);
  assert.match(html, /size-guide-details/);
  assert.match(html, /id="nav-saved-link"/);
  assert.match(html, /href="\/saved\.html"/);
  assert.equal(/\u2014|&mdash;|&#8212;/.test(html), false, 'PDP HTML must not contain em dashes');
});

test('products.html removes decorative badges and all Unavailable buttons in favor of Notify Me waitlist lines', () => {
  const html = fs.readFileSync(new URL('../products.html', import.meta.url), 'utf8');
  assert.equal(/btn-unavailable/.test(html), false, 'Static product cards must not render Unavailable buttons');
  assert.match(html, /class="btn-card-waitlist"/);
  assert.match(html, /Notify me[\s\S]*when back in stock/);
  const badges = [...html.matchAll(/<span[^>]*class="[^"]*product-badge[^"]*"[^>]*>([\s\S]*?)<\/span>/g)]
    .map((m) => m[1].replace(/\s+/g, ' ').trim());
  const allowed = new Set(['OUT OF STOCK', 'PRE-ORDER', 'ABUJA EXCLUSIVE', 'ABUJA ONLY', 'BESTSELLER']);
  for (const b of badges) {
    assert.ok(allowed.has(b), `Unexpected non-value-adding badge kept in products.html: "${b}"`);
  }
});

test('saved.html, header partial, and main.js wire Saved Items page, pagination=12, zero alerts/prompts, and keep Error States Preview (#5)', () => {
  const savedHtml = fs.readFileSync(new URL('../saved.html', import.meta.url), 'utf8');
  const headerHtml = fs.readFileSync(new URL('../src/partials/header.html', import.meta.url), 'utf8');
  const toastPwaHtml = fs.readFileSync(new URL('../src/partials/toast-pwa.html', import.meta.url), 'utf8');
  const mainSrc = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

  assert.match(savedHtml, /id="saved-items-grid"/);
  assert.match(savedHtml, /id="saved-empty-state"/);
  assert.equal(/\u2014|&mdash;|&#8212;/.test(savedHtml), false, 'saved.html must not contain em dashes');
  assert.match(headerHtml, /id="nav-saved-link"/);
  assert.match(headerHtml, /id="quick-search-modal"/);
  assert.equal(/track-order/i.test(headerHtml), false, 'Track Order should not appear in header');
  assert.match(toastPwaHtml, /id="error-states-modal"/i, 'Item #5 Error States Preview modal must remain intact');

  assert.match(mainSrc, /const CATALOG_PAGE_SIZE = 12;/);
  assert.equal(/\bwindow\.prompt\s*\(/.test(mainSrc), false, 'main.js must not call window.prompt()');
  assert.equal(/(?<![\w.])alert\s*\(/.test(mainSrc), false, 'main.js must not call native alert()');
});

test('checkout supports multiple delivery phone numbers across checkout modal, main.js, admin.js, and emails', () => {
  const checkoutHtml = fs.readFileSync(new URL('../src/partials/checkout-modal.html', import.meta.url), 'utf8');
  const mainSrc = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const adminSrc = fs.readFileSync(new URL('../src/admin.js', import.meta.url), 'utf8');
  const emailSrc = fs.readFileSync(new URL('../api/send-confirmation.js', import.meta.url), 'utf8');

  assert.match(checkoutHtml, /id="btn-add-extra-phone"/);
  assert.match(checkoutHtml, /id="co-extra-phones-list"/);
  assert.match(mainSrc, /function getCheckoutPhonesSummary\(\)/);
  assert.match(mainSrc, /function addExtraPhoneInput\(/);
  assert.match(adminSrc, /rawPhones\.map\(\(num\)/);
  assert.match(emailSrc, /Contact Phones/);
});

test('standalone strap-on harnesses suggest compatible dildos while strap-on combos do not', async () => {
  const harnessRes = createMockRes();
  await productPageHandler({
    method: 'GET',
    headers: { host: 'www.thetoysvirago.shop', 'x-forwarded-proto': 'https' },
    query: { id: 'strap-on-vegan-harness' }
  }, harnessRes);
  assert.equal(harnessRes.statusCode, 200);
  const harnessHtml = String(harnessRes.body);
  assert.match(harnessHtml, /Pair With a Compatible Dildo/);
  assert.match(harnessHtml, /sculpted-dildo/);

  const comboRes = createMockRes();
  await productPageHandler({
    method: 'GET',
    headers: { host: 'www.thetoysvirago.shop', 'x-forwarded-proto': 'https' },
    query: { id: 'strap-on-dildo-kit' }
  }, comboRes);
  assert.equal(comboRes.statusCode, 200);
  const comboHtml = String(comboRes.body);
  assert.equal(/Pair With a Compatible Dildo/.test(comboHtml), false, 'Strap-on combo must not suggest extra dildos');
  assert.match(comboHtml, /You May Also Like/);
});

test('cart pairing engine lets customers add every extra without hiding remaining items, and suggests nothing for lube-only carts', () => {
  // 1. Standalone strap-on -> collapsible compatible dildos + lube; adding one dildo keeps the remaining extras available
  const strapRec = getCartPairingRecommendation([{ id: 'strap-on-vegan-harness', title: 'Strap-On Harness', category: 'bdsm' }]);
  assert.equal(strapRec.groupId, 'strap-dildos');
  assert.equal(strapRec.collapsible, true);
  assert.deepEqual(strapRec.items.map((i) => i.id), ['sculpted-dildo', 'spiral-swirl-dildo', 'thrusting-dildo', 'kailin-water-lube']);

  const strapAfterOne = getCartPairingRecommendation([
    { id: 'strap-on-vegan-harness', title: 'Strap-On Harness', category: 'bdsm' },
    { id: 'sculpted-dildo', title: 'The Contour Shaft (6")', category: 'toys' }
  ]);
  assert.deepEqual(strapAfterOne.items.map((i) => i.id), ['spiral-swirl-dildo', 'thrusting-dildo', 'kailin-water-lube']);

  // 2. Strap-on combo -> NOT dildos, suggests lube inline
  const comboRec = getCartPairingRecommendation([{ id: 'strap-on-dildo-kit', title: 'Vibrating Harness Kit', category: 'bdsm' }]);
  assert.equal(comboRec.groupId, 'toy-lube');
  assert.equal(comboRec.collapsible, false);
  assert.deepEqual(comboRec.items.map((i) => i.id), ['kailin-water-lube']);

  // 3. Anal plug -> collapsible lube + douche bulb; adding lube keeps douche bulb available
  const plugRec = getCartPairingRecommendation([{ id: 'fluffy-bunny-tail-plugs', title: 'Bunny Tail Plug', category: 'toys' }]);
  assert.equal(plugRec.groupId, 'anal-care');
  assert.equal(plugRec.collapsible, true);
  assert.deepEqual(plugRec.items.map((i) => i.id), ['kailin-water-lube', 'hygiene-anal-douche']);

  const plugAfterLube = getCartPairingRecommendation([
    { id: 'fluffy-bunny-tail-plugs', title: 'Bunny Tail Plug', category: 'toys' },
    { id: 'kailin-water-lube', title: 'Pure Water-Based Lube', category: 'lubes' }
  ]);
  assert.deepEqual(plugAfterLube.items.map((i) => i.id), ['hygiene-anal-douche']);

  // 4. Lube only -> null (never suggest for lube)
  const lubeOnlyRec = getCartPairingRecommendation([{ id: 'kailin-water-lube', title: 'Pure Water-Based Lube', category: 'lubes' }]);
  assert.equal(lubeOnlyRec, null);

  // 5. Couples game -> collapsible Mini Wand + Lube; adding Mini Wand keeps Lube available
  const gameRec = getCartPairingRecommendation([{ id: 'sexual-position-cards', title: '52 Position Cards', category: 'games' }]);
  assert.equal(gameRec.groupId, 'game-night');
  assert.equal(gameRec.collapsible, true);
  assert.deepEqual(gameRec.items.map((i) => i.id), ['sceptre-wand', 'kailin-water-lube']);

  // 6. Lingerie -> adding Mini Wand keeps Bondage Kit AND Lube available until all are added
  const lingerieRec = getCartPairingRecommendation([{ id: 'zebra-set', title: 'Zebra Set', category: 'lingerie' }]);
  assert.equal(lingerieRec.groupId, 'lingerie-mood');
  assert.equal(lingerieRec.collapsible, true);
  assert.deepEqual(lingerieRec.items.map((i) => i.id), ['sceptre-wand', 'bdsm-kit-essentials']);

  const lingerieAfterWand = getCartPairingRecommendation([
    { id: 'zebra-set', title: 'Zebra Set', category: 'lingerie' },
    { id: 'sceptre-wand', title: 'The Mini Wand (Black)', category: 'toys' }
  ]);
  assert.deepEqual(lingerieAfterWand.items.map((i) => i.id), ['bdsm-kit-essentials', 'kailin-water-lube']);

  const lingerieAllAdded = getCartPairingRecommendation([
    { id: 'zebra-set', title: 'Zebra Set', category: 'lingerie' },
    { id: 'sceptre-wand', title: 'The Mini Wand (Black)', category: 'toys' },
    { id: 'bdsm-kit-essentials', title: 'Bondage Essentials Kit', category: 'bdsm' },
    { id: 'kailin-water-lube', title: 'Pure Water-Based Lube', category: 'lubes' }
  ]);
  assert.equal(lingerieAllAdded, null);
});

test('PDP and storefront include Save hearts, live search results, Abuja checkout guardrail, no-download lightbox, Cart Undo, Recently Viewed, and Blog reading progress', async () => {
  const res = createMockRes();
  await productPageHandler({
    method: 'GET',
    headers: { host: 'www.thetoysvirago.shop', 'x-forwarded-proto': 'https' },
    query: { id: 'rose-blossom' }
  }, res);
  assert.equal(res.statusCode, 200);
  const pdpHtml = String(res.body);
  assert.match(pdpHtml, /id="pdp-btn-wishlist"/);
  assert.match(pdpHtml, /id="pdp-lightbox"/);
  assert.match(pdpHtml, /id="pdp-lightbox-shield"/);
  assert.match(pdpHtml, /oncontextmenu="return false;"/);
  assert.equal(/download/i.test(pdpHtml.slice(pdpHtml.indexOf('id="pdp-lightbox"'), pdpHtml.indexOf('id="pdp-lightbox"') + 1200)), false, 'Lightbox must not expose any download control');
  assert.match(pdpHtml, /id="cart-undo-bar"/);
  assert.match(pdpHtml, /id="pdp-recently-viewed"/);

  const qvHtml = fs.readFileSync(new URL('../src/partials/quickview-modal.html', import.meta.url), 'utf8');
  const headerHtml = fs.readFileSync(new URL('../src/partials/header.html', import.meta.url), 'utf8');
  const coHtml = fs.readFileSync(new URL('../src/partials/checkout-modal.html', import.meta.url), 'utf8');
  const cartHtml = fs.readFileSync(new URL('../src/partials/cart-drawer.html', import.meta.url), 'utf8');
  const savedHtml = fs.readFileSync(new URL('../saved.html', import.meta.url), 'utf8');
  const blogHtml = fs.readFileSync(new URL('../blog.html', import.meta.url), 'utf8');

  assert.match(qvHtml, /id="qv-btn-wishlist"/);
  assert.match(headerHtml, /id="quick-search-results"/);
  assert.match(coHtml, /id="co-abuja-guardrail"/);
  assert.match(cartHtml, /id="cart-undo-bar"/);
  assert.match(savedHtml, /id="recently-viewed-section"/);
  assert.match(blogHtml, /id="blog-reading-progress"/);
});

test('Cart Undo restores removed items including quoted IDs (6"), merges duplicates, supports session fallback, and compiles cleanly in PDP inline scripts', async () => {
  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };

  // 1. Remove last item (with quote in cartId) and restore to empty cart with exact qty
  const now = 1_700_000_000_000;
  const quotedItem = { id: 'sculpted-dildo__6"', cartId: 'sculpted-dildo__6"', title: 'The Contour Shaft (6")', price: 15000, qty: 2 };
  const entry = createRemovedCartEntry(quotedItem, 0, now);
  persistRemovedCartEntry(mockStorage, entry);

  // Even if in-memory ref is cleared, session fallback recovers it before TTL expires
  const recovered = resolveRemovedCartEntry(null, mockStorage, now + 1000);
  assert.equal(recovered.item.cartId, 'sculpted-dildo__6"');
  const { cart: restoredEmpty, restored } = restoreRemovedCartItem([], recovered);
  assert.equal(restored, true);
  assert.equal(restoredEmpty.length, 1);
  assert.equal(restoredEmpty[0].qty, 2);
  assert.equal(restoredEmpty[0].cartId, 'sculpted-dildo__6"');

  // 2. Restore at original middle index
  const existingCart = [
    { id: 'item-a', cartId: 'item-a', title: 'Item A', price: 10000, qty: 1 },
    { id: 'item-c', cartId: 'item-c', title: 'Item C', price: 12000, qty: 1 }
  ];
  const midEntry = createRemovedCartEntry({ id: 'item-b', cartId: 'item-b', title: 'Item B', price: 15000, qty: 1 }, 1, now);
  const { cart: restoredMid } = restoreRemovedCartItem(existingCart, midEntry);
  assert.deepEqual(restoredMid.map((i) => i.id), ['item-a', 'item-b', 'item-c']);

  // 3. Re-adding same item before Undo merges qty instead of creating a duplicate row
  const { cart: mergedCart } = restoreRemovedCartItem(
    [{ id: 'sculpted-dildo__6"', cartId: 'sculpted-dildo__6"', title: 'The Contour Shaft (6")', price: 15000, qty: 1 }],
    entry
  );
  assert.equal(mergedCart.length, 1);
  assert.equal(mergedCart[0].qty, 3);

  // 4. Expired session fallback returns null and cleans up storage
  assert.equal(resolveRemovedCartEntry(null, mockStorage, now + CART_UNDO_TTL_MS + 50), null);
  assert.equal(mockStorage.getItem(CART_UNDO_STORAGE_KEY), null);
  clearPersistedRemovedCartEntry(mockStorage);

  // 5. Verify Cart Undo bar sits at the bottom of the drawer (after #drawer-footer), uses data-cart-action, and toasts do not intercept clicks
  const cartHtml = fs.readFileSync(new URL('../src/partials/cart-drawer.html', import.meta.url), 'utf8');
  const styleCss = fs.readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  const mainSrc = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok(cartHtml.indexOf('id="cart-undo-bar"') > cartHtml.indexOf('id="drawer-footer"'), 'cart-undo-bar must sit at the bottom after drawer-footer');
  assert.match(styleCss, /\.toast\s*\{[\s\S]*?pointer-events:\s*none\s*!important;/);
  assert.match(mainSrc, /data-cart-action="remove"/);
  assert.match(mainSrc, /closest\('#btn-cart-undo'\)/);

  // 6. Render a real PDP HTML page and compile EVERY inline <script> with vm.Script (catches any regex/template escaping syntax errors)
  const res = createMockRes();
  await productPageHandler({
    method: 'GET',
    headers: { host: 'www.thetoysvirago.shop', 'x-forwarded-proto': 'https' },
    query: { id: 'rose-blossom' }
  }, res);
  assert.equal(res.statusCode, 200);
  const pdpHtml = String(res.body);
  assert.ok(pdpHtml.indexOf('id="cart-undo-bar"') > pdpHtml.indexOf('id="drawer-footer"'), 'PDP cart-undo-bar must sit at the bottom after drawer-footer');
  assert.match(pdpHtml, /data-cart-action="remove"/);
  assert.match(pdpHtml, /closest\('#btn-cart-undo'\)/);

  const inlineScripts = [...pdpHtml.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .filter((m) => !/application\/ld\+json/i.test(m[0]));
  assert.ok(inlineScripts.length >= 1, 'Expected at least one inline script in PDP');
  for (const m of inlineScripts) {
    assert.doesNotThrow(() => new vm.Script(m[1]), 'PDP inline <script> must parse with zero syntax errors');
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import productPageHandler from '../api/product-page.js';
import { getCartPairingRecommendation } from '../src/modules/cartPairings.js';
import { inferProductCategory, getSimilarProducts } from '../src/modules/similarProducts.js';
import {
  CART_UNDO_STORAGE_KEY,
  CART_UNDO_TTL_MS,
  createRemovedCartEntry,
  persistRemovedCartEntry,
  clearPersistedRemovedCartEntry,
  resolveRemovedCartEntry,
  restoreRemovedCartItem
} from '../src/modules/cartUndo.js';
import {
  EMPTY_CART_BESTSELLERS,
  renderEmptyCartPicksHtml,
  getCartItemVariantOptions,
  switchCartItemVariant,
  buildWhatsAppShareUrl
} from '../src/modules/cartEnhancements.js';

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

  // 6. Lingerie -> pure lingerie gets "Pairs well with this look"; mixed bag (lingerie + toy) uses "Pairs well with this"
  const lingerieRec = getCartPairingRecommendation([{ id: 'zebra-set', title: 'Zebra Set', category: 'lingerie' }]);
  assert.equal(lingerieRec.groupId, 'lingerie-mood');
  assert.equal(lingerieRec.summaryTitle, 'Pairs well with this look');
  assert.equal(lingerieRec.collapsible, true);
  assert.deepEqual(lingerieRec.items.map((i) => i.id), ['sceptre-wand', 'bdsm-kit-essentials']);

  const lingerieAfterWand = getCartPairingRecommendation([
    { id: 'zebra-set', title: 'Zebra Set', category: 'lingerie' },
    { id: 'sceptre-wand', title: 'The Mini Wand (Black)', category: 'toys' }
  ]);
  assert.equal(lingerieAfterWand.summaryTitle, 'Pairs well with this');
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

test('Shop filters default collapsed, Policy modal sits above Checkout, Teal Mini is removed, eyebrows are removed, Saved page uses createStoreProductCard, and PDP suggestions match similar items', async () => {
  const indexHtml = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const productsHtml = fs.readFileSync(new URL('../products.html', import.meta.url), 'utf8');
  const blogHtml = fs.readFileSync(new URL('../blog.html', import.meta.url), 'utf8');
  const policiesHtml = fs.readFileSync(new URL('../src/partials/policies-modal.html', import.meta.url), 'utf8');
  const styleCss = fs.readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  const mainSrc = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const db = JSON.parse(fs.readFileSync(new URL('../scripts/products-db.json', import.meta.url), 'utf8'));

  // 1. Shop filters closed by default (Type, Colour, Price, In Stock, and Saved all inside collapsed dropdown group; Quick Look heart sits on left; unified 8px filter & button radii)
  assert.match(productsHtml, /class="toolbar-dropdown-group is-collapsed" id="toolbar-dropdown-group"/);
  const groupStart = productsHtml.indexOf('id="toolbar-dropdown-group"');
  const groupEnd = productsHtml.indexOf('id="search-meta-row"', groupStart);
  const collapsedGroupHtml = productsHtml.slice(groupStart, groupEnd);
  assert.match(collapsedGroupHtml, /id="btn-instock-toggle"/);
  assert.match(collapsedGroupHtml, /id="btn-saved-filter"/);
  assert.match(styleCss, /\.toolbar-dropdown-group\.is-collapsed\s*\{\s*display:\s*none\s*!important;/);
  assert.equal(/\.toolbar-dropdown-group\.is-collapsed\s*\{\s*display:\s*flex\s*!important;/.test(styleCss), false);
  assert.match(styleCss, /\.toolbar-btn\s*\{[\s\S]*?border-radius:\s*8px\s*!important;/);
  assert.match(styleCss, /\.qv-wishlist-heart\s*\{[\s\S]*?left:\s*12px\s*!important;[\s\S]*?right:\s*auto\s*!important;/);

  // Size Guide check: L = UK 12 - 14, XL = UK 14 - 16
  const qvModalHtml = fs.readFileSync(new URL('../src/partials/quickview-modal.html', import.meta.url), 'utf8');
  assert.match(qvModalHtml, /<strong>L<\/strong><\/span><span>UK 12 - 14<\/span>/);
  assert.match(qvModalHtml, /<strong>XL<\/strong><\/span><span>UK 14 - 16<\/span>/);

  // One Size / Free Size pills removed from front of product cards, and Quick Look gallery swipe wired without chevrons
  assert.equal(/class="size-pill"[^>]*>(One Size|Free Size)<\/button>/i.test(productsHtml), false, 'products.html cards must not render One Size / Free Size buttons');
  assert.match(mainSrc, /function isOneSizeOnlyList\(/);
  assert.match(mainSrc, /qvImgWrap\._qvStepMedia/);
  assert.equal(/qv-swipe-chevron|qv-gallery-prev|qv-gallery-next/i.test(qvModalHtml), false, 'Quick Look modal must not add gallery chevrons');

  // 2. Policy modal z-index strictly exceeds Checkout .modal-overlay (99995)
  const policyZMatch = styleCss.match(/#policy-modal\s*\{\s*z-index:\s*(\d+)\s*!important;/);
  assert.ok(policyZMatch && Number(policyZMatch[1]) > 99995, '#policy-modal z-index must be greater than 99995');

  // 3. Teal Mini deleted across catalog & returns 404 on PDP route
  assert.equal(/teal-mini/i.test(productsHtml), false, 'products.html must not contain teal-mini');
  assert.equal(Object.prototype.hasOwnProperty.call(db, 'teal-mini'), false, 'products-db.json must not contain teal-mini');
  const tealRes = createMockRes();
  await productPageHandler({
    method: 'GET',
    headers: { host: 'www.thetoysvirago.shop', 'x-forwarded-proto': 'https' },
    query: { id: 'teal-mini' }
  }, tealRes);
  assert.equal(tealRes.statusCode, 404);

  // 4. Eyebrows removed across site
  assert.equal(/SAVINGS &amp; STARTER KITS/.test(indexHtml), false);
  assert.equal(/>Editorial<\/span>/.test(indexHtml), false);
  assert.equal(/REGIONAL VAULT/.test(productsHtml), false);
  assert.equal(/class="blog-hero-tag"/.test(blogHtml), false);
  assert.equal(/class="policy-modal-eyebrow"/.test(policiesHtml), false);

  // 5. Saved Items page uses createStoreProductCard (never the broken createDynamicProductCard)
  assert.equal(/\bcreateDynamicProductCard\b/.test(mainSrc), false, 'main.js must not call undefined createDynamicProductCard');
  assert.match(mainSrc, /const card = createStoreProductCard\(prod, idx\);/);

  // 6. PDP suggestions return genuinely similar items (not global rose/wand fallback)
  const lingerieRes = createMockRes();
  await productPageHandler({
    method: 'GET',
    headers: { host: 'www.thetoysvirago.shop', 'x-forwarded-proto': 'https' },
    query: { id: 'zebra-set' }
  }, lingerieRes);
  assert.equal(lingerieRes.statusCode, 200);
  const lingerieHtml = String(lingerieRes.body);
  assert.equal(/class="pdp-related-eyebrow"/.test(lingerieHtml), false, 'PDP related section must not render eyebrow text');
  assert.equal(/class="policy-modal-eyebrow"/.test(lingerieHtml), false, 'PDP policy modal must not render eyebrow text');

  const relStart = lingerieHtml.indexOf('class="pdp-related-section"');
  const relEnd = lingerieHtml.indexOf('</section>', relStart);
  const relatedSection = lingerieHtml.slice(relStart, relEnd);
  const relatedIds = [...relatedSection.matchAll(/href="\/products\/([^"]+)"/g)].map((m) => decodeURIComponent(m[1]));
  assert.equal(relatedIds.length, 4, 'Expected 4 related products on lingerie PDP');
  for (const rid of relatedIds) {
    const rec = db[rid];
    assert.ok(rec, `Related ID ${rid} must exist`);
    assert.equal(inferProductCategory(rec, rid), 'lingerie', `Lingerie PDP should recommend lingerie, got "${rid}"`);
  }

  // Dildo PDP suggests other dildos
  const candidates = Object.entries(db)
    .map(([k, v]) => ({ ...v, id: k }))
    .filter((p) => p && p.title && p.inStock !== false);
  const { items: dildoSimilar } = getSimilarProducts(db['sculpted-dildo'], 'sculpted-dildo', candidates, { limit: 4 });
  assert.equal(dildoSimilar.length, 4);
  assert.ok(dildoSimilar.every((p) => /(dildo|shaft|prong|tentacle|thrust)/i.test(`${p.id} ${p.title}`)),
    `Expected dildo PDP to recommend dildos, got: ${dildoSimilar.map((p) => p.id).join(', ')}`);

  // BDSM PDP suggests other BDSM items
  const { items: bdsmSimilar } = getSimilarProducts(db['bdsm-kit-essentials'], 'bdsm-kit-essentials', candidates, { limit: 4 });
  assert.equal(bdsmSimilar.length, 4);
  assert.ok(bdsmSimilar.every((p) => inferProductCategory(p, p.id) === 'bdsm'),
    `Expected BDSM PDP to recommend BDSM pieces, got: ${bdsmSimilar.map((p) => p.id).join(', ')}`);
});

test('PDP inline script executes with zero runtime errors, Tap to Zoom opens no-download lightbox and toggles zoom', async () => {
  const res = createMockRes();
  await productPageHandler({
    method: 'GET',
    headers: { host: 'www.thetoysvirago.shop', 'x-forwarded-proto': 'https' },
    query: { id: 'rose-blossom' }
  }, res);
  assert.equal(res.statusCode, 200);
  const pdpHtml = String(res.body);

  // Confirm anti-download rules are present on both main image and lightbox
  assert.match(pdpHtml, /\.main-img-card img\s*\{[\s\S]*?pointer-events:\s*none\s*!important;/);
  assert.match(pdpHtml, /\.pdp-lightbox-img\s*\{[\s\S]*?pointer-events:\s*none\s*!important;/);
  assert.match(pdpHtml, /var product = \{"id":"rose-blossom"/);

  const inlineScripts = [...pdpHtml.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .filter((m) => !/application\/ld\+json/i.test(m[0]));
  const mainPdpScript = inlineScripts[inlineScripts.length - 1][1];

  // Minimal DOM mock to run the PDP script end-to-end and exercise Tap to Zoom
  const makeEl = (id, tag = 'div', attrs = {}) => {
    const listeners = {};
    const attrMap = new Map(Object.entries(attrs));
    const classes = new Set();
    const el = {
      id,
      tagName: tag.toUpperCase(),
      style: {},
      dataset: {},
      children: [],
      textContent: '',
      innerHTML: '',
      src: attrs.src || '',
      hidden: Boolean(attrs.hidden),
      classList: {
        add: (...cs) => cs.forEach((c) => classes.add(c)),
        remove: (...cs) => cs.forEach((c) => classes.delete(c)),
        toggle: (c, force) => {
          const on = force === undefined ? !classes.has(c) : Boolean(force);
          if (on) classes.add(c); else classes.delete(c);
          return on;
        },
        contains: (c) => classes.has(c)
      },
      getAttribute: (k) => (attrMap.has(k) ? attrMap.get(k) : null),
      setAttribute: (k, v) => { attrMap.set(k, String(v)); if (k === 'hidden') el.hidden = true; },
      removeAttribute: (k) => { attrMap.delete(k); if (k === 'hidden') el.hidden = false; },
      hasAttribute: (k) => attrMap.has(k),
      addEventListener: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); },
      dispatch: (ev, evtObj = {}) => {
        const e = { preventDefault() {}, stopPropagation() {}, target: el, clientX: 50, clientY: 50, ...evtObj };
        (listeners[ev] || []).forEach((fn) => fn(e));
      },
      querySelector: () => null,
      querySelectorAll: () => [],
      closest: () => null,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }),
      appendChild: (c) => { el.children.push(c); return c; },
      remove: () => {}
    };
    return el;
  };

  const els = {
    'main-image': makeEl('main-image', 'img', { src: 'https://www.thetoysvirago.shop/assets/product-rose.webp' }),
    'btn-pdp-zoom-open': makeEl('btn-pdp-zoom-open', 'button'),
    'pdp-lightbox': makeEl('pdp-lightbox', 'div', { hidden: '' }),
    'pdp-lightbox-img': makeEl('pdp-lightbox-img', 'img'),
    'pdp-lightbox-shield': makeEl('pdp-lightbox-shield', 'div'),
    'pdp-lightbox-counter': makeEl('pdp-lightbox-counter', 'span'),
    'pdp-lightbox-caption': makeEl('pdp-lightbox-caption', 'div'),
    'btn-pdp-lb-zoom': makeEl('btn-pdp-lb-zoom', 'button'),
    'btn-pdp-lb-close': makeEl('btn-pdp-lb-close', 'button'),
    'btn-pdp-lb-prev': makeEl('btn-pdp-lb-prev', 'button'),
    'btn-pdp-lb-next': makeEl('btn-pdp-lb-next', 'button'),
    'pdp-btn-wishlist': makeEl('pdp-btn-wishlist', 'button'),
    'nav-saved-count': makeEl('nav-saved-count', 'span'),
    'nav-saved-link': makeEl('nav-saved-link', 'a'),
    'pdp-recently-viewed': makeEl('pdp-recently-viewed', 'section', { hidden: '' }),
    'pdp-recently-viewed-grid': makeEl('pdp-recently-viewed-grid', 'div')
  };
  const mainImgCard = makeEl('main-img-card', 'div');
  const thumb1 = makeEl('t1', 'button', { 'data-gallery-src': 'https://www.thetoysvirago.shop/assets/product-rose.webp' });
  const thumb2 = makeEl('t2', 'button', { 'data-gallery-src': 'https://www.thetoysvirago.shop/assets/rose-pair-duo.webp' });

  const storageMap = new Map();
  const mockStorage = {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => storageMap.set(k, String(v)),
    removeItem: (k) => storageMap.delete(k)
  };
  const docEl = makeEl('html', 'html');
  const bodyEl = makeEl('body', 'body');
  const sandbox = {
    URL,
    console,
    setTimeout: () => 1,
    clearTimeout: () => {},
    localStorage: mockStorage,
    sessionStorage: mockStorage,
    navigator: { userAgent: 'node-test' },
    MutationObserver: class { observe() {} },
    IntersectionObserver: class { observe() {} },
    document: {
      documentElement: docEl,
      body: bodyEl,
      title: 'Rose',
      activeElement: null,
      getElementById: (id) => els[id] || null,
      querySelector: (sel) => (sel === '.main-img-card' ? mainImgCard : null),
      querySelectorAll: (sel) => (sel === '.thumb-btn' || sel === '[data-gallery-src]' ? [thumb1, thumb2] : []),
      createElement: (tag) => makeEl('', tag),
      addEventListener: () => {}
    },
    window: {
      location: { origin: 'https://www.thetoysvirago.shop', href: 'https://www.thetoysvirago.shop/products/rose-blossom', pathname: '/products/rose-blossom' },
      addEventListener: () => {},
      scrollTo: () => {},
      getComputedStyle: () => ({ display: 'none' })
    }
  };
  sandbox.window.document = sandbox.document;
  sandbox.window.localStorage = mockStorage;
  sandbox.window.sessionStorage = mockStorage;

  assert.doesNotThrow(() => vm.runInNewContext(mainPdpScript, sandbox), 'PDP script must run cleanly with zero ReferenceErrors');

  // Clicking "Tap to zoom" opens lightbox already zoomed and ready to inspect
  els['btn-pdp-zoom-open'].dispatch('click');
  assert.equal(els['pdp-lightbox'].hasAttribute('hidden'), false, 'Lightbox should open when Tap to zoom is clicked');
  assert.equal(els['pdp-lightbox'].style.display, 'flex');
  assert.equal(els['pdp-lightbox-counter'].textContent, '1 / 2');
  assert.equal(els['pdp-lightbox-img'].classList.contains('is-zoomed'), true, 'Tap to zoom should open directly into zoomed inspect mode');
  assert.equal(els['btn-pdp-lb-zoom'].textContent, 'Reset');

  // Dragging while zoomed pans the image smoothly via translate3d
  els['pdp-lightbox-shield'].dispatch('touchstart', { touches: [{ clientX: 100, clientY: 100 }] });
  els['pdp-lightbox-shield'].dispatch('touchmove', { touches: [{ clientX: 145, clientY: 70 }], cancelable: true });
  els['pdp-lightbox-shield'].dispatch('touchend', { changedTouches: [{ clientX: 145, clientY: 70 }] });
  assert.match(els['pdp-lightbox-img'].style.transform || '', /translate3d\(45px,\s*-30px,\s*0\)\s*scale\(2\.25\)/, 'Dragging while zoomed must pan the image');

  // Tapping shield (without dragging) resets zoom; tapping again zooms back in
  els['pdp-lightbox-shield'].dispatch('click'); // swallowed by drag flag
  assert.equal(els['pdp-lightbox-img'].classList.contains('is-zoomed'), true);
  els['pdp-lightbox-shield'].dispatch('click');
  assert.equal(els['pdp-lightbox-img'].classList.contains('is-zoomed'), false, 'Clean tap should reset zoom');
  els['pdp-lightbox-shield'].dispatch('click', { clientX: 80, clientY: 120 });
  assert.equal(els['pdp-lightbox-img'].classList.contains('is-zoomed'), true, 'Tapping again should zoom back in');

  // Closing lightbox hides it and resets zoom
  els['btn-pdp-lb-close'].dispatch('click');
  assert.equal(els['pdp-lightbox'].hasAttribute('hidden'), true);
  assert.equal(els['pdp-lightbox'].style.display, 'none');
  assert.equal(els['pdp-lightbox-img'].classList.contains('is-zoomed'), false);

  // Tapping the main product photo itself also opens lightbox immediately zoomed in (matching Quick View)
  mainImgCard.dispatch('click', { clientX: 90, clientY: 110 });
  assert.equal(els['pdp-lightbox'].hasAttribute('hidden'), false, 'Tapping main PDP photo should open lightbox');
  assert.equal(els['pdp-lightbox-img'].classList.contains('is-zoomed'), true, 'Tapping main PDP photo should open directly in zoomed inspect mode');
  els['btn-pdp-lb-close'].dispatch('click');

  // Confirm Quick Look modal also supports zoomed drag-to-inspect
  const mainSrc = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(mainSrc, /const clampQvPan =/);
  assert.match(mainSrc, /translate3d\(\$\{qvImgWrap\._qvZoomState\.panX\}px/);
});

test('8 UX upgrades: cartEnhancements module, blog bag + one-tap +Bag, empty-cart picks, Quick View slide dots & WhatsApp share, inline cart variant switcher, swipe-down dismiss, and Admin quick-filters', async () => {
  // 1. Empty Cart Bestseller Quick-Picks
  assert.equal(EMPTY_CART_BESTSELLERS.length, 3);
  const picksHtml = renderEmptyCartPicksHtml();
  assert.match(picksHtml, /data-empty-pick-idx="0"/);
  assert.match(picksHtml, /data-empty-pick-idx="2"/);
  assert.match(picksHtml, /border-radius:\s*8px\s*!important/);
  assert.equal(/\u2014|&mdash;|&#8212;/.test(picksHtml), false, 'Empty cart picks HTML must not contain em dashes');

  // 2. Inline Size / Variant Switcher logic
  const catalog = {
    'zebra-set': { id: 'zebra-set', title: 'Zebra Set', price: 25000, sizes: ['S', 'M', 'L', 'XL'], img: '/assets/z.webp' },
    'sculpted-dildo': {
      id: 'sculpted-dildo',
      title: 'The Contour Shaft',
      price: 15000,
      variants: [
        { name: '6"', price: 15000, img: '/assets/d6.webp' },
        { name: '7"', price: 18000, img: '/assets/d7.webp' },
        { name: '8"', price: 22000, img: '/assets/d8.webp' }
      ]
    },
    'one-size-slip': { id: 'one-size-slip', title: 'Mesh Slip', price: 16000, sizes: ['One Size'] },
    'rose-blossom': {
      id: 'rose-blossom',
      title: 'The Rose Sucker',
      price: 20000,
      variants: [{ name: 'Red' }, { name: 'Pink' }, { name: 'Black' }]
    }
  };

  const lingInfo = getCartItemVariantOptions(
    { id: 'zebra-set__Size_M', cartId: 'zebra-set__Size_M', baseId: 'zebra-set', title: 'Zebra Set (Size M)', size: 'M', finish: 'Size M', price: 25000, qty: 1 },
    catalog
  );
  assert.equal(lingInfo.isSize, true);
  assert.equal(lingInfo.activeLabel, 'M');
  assert.deepEqual(lingInfo.options.map((o) => o.label), ['S', 'M', 'L', 'XL']);

  const shaftInfo = getCartItemVariantOptions(
    { id: 'sculpted-dildo__6"', cartId: 'sculpted-dildo__6"', baseId: 'sculpted-dildo', title: 'The Contour Shaft (6")', finish: '6"', price: 15000, qty: 1 },
    catalog
  );
  assert.equal(shaftInfo.isSize, false);
  assert.equal(shaftInfo.activeLabel, '6"');
  assert.deepEqual(shaftInfo.options.map((o) => o.label), ['6"', '7"', '8"']);

  // Skips One Size and pure color-only swatches
  assert.equal(getCartItemVariantOptions({ id: 'one-size-slip', baseId: 'one-size-slip', title: 'Mesh Slip' }, catalog), null);
  assert.equal(getCartItemVariantOptions({ id: 'rose-blossom__Red', baseId: 'rose-blossom', title: 'The Rose Sucker (Red)' }, catalog), null);

  // Switching shaft variant updates price & cartId cleanly
  const sw1 = switchCartItemVariant(
    [{ id: 'sculpted-dildo__6"', cartId: 'sculpted-dildo__6"', baseId: 'sculpted-dildo', title: 'The Contour Shaft (6")', finish: '6"', price: 15000, qty: 1 }],
    'sculpted-dildo__6"',
    { label: '8"', price: 22000, img: '/assets/d8.webp' },
    false
  );
  assert.equal(sw1.changed, true);
  assert.equal(sw1.cart[0].cartId, 'sculpted-dildo__8"');
  assert.equal(sw1.cart[0].price, 22000);
  assert.equal(sw1.cart[0].title, 'The Contour Shaft (8")');

  // Switching into an already-present size merges qty cleanly
  const swMerge = switchCartItemVariant(
    [
      { id: 'zebra-set__Size_S', cartId: 'zebra-set__Size_S', baseId: 'zebra-set', title: 'Zebra Set (Size S)', size: 'S', finish: 'Size S', price: 25000, qty: 1 },
      { id: 'zebra-set__Size_L', cartId: 'zebra-set__Size_L', baseId: 'zebra-set', title: 'Zebra Set (Size L)', size: 'L', finish: 'Size L', price: 25000, qty: 2 }
    ],
    'zebra-set__Size_S',
    { label: 'L', price: 25000 },
    true
  );
  assert.equal(swMerge.changed, true);
  assert.equal(swMerge.merged, true);
  assert.equal(swMerge.cart.length, 1);
  assert.equal(swMerge.cart[0].qty, 3);

  // 3. Discreet WhatsApp Share URL (zero em dashes)
  const waUrl = buildWhatsAppShareUrl('The Rose Sucker', 'https://www.thetoysvirago.shop/products/rose-blossom');
  assert.match(waUrl, /^https:\/\/api\.whatsapp\.com\/send\?text=/);
  assert.equal(/\u2014|%E2%80%94/i.test(waUrl), false, 'WhatsApp share URL must not contain em dashes');

  // 4. Verify wiring across Blog, Quick View, Cart Drawer, Admin, and CSS
  const blogSrc = fs.readFileSync(new URL('../src/blog.js', import.meta.url), 'utf8');
  const qvHtml = fs.readFileSync(new URL('../src/partials/quickview-modal.html', import.meta.url), 'utf8');
  const cartHtml = fs.readFileSync(new URL('../src/partials/cart-drawer.html', import.meta.url), 'utf8');
  const mainSrc = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const adminHtml = fs.readFileSync(new URL('../admin.html', import.meta.url), 'utf8');
  const adminSrc = fs.readFileSync(new URL('../src/admin.js', import.meta.url), 'utf8');
  const styleCss = fs.readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');

  assert.match(blogSrc, /btn-cart-nav/);
  assert.match(blogSrc, /btn-blog-add-bag/);
  assert.match(blogSrc, /renderEmptyCartPicksHtml/);
  assert.match(blogSrc, /initCartDrawerSwipeDismiss/);

  assert.match(qvHtml, /id="qv-slide-dots"/);
  assert.match(qvHtml, /id="qv-btn-wa-share"/);
  assert.match(cartHtml, /id="drawer-drag-zone"/);
  assert.match(cartHtml, /class="drawer-drag-handle"/);
  assert.match(cartHtml, /class="drawer-scroll-body"/);
  assert.ok(cartHtml.indexOf('id="cart-lube-upsell"') < cartHtml.indexOf('id="drawer-footer"'), 'Cart suggestions must sit inside drawer-scroll-body before drawer-footer so they never block products');
  assert.match(mainSrc, /qv-slide-dots/);
  assert.match(mainSrc, /qv-btn-wa-share/);
  assert.match(mainSrc, /data-empty-pick-idx/);
  assert.match(mainSrc, /action === 'switch-variant'/);
  assert.match(mainSrc, /initCartDrawerSwipeDismiss/);

  assert.match(adminHtml, /id="inventory-quick-filters"/);
  assert.match(adminHtml, /data-quick="out-of-stock"/);
  assert.match(adminHtml, /data-quick="abuja"/);
  assert.match(adminSrc, /activeInventoryQuickFilter/);
  assert.match(adminSrc, /updateInventoryQuickFilterCounts/);

  assert.match(styleCss, /\.drawer-title\s*\{[^}]*color:\s*var\(--ink,\s*#0a0a10\)\s*!important;/);
  assert.match(styleCss, /\.cart-item-meta-row\s*\{/);
  assert.match(styleCss, /\.btn-dismiss-upsell\s*\{/);
  assert.match(mainSrc, /btn-dismiss-upsell/);
  assert.match(blogSrc, /btn-dismiss-upsell/);
  assert.match(styleCss, /\.drawer-drag-handle\s*\{/);
  assert.match(styleCss, /\.empty-cart-pick-row\s*\{[\s\S]*?border:\s*none\s*!important;/);
  assert.match(styleCss, /\.cart-variant-chip\s*\{[\s\S]*?border-radius:\s*8px\s*!important;/);
  assert.match(styleCss, /\.qv-slide-dot\s*\{/);

  // 5. Verify PDP HTML renders WhatsApp share, Copy Link, swipe-down drag handle, empty-cart picks, and inline variant switcher cleanly
  const res = createMockRes();
  await productPageHandler({
    method: 'GET',
    headers: { host: 'www.thetoysvirago.shop', 'x-forwarded-proto': 'https' },
    query: { id: 'zebra-set' }
  }, res);
  assert.equal(res.statusCode, 200);
  const pdpHtml = String(res.body);
  assert.match(pdpHtml, /id="pdp-btn-copy-link"/);
  assert.match(pdpHtml, /id="pdp-btn-wa-share"/);
  assert.match(pdpHtml, /https:\/\/api\.whatsapp\.com\/send\?text=/);
  assert.match(pdpHtml, /id="drawer-drag-zone"/);
  assert.match(pdpHtml, /class="drawer-drag-handle"/);
  assert.match(pdpHtml, /class="drawer-scroll-body"/);
  assert.ok(pdpHtml.indexOf('id="cart-lube-upsell"') < pdpHtml.indexOf('id="drawer-footer"'), 'PDP cart suggestions must sit in drawer-scroll-body before drawer-footer');
  assert.match(pdpHtml, /PDP_EMPTY_CART_BESTSELLERS/);
  assert.match(pdpHtml, /getPdpCartVariantOptions/);
  assert.equal(/\u2014|&mdash;|&#8212;/.test(pdpHtml), false, 'PDP HTML must remain completely free of em dashes');

  const inlineScripts = [...pdpHtml.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .filter((m) => !/application\/ld\+json/i.test(m[0]));
  for (const m of inlineScripts) {
    assert.doesNotThrow(() => new vm.Script(m[1]), 'Updated PDP inline <script> must parse cleanly');
  }
});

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
  assert.match(html, /Notify me when back in stock/);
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

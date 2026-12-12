import test from 'node:test';
import assert from 'node:assert/strict';
import blogPageHandler from '../api/blog-page.js';
import blogImageHandler from '../api/blog-image.js';
import sendConfirmationHandler from '../api/send-confirmation.js';

function createMockRes() {
  const headers = {};
  const res = {
    statusCode: 200,
    headers,
    body: null,
    redirectUrl: null,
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
    },
    redirect(code, url) {
      this.statusCode = code;
      this.redirectUrl = url;
      return this;
    },
    end() {
      return this;
    }
  };
  return res;
}

test('blog-page rejects non-GET methods with 405', async () => {
  const req = { method: 'POST', headers: { host: 'www.thetoysvirago.shop' }, query: { slug: 'first-time-using-toys-couples-interview' } };
  const res = createMockRes();
  await blogPageHandler(req, res);
  assert.equal(res.statusCode, 405);
});

test('blog-page renders published static article with OG metadata and embedded JSON', async () => {
  const req = {
    method: 'GET',
    headers: { host: 'www.thetoysvirago.shop', 'x-forwarded-proto': 'https' },
    query: { slug: 'first-time-using-toys-couples-interview' }
  };
  const res = createMockRes();
  await blogPageHandler(req, res);
  assert.equal(res.statusCode, 200);
  assert.ok(String(res.body).includes('id="initial-blog-article"'));
  assert.ok(String(res.body).includes('property="og:image" content="https://www.thetoysvirago.shop/blog-image/first-time-using-toys-couples-interview'));
});

test('blog-image redirects static asset path cleanly', async () => {
  const req = {
    method: 'GET',
    headers: { host: 'www.thetoysvirago.shop', 'x-forwarded-proto': 'https' },
    query: { slug: 'first-time-using-toys-couples-interview' }
  };
  const res = createMockRes();
  await blogImageHandler(req, res);
  assert.equal(res.statusCode, 302);
  assert.ok(String(res.redirectUrl).startsWith('https://www.thetoysvirago.shop/'));
});

test('send-confirmation rejects GET requests with 405', async () => {
  const req = { method: 'GET', headers: {} };
  const res = createMockRes();
  await sendConfirmationHandler(req, res);
  assert.equal(res.statusCode, 405);
});

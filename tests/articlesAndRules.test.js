import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOG_ARTICLES } from '../src/data/articles.js';

test('all articles have unique slugs and required metadata', () => {
  const seen = new Set();
  for (const art of BLOG_ARTICLES) {
    assert.ok(art.slug && art.slug.trim(), 'Article must have a slug');
    assert.ok(!seen.has(art.slug), `Duplicate slug: ${art.slug}`);
    seen.add(art.slug);
    assert.ok(art.title && art.title.trim(), `Missing title for ${art.slug}`);
    assert.ok(art.excerpt && art.excerpt.trim(), `Missing excerpt for ${art.slug}`);
    assert.ok(art.content && art.content.trim(), `Missing content for ${art.slug}`);
  }
});

test('no article contains forbidden em dashes', () => {
  const forbidden = /\u2014|&mdash;|&#8212;/;
  for (const art of BLOG_ARTICLES) {
    for (const field of ['title', 'seoTitle', 'metaDesc', 'excerpt', 'content']) {
      const val = String(art[field] || '');
      assert.equal(
        forbidden.test(val),
        false,
        `Em dash found in ${art.slug}.${field}`
      );
    }
  }
});

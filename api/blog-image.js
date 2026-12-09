import { BLOG_ARTICLES } from '../src/data/articles.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY, getRequestOrigin } from '../src/productApi.js';

function firstQueryValue(value) {
  if (Array.isArray(value)) return value[0] || '';
  return value || '';
}

function parseDataUrl(dataUrl) {
  const match = String(dataUrl || '').match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/s);
  if (!match) return null;
  return {
    contentType: match[1],
    buffer: Buffer.from(match[2], 'base64')
  };
}

async function fetchSupabaseArticleHero(slug) {
  if (!slug) return null;
  const url = `${SUPABASE_URL}/rest/v1/articles?slug=eq.${encodeURIComponent(slug)}&select=slug,hero_img,published&limit=1`;
  const response = await fetch(url, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`
    }
  });
  if (!response.ok) return null;
  const rows = await response.json();
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row || row.published === false) return null;
  return row.hero_img || null;
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).send('Method Not Allowed');
  }

  const origin = getRequestOrigin(req);
  const rawSlug = String(firstQueryValue(req.query && req.query.slug)).trim();
  const slug = rawSlug.replace(/\.html$/i, '');

  let heroImg = null;
  try {
    heroImg = await fetchSupabaseArticleHero(slug);
  } catch (err) {
    console.warn('Blog image Supabase lookup failed:', err);
  }

  if (!heroImg) {
    const fallback = BLOG_ARTICLES.find((a) => a && a.slug === slug && a.published !== false);
    if (fallback) heroImg = fallback.heroImg;
  }

  if (!heroImg) {
    heroImg = '/assets/blog/hero-journal-bg.webp';
  }

  if (String(heroImg).startsWith('data:image/')) {
    const parsed = parseDataUrl(heroImg);
    if (parsed) {
      res.setHeader('Content-Type', parsed.contentType);
      res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400');
      return res.status(200).send(parsed.buffer);
    }
  }

  const targetUrl = String(heroImg).startsWith('http')
    ? heroImg
    : `${origin}${String(heroImg).startsWith('/') ? heroImg : `/${heroImg}`}`;

  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600');
  return res.redirect(302, targetUrl);
}

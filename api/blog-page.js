import fs from 'fs';
import path from 'path';
import { BLOG_ARTICLES } from '../src/data/articles.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY, getRequestOrigin } from '../src/productApi.js';

function firstQueryValue(value) {
  if (Array.isArray(value)) return value[0] || '';
  return value || '';
}

function escapeAttr(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function fetchPublishedArticle(slug) {
  if (!slug) return null;
  try {
    const url = `${SUPABASE_URL}/rest/v1/articles?slug=eq.${encodeURIComponent(slug)}&select=slug,title,category,read_time,date,author,hero_img,img_alt,excerpt,content,seo_title,meta_desc,search_phrase,related_products,published,updated_at&limit=1`;
    const response = await fetch(url, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    if (response.ok) {
      const rows = await response.json();
      const row = Array.isArray(rows) ? rows[0] : null;
      if (row) {
        if (row.published === false) return null;
        return {
          slug: row.slug,
          title: row.title,
          category: row.category || 'Guides',
          readTime: row.read_time || '5 min read',
          date: row.date || '',
          author: row.author || 'The Pleasure Journal',
          heroImg: row.hero_img || '/assets/hero-collection.webp',
          imgAlt: row.img_alt || row.title,
          excerpt: row.excerpt || '',
          content: row.content || '',
          seoTitle: row.seo_title || row.title,
          metaDesc: row.meta_desc || row.excerpt || '',
          searchPhrase: row.search_phrase || '',
          relatedProducts: Array.isArray(row.related_products) ? row.related_products : [],
          isCustom: true,
          published: true,
          updatedAt: row.updated_at || ''
        };
      }
    }
  } catch (err) {
    console.warn('Blog page Supabase lookup failed:', err);
  }

  const staticArt = BLOG_ARTICLES.find((a) => a && a.slug === slug && a.published !== false);
  return staticArt || null;
}

async function loadBaseBlogHtml(origin) {
  const candidates = [
    path.resolve(process.cwd(), 'dist', 'blog.html'),
    path.resolve(process.cwd(), 'blog.html')
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return fs.readFileSync(candidate, 'utf8');
    }
  }
  const resp = await fetch(`${origin}/blog.html`);
  if (resp.ok) {
    return await resp.text();
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).send('Method Not Allowed');
  }

  const origin = getRequestOrigin(req);
  const rawSlug = String(firstQueryValue(req.query && req.query.slug)).trim();
  const slug = rawSlug.replace(/\.html$/i, '');

  if (!slug) {
    return res.redirect(302, `${origin}/blog`);
  }

  const article = await fetchPublishedArticle(slug);
  if (!article) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=60');
    return res.status(404).send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Article Not Found | TheToysVirago</title></head><body style="margin:0;background:#0a0a0c;color:#f8fafc;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center;padding:24px;"><div><h1 style="font-size:1.5rem;margin-bottom:8px;">This story could not be found</h1><p style="color:#94a3b8;margin-bottom:20px;">It may have been moved back to drafts or removed.</p><a href="/blog" style="display:inline-block;padding:10px 20px;background:#e11d48;color:#fff;text-decoration:none;border-radius:8px;font-weight:600;">Back to The Pleasure Journal</a></div></body></html>`);
  }

  let html = await loadBaseBlogHtml(origin);
  if (!html) {
    return res.redirect(302, `${origin}/blog?post=${encodeURIComponent(slug)}`);
  }

  const pageUrl = `${origin}/blog/${encodeURIComponent(slug)}`;
  const versionParam = article.updatedAt ? `?v=${encodeURIComponent(article.updatedAt)}` : '';
  const imgUrl = `${origin}/blog-image/${encodeURIComponent(slug)}${versionParam}`;
  const cleanTitle = escapeAttr(String(article.title || '').replace(/[\u2018\u2019]/g, "'"));
  const rawSeoTitle = escapeAttr((article.seoTitle || `${article.title} · The Pleasure Journal`).replace(/[\u2018\u2019]/g, "'"));
  const seoTitle = rawSeoTitle.replace(/\s*\|\s*TheToysVirago$/i, '');
  const fullTitle = `${seoTitle} | TheToysVirago`;
  const cleanDesc = escapeAttr(String(article.metaDesc || article.excerpt || '').replace(/[\u2018\u2019]/g, "'"));
  const imgAlt = escapeAttr(article.imgAlt || article.title || 'TheToysVirago Pleasure Journal');

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${fullTitle}</title>`);
  html = html.replace(
    /<meta name="description" content="[\s\S]*?" \/>/,
    `<meta name="description" content="${cleanDesc}" />`
  );
  html = html.replace(
    /<link rel="canonical" href="[\s\S]*?" \/>/,
    `<link rel="canonical" href="${pageUrl}" />`
  );
  html = html.replace(
    /<meta property="og:type" content="[\s\S]*?" \/>/,
    `<meta property="og:type" content="article" />`
  );
  html = html.replace(
    /<meta property="og:url" content="[\s\S]*?" \/>/,
    `<meta property="og:url" content="${pageUrl}" />`
  );
  html = html.replace(
    /<meta property="og:title" content="[\s\S]*?" \/>/,
    `<meta property="og:title" content="${seoTitle}" />`
  );
  html = html.replace(
    /<meta property="og:description" content="[\s\S]*?" \/>/,
    `<meta property="og:description" content="${cleanDesc}" />`
  );
  html = html.replace(
    /<meta property="og:image" content="[\s\S]*?" \/>/,
    `<meta property="og:image" content="${imgUrl}" />\n  <meta property="og:image:alt" content="${imgAlt}" />`
  );
  html = html.replace(
    /<meta name="twitter:title" content="[\s\S]*?" \/>/,
    `<meta name="twitter:title" content="${seoTitle}" />`
  );
  html = html.replace(
    /<meta name="twitter:description" content="[\s\S]*?" \/>/,
    `<meta name="twitter:description" content="${cleanDesc}" />`
  );
  html = html.replace(
    /<meta name="twitter:image" content="[\s\S]*?" \/>/,
    `<meta name="twitter:image" content="${imgUrl}" />\n  <meta name="twitter:image:alt" content="${imgAlt}" />`
  );

  // Embed full article payload so client renders immediately with zero loading/error flash
  const safeJson = JSON.stringify(article).replace(/<\//g, '<\\/');
  html = html.replace(
    '</head>',
    `  <script id="initial-blog-article" type="application/json">${safeJson}</script>\n</head>`
  );

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400');
  res.setHeader('X-Robots-Tag', 'index, follow');
  return res.status(200).send(html);
}

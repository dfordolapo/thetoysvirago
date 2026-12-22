import fs from 'node:fs';
import { renderProductPage, renderProductNotFoundPage } from '../src/productPageTemplate.js';
import { fetchSupabaseProduct, getRequestOrigin } from '../src/productApi.js';
import { buildImageList } from '../src/productMedia.js';

let _staticProductsDb = null;
function getStaticProductsDb() {
  if (_staticProductsDb !== null) return _staticProductsDb;
  try {
    const raw = fs.readFileSync(new URL('../scripts/products-db.json', import.meta.url), 'utf8');
    _staticProductsDb = JSON.parse(raw);
  } catch (err) {
    console.warn('Could not load static products fallback DB:', err && err.message);
    _staticProductsDb = {};
  }
  return _staticProductsDb;
}

function firstQueryValue(value) {
  if (Array.isArray(value)) return value[0] || '';
  return value || '';
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).send('Method Not Allowed');
  }

  const origin = getRequestOrigin(req);
  const rawId = String(firstQueryValue(req.query && req.query.id)).trim();
  const id = rawId.replace(/\.html$/i, '');

  if (!id) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return res.status(404).send(renderProductNotFoundPage(origin));
  }

  let product = null;
  let isFromSupabase = false;
  try {
    const remote = await fetchSupabaseProduct(id);
    if (remote && remote.__deleted) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
      return res.status(404).send(renderProductNotFoundPage(origin));
    }
    if (remote) {
      product = remote;
      isFromSupabase = true;
    }
  } catch (error) {
    console.error('Product page lookup failed:', error);
  }

  // Fall back to hardcoded catalog if this product has not been edited in Supabase yet
  if (!product) {
    const staticDb = getStaticProductsDb();
    const fallbackProduct = staticDb && staticDb[id];
    if (fallbackProduct && fallbackProduct.title) {
      product = { ...fallbackProduct, id };
    }
  }

  if (!product) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    return res.status(404).send(renderProductNotFoundPage(origin));
  }

  let imageUrls = [];
  if (isFromSupabase) {
    // Index 0 is always the primary image (falls back to the legacy `image`
    // column); other indexes are image entries from the raw `media` array.
    const imageIndexes = [0];
    const mediaMeta = Array.isArray(product.mediaMeta) ? product.mediaMeta : [];
    mediaMeta.forEach((item) => {
      if (item.index > 0 && item.type === 'image') imageIndexes.push(item.index);
    });
    const version = String(product.updated_at || '').trim();
    imageUrls = imageIndexes.map((index) => {
      const params = [];
      if (index > 0) params.push(`i=${index}`);
      if (version) params.push(`v=${encodeURIComponent(version)}`);
      const query = params.length ? `?${params.join('&')}` : '';
      return `${origin}/product-image/${encodeURIComponent(id)}${query}`;
    });
  } else {
    imageUrls = buildImageList(product)
      .filter((src) => typeof src === 'string' && src.trim() && !src.startsWith('data:'))
      .map((src) => (/^https?:\/\//i.test(src) ? src : `${origin}${src.startsWith('/') ? '' : '/'}${src}`));
  }

  const EXCLUDED_RELATED = new Set([
    id,
    'product-rose',
    'crystal-glass-plugs',
    'crystal-glass-bubble-plugs',
    'crystal-dual-dildo',
    'couples-card-vault',
    'sweet-hammer-vibe',
    'escapade-expert-dildo',
    'dual-rose-stem-vibe',
    'motorized-dual-cock-ring',
    'noir-chantilly-teddy',
    'scarlet-silk-chemise',
    'heart-print-chemise-3267'
  ]);
  const staticDb = getStaticProductsDb();
  const targetCat = String(product.category || '').toLowerCase();
  const normalizeRelatedBadge = (raw) => {
    const up = String(raw || '').replace(/\s+/g, ' ').trim().toUpperCase();
    if (!up) return '';
    if (up.includes('PRE-ORDER') || up.includes('PREORDER')) return 'PRE-ORDER';
    if (up.includes('ABUJA')) return up.includes('ONLY') ? 'ABUJA ONLY' : 'ABUJA EXCLUSIVE';
    if (up === 'BESTSELLER' || up === 'BEST SELLER') return 'BESTSELLER';
    return '';
  };
  const isStandaloneStrapOnProduct = (prod, prodId) => {
    const pid = String(prodId || prod?.id || '').toLowerCase();
    const title = String(prod?.title || '').toLowerCase();
    const hay = `${pid} ${title}`;
    if (pid === 'strap-on-vegan-harness' || pid === 'strap-on-harness-briefs') return true;
    if (/(kit|combo|dildo|shaft|vibrating|bed|shibari|bondage|hemp|restraint)/.test(hay)) return false;
    return /(strap[\s-]?on|harness[\s-]?briefs|o-ring\s*harness)/.test(hay);
  };

  const allCandidates = Object.entries(staticDb || {})
    .map(([k, v]) => (v && typeof v === 'object' ? { ...v, id: String(v.id || k) } : null))
    .filter((p) => p && p.title && p.id && !EXCLUDED_RELATED.has(p.id) && p.inStock !== false && p.in_stock !== false);

  const isStandaloneStrap = isStandaloneStrapOnProduct(product, id);
  const isAbujaProduct = Boolean(product.region === 'abuja' || product.isAbuja === true || product.is_abuja === true || /abuja/i.test(product.badge || '') || id === 'strap-on-harness-briefs');
  const dildoPriorityIds = isAbujaProduct
    ? ['fantasy-tentacle-dildo', 'neon-pink-remote-dildo', 'sculpted-dildo', 'spiral-swirl-dildo', 'thrusting-dildo', 'expansion-remote-dildo']
    : ['sculpted-dildo', 'spiral-swirl-dildo', 'thrusting-dildo', 'expansion-remote-dildo', 'dual-prong-dildo'];
  const compatibleDildos = dildoPriorityIds
    .map((did) => allCandidates.find((p) => p.id === did))
    .filter(Boolean);

  const sameCategory = allCandidates.filter((p) => {
    const hay = `${p.category || ''} ${p.badge || ''} ${p.title || ''}`.toLowerCase();
    return targetCat && hay.includes(targetCat);
  });
  const bestsellersFirst = ['rose-blossom', 'sceptre-wand', 'pulsating-rose', 'bdsm-kit-essentials', 'kailin-water-lube', 'sucking-rabbit']
    .map((bid) => allCandidates.find((p) => p.id === bid))
    .filter(Boolean);
  const relatedMap = new Map();
  const sourcePool = isStandaloneStrap
    ? [...compatibleDildos, ...bestsellersFirst, ...allCandidates]
    : [...sameCategory, ...bestsellersFirst, ...allCandidates];
  sourcePool.forEach((p) => {
    if (relatedMap.size < 4 && !relatedMap.has(p.id)) {
      const imgList = buildImageList(p).filter((s) => typeof s === 'string' && !s.startsWith('data:'));
      relatedMap.set(p.id, {
        id: p.id,
        title: p.title,
        price: Number(p.price) || 0,
        badge: normalizeRelatedBadge(p.badge),
        img: imgList[0] || p.img || '/assets/product-rose.webp'
      });
    }
  });
  const relatedProducts = Array.from(relatedMap.values());

  const html = renderProductPage(product, {
    siteUrl: origin,
    pageUrl: `${origin}/products/${encodeURIComponent(id)}`,
    imageUrls,
    relatedProducts,
    relatedEyebrow: isStandaloneStrap ? 'Complete Your Strap-On' : 'Curated For You',
    relatedTitle: isStandaloneStrap ? 'Pair With a Compatible Dildo' : 'You May Also Like',
    relatedAllHref: isStandaloneStrap ? '/products.html?type=dildo' : '/products.html',
    relatedAllLabel: isStandaloneStrap ? 'Browse All Dildos' : 'View All'
  });

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400');
  res.setHeader('X-Robots-Tag', 'index, follow');
  return res.status(200).send(html);
}

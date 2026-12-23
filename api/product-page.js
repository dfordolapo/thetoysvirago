import fs from 'node:fs';
import { renderProductPage, renderProductNotFoundPage } from '../src/productPageTemplate.js';
import { fetchSupabaseProduct, fetchSupabaseRelatedCatalog, getRequestOrigin } from '../src/productApi.js';
import { buildImageList } from '../src/productMedia.js';
import { getSimilarProducts } from '../src/modules/similarProducts.js';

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

let _baseCatalogMetaById = null;
function getBaseCatalogMetaById() {
  if (_baseCatalogMetaById !== null) return _baseCatalogMetaById;
  _baseCatalogMetaById = {};
  try {
    const raw = fs.readFileSync(new URL('../public/base-catalog-data.json', import.meta.url), 'utf8');
    const list = JSON.parse(raw);
    if (Array.isArray(list)) {
      list.forEach((item) => {
        if (item && item.id) _baseCatalogMetaById[String(item.id)] = item;
      });
    }
  } catch (_) {}
  return _baseCatalogMetaById;
}

const PURGED_PRODUCT_IDS = new Set([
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
  'heart-print-chemise-3267',
  'teal-mini'
]);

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

  if (!id || PURGED_PRODUCT_IDS.has(id.toLowerCase())) {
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

  const EXCLUDED_RELATED = new Set([id, ...PURGED_PRODUCT_IDS]);
  const staticDb = getStaticProductsDb();
  const baseMetaById = getBaseCatalogMetaById();
  const normalizeRelatedBadge = (raw) => {
    const up = String(raw || '').replace(/\s+/g, ' ').trim().toUpperCase();
    if (!up) return '';
    if (up.includes('PRE-ORDER') || up.includes('PREORDER')) return 'PRE-ORDER';
    if (up.includes('ABUJA')) return up.includes('ONLY') ? 'ABUJA ONLY' : 'ABUJA EXCLUSIVE';
    if (up === 'BESTSELLER' || up === 'BEST SELLER') return 'BESTSELLER';
    return '';
  };

  // Enrich target product with category metadata from base-catalog-data.json if absent
  const targetBaseMeta = baseMetaById[id] || {};
  const enrichedTarget = {
    ...targetBaseMeta,
    ...product,
    id,
    category: product.category || targetBaseMeta.category || ''
  };

  // Build unified candidate pool (hardcoded catalog enriched with category + live Supabase products)
  const candidateMap = new Map();
  Object.entries(staticDb || {}).forEach(([k, v]) => {
    if (!v || typeof v !== 'object' || !v.title) return;
    const pid = String(v.id || k);
    if (EXCLUDED_RELATED.has(pid)) return;
    const meta = baseMetaById[pid] || {};
    const merged = {
      ...meta,
      ...v,
      id: pid,
      category: v.category || meta.category || ''
    };
    if (merged.inStock === false || merged.in_stock === false) return;
    const imgList = buildImageList(merged).filter((s) => typeof s === 'string' && !s.startsWith('data:'));
    candidateMap.set(pid, {
      ...merged,
      _resolvedImg: imgList[0] || merged.img || '/assets/product-rose.webp'
    });
  });

  // Merge lightweight live Supabase products so newly uploaded products & live stock states are reflected
  const remoteRows = await fetchSupabaseRelatedCatalog(1200);
  remoteRows.forEach((row) => {
    if (!row || !row.id) return;
    const pid = String(row.id);
    if (row.badge === '__DELETED__' || row.region === 'deleted' || row.badge === '__CONFIG__' || row.in_stock === false) {
      candidateMap.delete(pid);
      return;
    }
    if (EXCLUDED_RELATED.has(pid) || !row.title) return;
    const existing = candidateMap.get(pid) || {};
    const ver = String(row.updated_at || '').trim();
    const remoteImg = `${origin}/product-image/${encodeURIComponent(pid)}${ver ? `?v=${encodeURIComponent(ver)}` : ''}`;
    candidateMap.set(pid, {
      ...existing,
      ...row,
      id: pid,
      category: row.category || existing.category || '',
      _resolvedImg: existing._resolvedImg || remoteImg
    });
  });

  const allCandidates = Array.from(candidateMap.values());
  const { items: matchedSimilar, isStandaloneStrap, targetCategory } = getSimilarProducts(
    enrichedTarget,
    id,
    allCandidates,
    { limit: 4 }
  );

  const relatedProducts = matchedSimilar.map((p) => ({
    id: p.id,
    title: p.title,
    price: Number(p.price) || 0,
    badge: normalizeRelatedBadge(p.badge),
    img: p._resolvedImg || p.img || '/assets/product-rose.webp'
  }));

  const categoryHrefMap = {
    lingerie: '/products.html?category=lingerie',
    toys: '/products.html?category=toys',
    bdsm: '/products.html?category=bdsm',
    lubes: '/products.html?category=lubes',
    games: '/products.html?category=games'
  };

  const html = renderProductPage(product, {
    siteUrl: origin,
    pageUrl: `${origin}/products/${encodeURIComponent(id)}`,
    imageUrls,
    relatedProducts,
    relatedTitle: isStandaloneStrap ? 'Pair With a Compatible Dildo' : 'You May Also Like',
    relatedAllHref: isStandaloneStrap ? '/products.html?type=dildo' : (categoryHrefMap[targetCategory] || '/products.html'),
    relatedAllLabel: isStandaloneStrap ? 'Browse All Dildos' : 'View All'
  });

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400');
  res.setHeader('X-Robots-Tag', 'index, follow');
  return res.status(200).send(html);
}

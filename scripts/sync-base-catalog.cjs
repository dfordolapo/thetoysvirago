const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const dbPath = path.join(rootDir, 'scripts', 'products-db.json');
const outPath = path.join(rootDir, 'public', 'base-catalog-data.json');

const EXCLUDED_IDS = new Set([
  'product-rose', // alias for rose-blossom
  'sweet-hammer-vibe',
  'escapade-expert-dildo',
  'dual-rose-stem-vibe',
  'motorized-dual-cock-ring',
  'crystal-dual-dildo',
  'crystal-glass-bubble-plugs',
  'crystal-glass-plugs',
  'noir-chantilly-teddy',
  'scarlet-silk-chemise',
  'couples-card-vault',
  'heart-print-chemise-3267'
]);

const HARDCODED_ABUJA_IDS = new Set([
  'twist-nipple-suckers', 'silicone-bone-gag', 'fantasy-tentacle-dildo',
  'naughty-wooden-blocks', 'kailin-fruitastic-lube', 'interchangeable-vault-4in1',
  'two-fingers-thrusting-vibe', 'neon-pink-remote-dildo', 'strap-on-harness-briefs',
  'siren-app', 'fragrant-massage-oil', 'boss-man-tonic', 'rhino-choco-vip',
  'hygiene-anal-douche', 'triple-threat-remote-rabbit', 'jump-o-curved-vibe'
]);

function normalizeCategory(rawCat, prod) {
  const c = String(rawCat || '').toLowerCase().trim();
  if (c === 'lingerie') return 'lingerie';
  if (c === 'bdsm') return 'bdsm';
  if (c === 'games') return 'games';
  if (c === 'lubes' || c === 'wellness') return 'lubes';
  if (c === 'toys') return 'toys';
  const hay = `${prod.id || ''} ${prod.title || ''} ${prod.badge || ''} ${prod.desc || ''}`.toLowerCase();
  if (/(lingerie|corset|chemise|teddy|bodystocking|slip|gown|romper|stockings|pasties|babydoll|mini|coord|halter|bodysuit|set)/.test(hay) && !/(bdsm|hogtie|cuff|bondage|plug|rose|vibe|dildo|wand|lube)/.test(hay)) {
    return 'lingerie';
  }
  if (/(bdsm|bondage|hogtie|cuff|whip|flogger|gag|paddle|restraint|nipple)/.test(hay)) return 'bdsm';
  if (/(lube|lubricant|oil|tonic|tincture|choco|douche|glide|massage)/.test(hay)) return 'lubes';
  if (/(game|card|block|dice|truth|dare)/.test(hay)) return 'games';
  return 'toys';
}

function preferWebpAsset(src) {
  if (typeof src !== 'string' || !src.startsWith('/assets/')) return src;
  if (/\.(jpg|jpeg|png)$/i.test(src)) {
    const webpSrc = src.replace(/\.(jpg|jpeg|png)$/i, '.webp');
    if (fs.existsSync(path.join(rootDir, 'public', webpSrc))) {
      return webpSrc;
    }
  }
  return src;
}

function extractHtmlMeta() {
  const meta = new Map();
  const files = ['index.html', 'products.html'];
  for (const rel of files) {
    const fp = path.join(rootDir, rel);
    if (!fs.existsSync(fp)) continue;
    const html = fs.readFileSync(fp, 'utf8');
    const cardRegex = /<article[^>]*class="[^"]*product-card[^"]*"[^>]*>[\s\S]*?<\/article>/g;
    for (const m of html.matchAll(cardRegex)) {
      const cardHtml = m[0];
      const openTag = cardHtml.slice(0, cardHtml.indexOf('>') + 1);
      const id = openTag.match(/data-id="([^"]+)"/)?.[1];
      if (!id) continue;
      const category = openTag.match(/data-category="([^"]+)"/)?.[1] || '';
      const region = openTag.match(/data-region="([^"]+)"/)?.[1] || '';
      const img = cardHtml.match(/<img[^>]*class="[^"]*product-img[^"]*"[^>]*src="([^"]+)"/)?.[1] || '';
      const badge = cardHtml.match(/<span[^>]*class="[^"]*product-badge[^"]*"[^>]*>([^<]+)<\/span>/)?.[1]?.trim() || '';
      const existing = meta.get(id) || {};
      meta.set(id, {
        category: existing.category || category,
        region: existing.region || region,
        img: existing.img || img,
        badge: existing.badge || badge,
        isBestseller: existing.isBestseller || rel === 'index.html'
      });
    }
  }
  return meta;
}

function syncBaseCatalog() {
  const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  const htmlMeta = extractHtmlMeta();
  const items = [];

  for (const [key, raw] of Object.entries(db)) {
    if (!raw || typeof raw !== 'object' || !raw.title) continue;
    const id = String(raw.id || key).trim();
    if (!id || EXCLUDED_IDS.has(id)) continue;

    const hm = htmlMeta.get(id) || {};
    const category = normalizeCategory(raw.category || hm.category, raw);
    const isAbuja = Boolean(
      HARDCODED_ABUJA_IDS.has(id) ||
      hm.region === 'abuja' ||
      raw.region === 'abuja' ||
      raw.isAbuja === true ||
      /abuja/i.test(raw.badge || '')
    );
    const img = preferWebpAsset(raw.img || hm.img || '/assets/product-rose.webp');
    const media = Array.isArray(raw.media) && raw.media.length > 0
      ? raw.media.map(m => ({
          type: m.type || 'image',
          src: preferWebpAsset(m.src || img),
          label: m.label || raw.title
        }))
      : [{ type: 'image', src: img, label: raw.title }];

    const variants = Array.isArray(raw.variants)
      ? raw.variants.map(v => ({
          ...v,
          img: v.img ? preferWebpAsset(v.img) : img
        }))
      : [];

    items.push({
      id,
      title: raw.title,
      category,
      sku: `${category.toUpperCase()} · ${id.slice(0, 4)}`,
      badge: raw.badge || hm.badge || (isAbuja ? 'ABUJA EXCLUSIVE' : ''),
      tagline: raw.tagline || raw.pun || '',
      region: isAbuja ? 'abuja' : 'all',
      isAbuja,
      isBestseller: Boolean(hm.isBestseller),
      price: Number(raw.price) || 0,
      originalPrice: raw.originalPrice ? Number(raw.originalPrice) : null,
      priceStr: raw.priceStr || `₦${Number(raw.price || 0).toLocaleString()}`,
      img,
      desc: raw.desc || '',
      specs: Array.isArray(raw.specs) ? raw.specs : [],
      variants,
      sizes: Array.isArray(raw.sizes) ? raw.sizes : (category === 'lingerie' ? ['S', 'M', 'L'] : []),
      media,
      material: raw.material || '',
      acoustics: raw.acoustics || '',
      inStock: raw.inStock !== false
    });
  }

  // Sort bestsellers first so they are immediately easy to find in Admin
  items.sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller));

  fs.writeFileSync(outPath, JSON.stringify(items, null, 2), 'utf8');
  console.log(`Synced ${items.length} hardcoded catalog products to public/base-catalog-data.json`);
}

syncBaseCatalog();

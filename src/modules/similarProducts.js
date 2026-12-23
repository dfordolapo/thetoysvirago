/**
 * Similar-product matching engine for Product Detail Pages.
 * Infers normalized primary category and fine-grained product archetypes even
 * when fallback catalog records omit an explicit `category` field, so PDPs
 * always recommend genuinely similar pieces instead of falling back to the same
 * global bestsellers.
 */

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'your', 'our', 'that', 'this', 'from', 'into',
  'piece', 'pieces', 'edition', 'series', 'size', 'one', 'size', 'standard',
  'discreet', 'luxury', 'premium', 'body', 'safe', 'silicone', 'soft', 'ultra',
  'vibrant', 'delicate', 'boudoir', 'sheer', 'black', 'pink', 'red', 'purple',
  'gold', 'blue', 'green', 'white', 'teal', 'maroon', 'cyan', 'lilac', 'blush'
]);

function combinedText(product, fallbackId = '') {
  const id = String(fallbackId || product?.id || '').toLowerCase();
  const title = String(product?.title || '').toLowerCase();
  const cat = String(product?.category || '').toLowerCase();
  const sku = String(product?.sku || '').toLowerCase();
  const badge = String(product?.badge || '').toLowerCase();
  const tagline = String(product?.tagline || '').toLowerCase();
  const desc = String(product?.desc || product?.description || '').toLowerCase();
  return { id, title, cat, sku, badge, tagline, desc, short: `${id} ${title} ${cat} ${sku} ${badge} ${tagline}` };
}

export function isStandaloneStrapOnProduct(product, fallbackId = '') {
  const { id, title } = combinedText(product, fallbackId);
  const hay = `${id} ${title}`;
  if (id === 'strap-on-vegan-harness' || id === 'strap-on-harness-briefs') return true;
  if (/(kit|combo|dildo|shaft|vibrating|bed|shibari|bondage|hemp|restraint)/.test(hay)) return false;
  return /(strap[\s-]?on|harness[\s-]?briefs|o-ring\s*harness)/.test(hay);
}

export function inferProductCategory(product, fallbackId = '') {
  const t = combinedText(product, fallbackId);
  const rawCat = t.cat.trim();

  if (rawCat) {
    if (/(lingerie|boudoir|corset|apparel)/.test(rawCat)) return 'lingerie';
    if (/(bdsm|bondage|kink|restraint|accessories)/.test(rawCat)) return 'bdsm';
    if (/(lube|wellness|oil|hygiene|care)/.test(rawCat)) return 'lubes';
    if (/(game|card)/.test(rawCat)) return 'games';
    if (/(toy|vibrat|dildo|pleasure)/.test(rawCat)) return 'toys';
  }

  // SKU hints (e.g. "LINGERIE · 12")
  if (/\blingerie\b/.test(t.sku)) return 'lingerie';
  if (/\b(bdsm|bondage)\b/.test(t.sku)) return 'bdsm';
  if (/\b(lube|wellness|hygiene)\b/.test(t.sku)) return 'lubes';
  if (/\bgame\b/.test(t.sku)) return 'games';

  const hay = t.short;

  // Games
  if (/(sexual-position-cards|naughty-wooden-blocks|position cards|wooden blocks|sex jenga|card game|couple.?s?\s*game|truth or dare|dice game)/.test(hay)) {
    return 'games';
  }

  // Lubes, oils, enhancement & intimate hygiene
  if (/(lube|lubricant|glide|massage oil|boss-man-tonic|rhino-choco|enhancement|aphrodisiac|hygiene-anal-douche|douche\s*bulb|cleansing\s*bulb)/.test(hay)) {
    return 'lubes';
  }

  // BDSM / bondage / harnesses / impact / nipple clamps & gags
  if (/(bdsm|bondage|shibari|cuff|cuffs|restraint|whip|flogger|paddle|blindfold|collar|leash|ball\s*gag|bone\s*gag|gag\b|nipple\s*(clamp|sucker|clip)|bed\s*harness|strap[\s-]?on|harness[\s-]?briefs)/.test(hay)) {
    // Strap-on dildo kit is a vibrating toy/harness combo; keep with bdsm/strap-on
    return 'bdsm';
  }

  // Lingerie
  if (/(lingerie|teddy|corset|bustier|bodystocking|bodysuit|chemise|babydoll|nightgown|slip\b|romper|bralette|bikini|pasties|stockings|garter|co-ord|coord|halter|lace\s*set|mesh\s*set|mini\s*dress|\bmini\b|\bset\b)/.test(hay) &&
      !/(rose|wand|vibe|vibrator|dildo|shaft|plug|rabbit|bullet|egg|ring|stroker|sucker|licker|thrust|remote)/.test(hay)) {
    return 'lingerie';
  }

  // Default to toys
  return 'toys';
}

export function inferProductSubtypes(product, fallbackId = '', category = '') {
  const cat = category || inferProductCategory(product, fallbackId);
  const t = combinedText(product, fallbackId);
  const hay = `${t.short} ${t.desc.slice(0, 220)}`;
  const tags = new Set();

  if (cat === 'lingerie') {
    if (/(corset|bustier|lace-up)/.test(hay)) tags.add('lingerie:corset');
    if (/(teddy|bodysuit|cutout|cut-out|crotchless)/.test(hay)) tags.add('lingerie:teddy');
    if (/(bodystocking|fishnet|net\b|seamless\s*knit)/.test(hay)) tags.add('lingerie:bodystocking');
    if (/(chemise|slip\b|babydoll|gown|nightdress)/.test(hay)) tags.add('lingerie:chemise');
    if (/(2-piece|3-piece|two-piece|three-piece|co-ord|coord|set\b|halter|bralette|bikini)/.test(hay)) tags.add('lingerie:set');
    if (/(mini\b|dress|skirt)/.test(hay)) tags.add('lingerie:mini');
    if (/(pasties|nipple\s*cover|stockings|garter|accessory)/.test(hay)) tags.add('lingerie:accessories');
    if (/(lace|mesh|sheer)/.test(hay)) tags.add('lingerie:lace-sheer');
  } else if (cat === 'toys') {
    if (/(dildo|shaft|tentacle|dual-prong|veined\s*dildo)/.test(t.short)) tags.add('toys:dildo');
    if (/(rose|suction|air-pulse|air\s*pulse|clitoral\s*sucker|licker|tongue)/.test(hay)) tags.add('toys:suction');
    if (/(wand|massager|sceptre)/.test(hay)) tags.add('toys:wand');
    if (/(rabbit|dual\s*stim|g-spot.*clit|heated\s*rabbit|sucking-rabbit)/.test(hay)) tags.add('toys:rabbit');
    if (/(bullet|egg|lipstick|mini\s*vibe|finger\s*vibe|compact|travel)/.test(hay)) tags.add('toys:bullet');
    if (/(remote|app\s*control|wearable|panty|c-curve|siren|hands-free|bluetooth)/.test(hay)) tags.add('toys:remote');
    if (/(plug|butt\s*plug|anal\s*plug|tail\s*plug|beaded|anal)/.test(hay)) tags.add('toys:anal-plug');
    if (/(thrust|piston|oscillat|expansion|finger)/.test(hay)) tags.add('toys:thrusting');
    if (/(cock\s*ring|couple.?s?\s*ring|stroker|masturbator|sleeve|male|penis)/.test(hay)) tags.add('toys:male-couples');
    if (/(heated|thermal|warming)/.test(hay)) tags.add('toys:heated');
  } else if (cat === 'bdsm') {
    if (/(strap[\s-]?on|harness[\s-]?briefs|o-ring)/.test(hay)) tags.add('bdsm:strap-on');
    if (/(kit|10-piece|10pc|set\b|essentials|suite|bed\s*harness)/.test(hay)) tags.add('bdsm:kit');
    if (/(cuff|restraint|rope|shibari|collar|leash|hogtie|ankle|wrist)/.test(hay)) tags.add('bdsm:restraints');
    if (/(whip|flogger|paddle|spank|crop|impact)/.test(hay)) tags.add('bdsm:impact');
    if (/(gag|blindfold|nipple|clamp|sucker|feather|tickler)/.test(hay)) tags.add('bdsm:sensory');
  } else if (cat === 'lubes') {
    if (/(water-based|water\s*based|kailin|fruitastic|lube|lubricant|glide)/.test(hay)) tags.add('lubes:glide');
    if (/(massage\s*oil|fragrant|warm\s*oil)/.test(hay)) tags.add('lubes:oil');
    if (/(douche|hygiene|cleansing)/.test(hay)) tags.add('lubes:hygiene');
    if (/(tonic|choco|rhino|boss|stamina|enhancement)/.test(hay)) tags.add('lubes:enhancement');
  } else if (cat === 'games') {
    tags.add('games:couples');
  }

  return Array.from(tags);
}

function isAbujaProduct(product, fallbackId = '') {
  const id = String(fallbackId || product?.id || '').toLowerCase();
  return Boolean(
    product?.region === 'abuja' ||
    product?.isAbuja === true ||
    product?.is_abuja === true ||
    /abuja/i.test(String(product?.badge || '')) ||
    id === 'strap-on-harness-briefs'
  );
}

function extractTokens(product, fallbackId = '') {
  const t = combinedText(product, fallbackId);
  const raw = `${t.title} ${t.tagline} ${t.badge}`
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  return new Set(raw);
}

function stableHash(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 997;
}

export function getSimilarProducts(targetProduct, targetId, candidates, { limit = 4 } = {}) {
  const tid = String(targetId || targetProduct?.id || '').trim();
  const list = Array.isArray(candidates) ? candidates : [];
  const validCandidates = list.filter((p) => p && p.id && p.title && String(p.id) !== tid);

  if (validCandidates.length === 0) {
    return {
      items: [],
      isStandaloneStrap: false,
      targetCategory: inferProductCategory(targetProduct, tid)
    };
  }

  const targetCategory = inferProductCategory(targetProduct, tid);
  const targetSubtypes = new Set(inferProductSubtypes(targetProduct, tid, targetCategory));
  const targetAbuja = isAbujaProduct(targetProduct, tid);
  const targetPrice = Number(targetProduct?.price) || 0;
  const targetTokens = extractTokens(targetProduct, tid);
  const isStandaloneStrap = isStandaloneStrapOnProduct(targetProduct, tid);

  // Special case: Standalone strap-on harnesses prioritize compatible dildos
  if (isStandaloneStrap) {
    const dildoPriorityIds = targetAbuja
      ? ['fantasy-tentacle-dildo', 'neon-pink-remote-dildo', 'sculpted-dildo', 'spiral-swirl-dildo', 'thrusting-dildo', 'expansion-remote-dildo']
      : ['sculpted-dildo', 'spiral-swirl-dildo', 'thrusting-dildo', 'expansion-remote-dildo', 'dual-prong-dildo'];

    const chosen = [];
    const seen = new Set();
    dildoPriorityIds.forEach((did) => {
      const found = validCandidates.find((p) => p.id === did);
      if (found && !seen.has(found.id) && chosen.length < limit) {
        seen.add(found.id);
        chosen.push(found);
      }
    });
    if (chosen.length < limit) {
      validCandidates.forEach((p) => {
        if (chosen.length >= limit || seen.has(p.id)) return;
        const pSub = inferProductSubtypes(p, p.id);
        if (pSub.includes('toys:dildo')) {
          seen.add(p.id);
          chosen.push(p);
        }
      });
    }
    return { items: chosen.slice(0, limit), isStandaloneStrap: true, targetCategory };
  }

  // Score every candidate for genuine product similarity
  const scored = validCandidates.map((cand) => {
    const candCategory = inferProductCategory(cand, cand.id);
    const candSubtypes = inferProductSubtypes(cand, cand.id, candCategory);
    const candAbuja = isAbujaProduct(cand, cand.id);
    const candPrice = Number(cand.price) || 0;
    const candTokens = extractTokens(cand, cand.id);

    let score = 0;

    // 1. Primary category match dominates so lingerie suggests lingerie, BDSM suggests BDSM, etc.
    if (candCategory === targetCategory) {
      score += 120;
    } else if (
      (targetCategory === 'games' && candCategory === 'toys' && (candSubtypes.includes('toys:remote') || candSubtypes.includes('toys:male-couples'))) ||
      (targetCategory === 'lubes' && candCategory === 'toys' && candSubtypes.includes('toys:anal-plug')) ||
      (targetCategory === 'bdsm' && candCategory === 'lingerie' && candSubtypes.includes('lingerie:corset'))
    ) {
      // Gentle secondary adjacency only when primary category has fewer than `limit` items (e.g. games has 2 items)
      score += 35;
    }

    // 2. Fine-grained sub-type match (e.g. dildo -> dildo, suction rose -> suction rose, corset -> corset, plug -> plug)
    let subtypeHits = 0;
    candSubtypes.forEach((st) => {
      if (targetSubtypes.has(st)) subtypeHits += 1;
    });
    score += subtypeHits * 90;

    // 3. Same fulfillment region preference (Lagos items suggest Lagos items; Abuja suggests Abuja)
    if (candAbuja === targetAbuja) {
      score += 18;
    }

    // 4. Similar price bracket
    if (targetPrice > 0 && candPrice > 0) {
      const ratio = Math.abs(targetPrice - candPrice) / Math.max(targetPrice, candPrice);
      score += Math.round((1 - Math.min(1, ratio)) * 15);
    }

    // 5. Meaningful keyword overlap
    let tokenHits = 0;
    candTokens.forEach((w) => {
      if (targetTokens.has(w)) tokenHits += 1;
    });
    score += Math.min(24, tokenHits * 6);

    // 6. Deterministic per-product tie-breaker so different pages don't show identical 4 picks
    const tieBreaker = stableHash(`${tid}::${cand.id}`) / 1000;

    return { cand, score: score + tieBreaker };
  });

  scored.sort((a, b) => b.score - a.score);
  return {
    items: scored.slice(0, limit).map((entry) => entry.cand),
    isStandaloneStrap: false,
    targetCategory
  };
}

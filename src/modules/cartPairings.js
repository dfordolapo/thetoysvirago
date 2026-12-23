/**
 * Contextual Cart Pairing Recommendations Engine
 * Aggregates all relevant unadded extras for items in the cart so customers
 * can add every suggested extra (not just one) before the panel disappears.
 *
 * Rules:
 *  - Standalone Strap-On Harness (NOT combos like strap-on-dildo-kit) -> compatible dildos + water-based lube
 *  - Anal Plugs -> Pure Water-Based Lube + Silicone Douche Bulb
 *  - Toys / Dildos / BDSM pieces -> Pure Water-Based Lube
 *  - Couples Games -> The Mini Wand + Pure Water-Based Lube
 *  - Lingerie -> The Mini Wand + Bondage Essentials Kit
 *  - Lube / Oil / Wellness only -> null (never suggest anything for lube-only carts)
 */

function itemHaystack(item) {
  return `${item?.category || ''} ${item?.baseId || item?.id || ''} ${item?.title || ''}`.toLowerCase();
}

export function isStandaloneStrapOnItem(item) {
  const id = String(item?.baseId || item?.id || '').toLowerCase();
  const title = String(item?.title || '').toLowerCase();
  const hay = `${id} ${title}`;
  if (id === 'strap-on-vegan-harness' || id === 'strap-on-harness-briefs') return true;
  if (/(kit|combo|dildo|shaft|vibrating|bed|shibari|bondage|hemp|restraint)/.test(hay)) return false;
  return /(strap[\s-]?on|harness[\s-]?briefs|o-ring\s*harness)/.test(hay);
}

export function isDildoCartItem(item) {
  const id = String(item?.baseId || item?.id || '').toLowerCase();
  const title = String(item?.title || '').toLowerCase();
  if (id === 'strap-on-dildo-kit') return false;
  return /(dildo|shaft|sculpted-dildo|spiral-swirl|thrusting-dildo|expansion-remote|neon-pink-remote|fantasy-tentacle|dual-prong)/.test(`${id} ${title}`);
}

export function isAnalPlugItem(item) {
  const id = String(item?.baseId || item?.id || '').toLowerCase();
  const title = String(item?.title || '').toLowerCase();
  const hay = `${id} ${title}`;
  if (id === 'hygiene-anal-douche' || /douche/.test(hay)) return false;
  if (id === 'non-vibrating-plugs' || id === 'fluffy-bunny-tail-plugs') return true;
  return /\b(plug|plugs|anal plug|butt plug|tail plug)\b/.test(hay);
}

export function isDoucheCartItem(item) {
  const id = String(item?.baseId || item?.id || '').toLowerCase();
  const title = String(item?.title || '').toLowerCase();
  return id === 'hygiene-anal-douche' || /douche/.test(`${id} ${title}`);
}

export function isLubeCartItem(item) {
  const hay = itemHaystack(item);
  if (isDoucheCartItem(item)) return false;
  return /(lube|lubricant|glide|kailin|massage oil|wellness)/.test(hay);
}

export function isCouplesGameItem(item) {
  const cat = String(item?.category || '').toLowerCase();
  const hay = itemHaystack(item);
  return cat === 'games' || /(sexual-position-cards|naughty-wooden-blocks|position cards|sex jenga|card game|wooden blocks|truth or dare)/.test(hay);
}

export function isToyOrBdsmItem(item) {
  if (isLubeCartItem(item) || isDoucheCartItem(item) || isCouplesGameItem(item)) return false;
  const hay = itemHaystack(item);
  return /(toys|bdsm|rose|wand|vibe|vibrator|dildo|shaft|plug|rabbit|bullet|egg|cuff|bondage|ring|siren|sucker|strap|harness|stroker|doll|gag|paddle|whip|flogger|nipple)/.test(hay);
}

export function isLingerieCartItem(item) {
  if (isToyOrBdsmItem(item) || isLubeCartItem(item) || isCouplesGameItem(item) || isDoucheCartItem(item)) return false;
  const cat = String(item?.category || '').trim().toLowerCase();
  if (cat === 'lingerie') return true;
  if (cat && cat !== 'lingerie') return false;
  const hay = itemHaystack(item);
  return /(lingerie|corset|chemise|teddy|bodystocking|slip|gown|romper|babydoll|bodysuit|stockings|pasties|co-ord|coord|bralette|bikini)/.test(hay);
}

function resolveCatalogItem(catalog, id, fallback) {
  const entry = catalog && catalog[id] ? catalog[id] : null;
  return {
    id,
    cartId: fallback.cartId,
    baseId: id,
    title: fallback.title || entry?.title || id,
    displayTitle: fallback.displayTitle || entry?.title || fallback.title || id,
    subtitle: fallback.subtitle,
    price: Number(entry?.price) || fallback.price,
    img: entry?.img || fallback.img,
    finish: fallback.finish || '',
    category: fallback.category || entry?.category || 'toys'
  };
}

function hasBaseId(cart, baseId) {
  return cart.some((item) => {
    const rawId = String(item?.baseId || item?.id || '').toLowerCase();
    return rawId === baseId || rawId.startsWith(`${baseId}__`);
  });
}

export function getCartPairingRecommendation(cart = [], catalog = null) {
  if (!Array.isArray(cart) || cart.length === 0) return null;

  const hasLube = cart.some(isLubeCartItem);
  const hasDouche = cart.some(isDoucheCartItem);
  const hasStandaloneStrap = cart.some(isStandaloneStrapOnItem);
  const hasAnalPlug = cart.some(isAnalPlugItem);
  const hasToyOrBdsm = cart.some(isToyOrBdsmItem);
  const hasGame = cart.some(isCouplesGameItem);
  const hasLingerie = cart.some(isLingerieCartItem);

  // Lube / oil / douche-only carts never get suggestions
  if (!hasStandaloneStrap && !hasAnalPlug && !hasToyOrBdsm && !hasGame && !hasLingerie) {
    return null;
  }

  const LUBE = resolveCatalogItem(catalog, 'kailin-water-lube', {
    cartId: 'kailin-water-lube__200ml',
    title: 'Pure Water-Based Lube (200ml)',
    displayTitle: 'Pure Water-Based Lube',
    subtitle: 'Silicone-safe 200ml',
    price: 10000,
    img: '/assets/category-lube.webp',
    finish: '200ml',
    category: 'lubes'
  });

  const DOUCHE = resolveCatalogItem(catalog, 'hygiene-anal-douche', {
    cartId: 'hygiene-anal-douche',
    title: 'Silicone Douche Bulb',
    displayTitle: 'Silicone Douche Bulb',
    subtitle: 'Gentle cleansing bulb · Abuja',
    price: 12000,
    img: '/assets/IMG_3538.webp',
    finish: '',
    category: 'lubes'
  });

  const MINI_WAND = resolveCatalogItem(catalog, 'sceptre-wand', {
    cartId: 'sceptre-wand__Black',
    title: 'The Mini Wand (Black)',
    displayTitle: 'The Mini Wand',
    subtitle: 'Discreet deep rumble',
    price: 15000,
    img: '/assets/product-wand.webp',
    finish: 'Black',
    category: 'toys'
  });

  const BDSM_KIT = resolveCatalogItem(catalog, 'bdsm-kit-essentials', {
    cartId: 'bdsm-kit-essentials',
    title: 'Bondage Essentials Kit',
    displayTitle: 'Bondage Essentials Kit',
    subtitle: '10-piece satin & cuffs',
    price: 22000,
    img: '/assets/10pc-bdsm-1.webp',
    finish: '',
    category: 'bdsm'
  });

  const DILDOS = [
    resolveCatalogItem(catalog, 'sculpted-dildo', {
      cartId: 'sculpted-dildo__6"',
      title: 'The Contour Shaft (6")',
      displayTitle: 'The Contour Shaft (6")',
      subtitle: 'Flared base · Fits O-ring harnesses',
      price: 15000,
      img: '/assets/dildo-trio.webp',
      finish: '6"',
      category: 'toys'
    }),
    resolveCatalogItem(catalog, 'spiral-swirl-dildo', {
      cartId: 'spiral-swirl-dildo__Black',
      title: 'Spiral Swirl Shaft (Black)',
      displayTitle: 'Spiral Swirl Shaft',
      subtitle: 'Textured swirl · Suction base',
      price: 24000,
      img: '/assets/IMG_3943.webp',
      finish: 'Black',
      category: 'toys'
    }),
    resolveCatalogItem(catalog, 'thrusting-dildo', {
      cartId: 'thrusting-dildo__Black',
      title: 'Kinetic Thrusting Shaft (Black)',
      displayTitle: 'Kinetic Thrusting Shaft',
      subtitle: 'Motorized thrusting · Suction base',
      price: 45000,
      img: '/assets/thrusting-dildo-duo.webp',
      finish: 'Black',
      category: 'toys'
    })
  ];

  // Collect all unadded extras across every applicable trigger so customers can add all of them
  const suggestedMap = new Map();
  const pushItem = (item) => {
    if (!item || !item.id || suggestedMap.has(item.id) || hasBaseId(cart, item.id)) return;
    if (item.id === 'kailin-water-lube' && hasLube) return;
    if (item.id === 'hygiene-anal-douche' && hasDouche) return;
    suggestedMap.set(item.id, item);
  };

  if (hasStandaloneStrap) {
    DILDOS.forEach(pushItem);
    pushItem(LUBE);
  }
  if (hasAnalPlug) {
    pushItem({ ...LUBE, subtitle: 'Essential silicone-safe glide' });
    pushItem(DOUCHE);
  }
  if (hasGame) {
    pushItem(MINI_WAND);
    pushItem(LUBE);
  }
  if (hasLingerie) {
    pushItem(MINI_WAND);
    pushItem(BDSM_KIT);
  }
  if (hasToyOrBdsm) {
    pushItem(LUBE);
  }

  const items = Array.from(suggestedMap.values());
  if (items.length === 0) return null;

  const hasSuggestedDildo = items.some((it) => DILDOS.some((d) => d.id === it.id));
  const hasSuggestedAnal = items.some((it) => it.id === 'hygiene-anal-douche') || (hasAnalPlug && items.some((it) => it.id === 'kailin-water-lube'));
  const hasSuggestedLingerieExtra = hasLingerie && items.some((it) => it.id === 'sceptre-wand' || it.id === 'bdsm-kit-essentials');
  const hasSuggestedGameExtra = hasGame && items.some((it) => it.id === 'sceptre-wand' || it.id === 'kailin-water-lube');
  const isPureLingerieBag = hasLingerie && !hasToyOrBdsm && !hasGame && !hasStandaloneStrap && !hasAnalPlug;

  if (hasStandaloneStrap && hasSuggestedDildo) {
    const onlyDildos = items.every((it) => DILDOS.some((d) => d.id === it.id));
    return {
      groupId: 'strap-dildos',
      kicker: 'Complete Your Strap-On',
      summaryTitle: onlyDildos ? 'Compatible dildos' : 'Complete your setup',
      browseHref: '/products.html?type=dildo',
      browseLabel: 'Browse all dildos',
      collapsible: items.length > 1,
      items
    };
  }

  if (hasAnalPlug && hasSuggestedAnal) {
    return {
      groupId: 'anal-care',
      kicker: 'Anal Care',
      summaryTitle: items.length > 1 ? 'Pairs well with this' : `Pair with ${items[0].displayTitle}`,
      collapsible: items.length > 1,
      items
    };
  }

  if (hasSuggestedGameExtra && !hasToyOrBdsm && !hasLingerie) {
    return {
      groupId: 'game-night',
      kicker: 'Upgrade Game Night',
      summaryTitle: items.length > 1 ? 'Add to the night' : `Pair with ${items[0].displayTitle}`,
      collapsible: items.length > 1,
      items
    };
  }

  if (hasSuggestedLingerieExtra) {
    return {
      groupId: 'lingerie-mood',
      kicker: 'Complete The Mood',
      summaryTitle: items.length > 1
        ? (isPureLingerieBag ? 'Pairs well with this look' : 'Pairs well with this')
        : `Pair with ${items[0].displayTitle}`,
      collapsible: items.length > 1,
      items
    };
  }

  return {
    groupId: 'toy-lube',
    kicker: 'Toy-Safe Essential',
    summaryTitle: items.length > 1 ? 'Pairs well with this' : `Pair with ${items[0].displayTitle}`,
    collapsible: items.length > 1,
    items
  };
}

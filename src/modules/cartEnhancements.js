/**
 * Shared Cart & Product UX Enhancements:
 * 1. Empty Cart Bestseller Quick-Picks (3 verified in-stock essentials)
 * 2. Inline Size / Variant Switcher inside Cart Drawer rows
 * 3. Discreet WhatsApp Share URL builder (strictly zero em dashes)
 * 4. Mobile Swipe-Down to Dismiss Cart Drawer helper
 */

import { getCartItemKey } from './cartUndo.js';
import { isRecognizedColorName } from './colorResolver.js';

export const EMPTY_CART_BESTSELLERS = [
  {
    id: 'sceptre-wand',
    cartId: 'sceptre-wand__Black',
    baseId: 'sceptre-wand',
    title: 'The Mini Wand (Black)',
    displayTitle: 'The Mini Wand',
    subtitle: 'Deep rumble · Discreet size',
    price: 15000,
    img: '/assets/product-wand.webp',
    finish: 'Black',
    category: 'toys'
  },
  {
    id: 'rose-blossom',
    cartId: 'rose-blossom__Red',
    baseId: 'rose-blossom',
    title: 'The Rose Sucker (Red)',
    displayTitle: 'The Rose Sucker',
    subtitle: 'Air-pulse bestseller',
    price: 20000,
    img: '/assets/product-rose.webp',
    finish: 'Red',
    category: 'toys'
  },
  {
    id: 'kailin-water-lube',
    cartId: 'kailin-water-lube__200ml',
    baseId: 'kailin-water-lube',
    title: 'Pure Water-Based Lube (200ml)',
    displayTitle: 'Pure Water-Based Lube',
    subtitle: 'Silicone-safe · 200ml',
    price: 10000,
    img: '/assets/category-lube.webp',
    finish: '200ml',
    category: 'lubes'
  }
];

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderEmptyCartPicksHtml() {
  return `
    <div class="empty-cart-picks" aria-label="Popular bestsellers">
      <div class="empty-cart-picks-title">Popular right now</div>
      <div class="empty-cart-picks-list">
        ${EMPTY_CART_BESTSELLERS.map((item, idx) => `
          <div class="empty-cart-pick-row">
            <img src="${escapeHtml(item.img)}" alt="${escapeHtml(item.displayTitle)}" class="empty-cart-pick-img" loading="lazy" />
            <div class="empty-cart-pick-info">
              <div class="empty-cart-pick-name">${escapeHtml(item.displayTitle)}</div>
              <div class="empty-cart-pick-meta">₦${Number(item.price).toLocaleString()} · ${escapeHtml(item.subtitle)}</div>
            </div>
            <button type="button" class="btn btn-black empty-cart-pick-btn" data-empty-pick-idx="${idx}" style="border-radius: 8px !important;">+ Add</button>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function isUniversalSize(label) {
  return /^(one\s*size|free\s*size|os|osfa)$/i.test(String(label || '').trim());
}

function normalizeBaseId(item) {
  if (!item) return '';
  if (item.baseId) return String(item.baseId).trim();
  const raw = String(item.cartId || item.id || '').trim();
  const sep = raw.indexOf('__');
  return sep > 0 ? raw.slice(0, sep) : raw;
}

/**
 * Resolves switchable non-color options (sizes or non-color variants like 6"/7"/8"
 * or Sucker/Licker) for an item currently sitting in the Cart Drawer.
 */
export function getCartItemVariantOptions(item, catalogLookup) {
  if (!item) return null;
  const baseId = normalizeBaseId(item);
  if (!baseId) return null;

  let prod = null;
  if (typeof catalogLookup === 'function') {
    prod = catalogLookup(baseId);
  } else if (catalogLookup && typeof catalogLookup === 'object') {
    prod = catalogLookup[baseId] || null;
  }

  let rawOptions = [];
  let isSize = false;

  if (prod && Array.isArray(prod.sizes) && prod.sizes.length > 1) {
    const clean = prod.sizes.map((s) => String(s || '').trim()).filter((s) => s && !isUniversalSize(s));
    if (clean.length > 1) {
      rawOptions = clean.map((s) => ({ label: s, price: Number(prod.price) || Number(item.price) || 0, img: prod.img || item.img || '' }));
      isSize = true;
    }
  }

  if (rawOptions.length === 0 && prod && Array.isArray(prod.variants) && prod.variants.length > 1) {
    const nonColorVariants = prod.variants.filter((v) => {
      if (!v || !v.name) return false;
      const nm = String(v.name).trim();
      if (!nm || isUniversalSize(nm)) return false;
      // Allow sizes, inch variants, edition variants, and differently priced variants; skip pure color-only swatches
      if (isRecognizedColorName(nm) && !/\(.*\)|\bpack\b|\bpiece\b|\bsize\b|\bml\b|\binch|"/i.test(nm)) {
        return false;
      }
      return true;
    });
    if (nonColorVariants.length > 1) {
      const looksLikeSizes = nonColorVariants.every((v) => /^(xs|s|m|l|xl|xxl|2xl|3xl|size\s+)/i.test(String(v.name).trim()));
      isSize = looksLikeSizes;
      rawOptions = nonColorVariants.map((v) => ({
        label: String(v.name).trim(),
        price: Number(v.price) > 0 ? Number(v.price) : (Number(prod.price) || Number(item.price) || 0),
        img: v.img || prod.img || item.img || ''
      }));
    }
  }

  // Fallback for lingerie items in bag even when catalog lookup is unavailable (e.g. on /blog before catalog fetch)
  if (rawOptions.length === 0) {
    const cat = String(item.category || '').toLowerCase();
    const curSize = String(item.size || '').trim();
    const curFinish = String(item.finish || '').trim();
    if (cat === 'lingerie' && (/^(xs|s|m|l|xl|xxl)$/i.test(curSize) || /^size\s+(xs|s|m|l|xl|xxl)$/i.test(curFinish))) {
      isSize = true;
      rawOptions = ['S', 'M', 'L', 'XL'].map((s) => ({ label: s, price: Number(item.price) || 0, img: item.img || '' }));
    }
  }

  if (rawOptions.length < 2) return null;

  // Determine which option is currently active
  const curSizeClean = String(item.size || '').replace(/^size\s+/i, '').trim().toLowerCase();
  const curFinishClean = String(item.finish || '').replace(/^size\s+/i, '').replace(/\s+variant$/i, '').trim().toLowerCase();
  const curTitleMatch = String(item.title || '').match(/\(([^)]+)\)\s*$/);
  const curParenClean = curTitleMatch ? curTitleMatch[1].replace(/^size\s+/i, '').replace(/\s+variant$/i, '').trim().toLowerCase() : '';

  let activeLabel = '';
  for (const opt of rawOptions) {
    const optLow = opt.label.replace(/^size\s+/i, '').trim().toLowerCase();
    if ((curSizeClean && optLow === curSizeClean) || (curFinishClean && optLow === curFinishClean) || (curParenClean && optLow === curParenClean)) {
      activeLabel = opt.label;
      break;
    }
  }

  return { isSize, activeLabel, options: rawOptions };
}

/**
 * Pure state transition: switches an item's size/variant in place and merges qty
 * cleanly if the target variant already exists in the cart.
 */
export function switchCartItemVariant(cartList, currentKey, nextOption, isSize = false) {
  const next = Array.isArray(cartList) ? cartList.map((it) => ({ ...it })) : [];
  const idx = next.findIndex((it) => getCartItemKey(it) === String(currentKey || ''));
  if (idx < 0 || !nextOption || !nextOption.label) return { cart: next, changed: false };

  const target = next[idx];
  const baseId = normalizeBaseId(target);
  const baseTitle = String(target.title || '').replace(/\s*\([^)]*\)\s*$/, '').trim() || target.title;
  const cleanLabel = String(nextOption.label).trim();
  const nextFinish = (isSize && /^(xs|s|m|l|xl|xxl|2xl|3xl)$/i.test(cleanLabel))
    ? `Size ${cleanLabel.toUpperCase()}`
    : cleanLabel;
  const nextCartId = `${baseId}__${nextFinish.replace(/\s+/g, '_')}`;

  if (nextCartId === getCartItemKey(target)) {
    return { cart: next, changed: false };
  }

  const nextPrice = Number(nextOption.price) > 0 ? Number(nextOption.price) : Number(target.price || 0);
  const nextImg = nextOption.img || target.img || '';
  const nextTitle = `${baseTitle} (${nextFinish})`;

  const dupIdx = next.findIndex((it, i) => i !== idx && getCartItemKey(it) === nextCartId);
  if (dupIdx >= 0) {
    next[dupIdx].qty = Math.max(1, Number(next[dupIdx].qty || 1)) + Math.max(1, Number(target.qty || 1));
    next.splice(idx, 1);
    return { cart: next, changed: true, merged: true };
  }

  next[idx] = {
    ...target,
    id: nextCartId,
    cartId: nextCartId,
    baseId,
    title: nextTitle,
    finish: nextFinish,
    size: isSize ? cleanLabel.replace(/^size\s+/i, '').trim() : (target.size || ''),
    price: nextPrice,
    img: nextImg
  };
  return { cart: next, changed: true, merged: false };
}

/**
 * Discreet WhatsApp share link (strictly zero em dashes).
 */
export function buildWhatsAppShareUrl(title, shareUrl) {
  const cleanTitle = String(title || 'this piece').replace(/\u2014/g, '-').trim();
  const cleanUrl = String(shareUrl || '').trim();
  const text = cleanUrl
    ? `Thought you might like this from TheToysVirago: ${cleanTitle} - ${cleanUrl}`
    : `Thought you might like this from TheToysVirago: ${cleanTitle}`;
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
}

/**
 * Swipe-down-to-dismiss handler for the mobile Cart Drawer bottom sheet.
 */
export function initCartDrawerSwipeDismiss(drawerEl, handleEl, onClose) {
  if (!drawerEl || !handleEl || typeof onClose !== 'function') return;
  if (handleEl.dataset.swipeDismissWired === 'true') return;
  handleEl.dataset.swipeDismissWired = 'true';

  let startY = 0;
  let startX = 0;
  let startTime = 0;
  let dragging = false;
  let currentDy = 0;

  const resetDrawerPosition = () => {
    drawerEl.style.transition = 'transform 0.24s cubic-bezier(0.16, 1, 0.3, 1)';
    drawerEl.style.transform = '';
    setTimeout(() => {
      drawerEl.style.transition = '';
    }, 250);
  };

  handleEl.addEventListener('touchstart', (e) => {
    if (!e.touches || e.touches.length !== 1) return;
    if (window.innerWidth > 768) return;
    if (e.target && e.target.closest && e.target.closest('button')) return;
    startY = e.touches[0].clientY;
    startX = e.touches[0].clientX;
    startTime = Date.now();
    currentDy = 0;
    dragging = true;
    drawerEl.style.transition = 'none';
  }, { passive: true });

  handleEl.addEventListener('touchmove', (e) => {
    if (!dragging || !e.touches || e.touches.length !== 1) return;
    const dy = e.touches[0].clientY - startY;
    const dx = Math.abs(e.touches[0].clientX - startX);
    if (dy <= 0 || (currentDy === 0 && dx > dy)) return;
    currentDy = dy;
    if (e.cancelable) e.preventDefault();
    drawerEl.style.transform = `translate3d(0, ${Math.min(dy, 360)}px, 0)`;
  }, { passive: false });

  handleEl.addEventListener('touchend', () => {
    if (!dragging) return;
    dragging = false;
    const elapsed = Math.max(1, Date.now() - startTime);
    const velocity = currentDy / elapsed;
    if (currentDy >= 85 || (currentDy >= 45 && velocity >= 0.45)) {
      drawerEl.style.transition = 'transform 0.2s ease-out';
      drawerEl.style.transform = 'translate3d(0, 100%, 0)';
      setTimeout(() => {
        drawerEl.style.transition = '';
        drawerEl.style.transform = '';
        onClose();
      }, 190);
    } else if (currentDy > 0) {
      resetDrawerPosition();
    } else {
      drawerEl.style.transition = '';
    }
    currentDy = 0;
  }, { passive: true });

  handleEl.addEventListener('touchcancel', () => {
    if (!dragging) return;
    dragging = false;
    currentDy = 0;
    resetDrawerPosition();
  }, { passive: true });
}

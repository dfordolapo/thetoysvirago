/**
 * Pure Cart Undo helpers shared by the storefront cart drawer and unit tests.
 * Keeps removed-item restoration resilient across rapid edits, quoted IDs, and
 * storage re-syncs without duplicating cart rows.
 */

export const CART_UNDO_STORAGE_KEY = 'ttv_last_removed_cart_entry';
export const CART_UNDO_TTL_MS = 7000;

export function getCartItemKey(item) {
  if (!item || typeof item !== 'object') return '';
  return String(item.cartId || item.id || '');
}

export function createRemovedCartEntry(item, index = 0, now = Date.now()) {
  if (!item || typeof item !== 'object') return null;
  const qty = Math.max(1, Number(item.qty || 1));
  return {
    item: { ...item, qty },
    index: Math.max(0, Number(index) || 0),
    expiresAt: now + CART_UNDO_TTL_MS
  };
}

export function persistRemovedCartEntry(storage, entry) {
  if (!storage || !entry) return;
  try {
    storage.setItem(CART_UNDO_STORAGE_KEY, JSON.stringify(entry));
  } catch (_) {}
}

export function clearPersistedRemovedCartEntry(storage) {
  if (!storage) return;
  try {
    storage.removeItem(CART_UNDO_STORAGE_KEY);
  } catch (_) {}
}

export function resolveRemovedCartEntry(inMemoryEntry, storage, now = Date.now()) {
  if (inMemoryEntry && inMemoryEntry.item && (!inMemoryEntry.expiresAt || inMemoryEntry.expiresAt >= now)) {
    return inMemoryEntry;
  }
  if (!storage) return null;
  try {
    const raw = storage.getItem(CART_UNDO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.item) return null;
    if (parsed.expiresAt && Number(parsed.expiresAt) < now) {
      clearPersistedRemovedCartEntry(storage);
      return null;
    }
    return parsed;
  } catch (_) {
    return null;
  }
}

export function restoreRemovedCartItem(cartList, entry) {
  const next = Array.isArray(cartList) ? cartList.map((it) => ({ ...it })) : [];
  if (!entry || !entry.item) return { cart: next, restored: false };

  const restoredItem = {
    ...entry.item,
    qty: Math.max(1, Number(entry.item.qty || 1))
  };
  const key = getCartItemKey(restoredItem);
  const existingIdx = key ? next.findIndex((it) => getCartItemKey(it) === key) : -1;

  if (existingIdx >= 0) {
    next[existingIdx].qty = Math.max(1, Number(next[existingIdx].qty || 1)) + restoredItem.qty;
    return { cart: next, restored: true };
  }

  const insertAt = Math.max(0, Math.min(Number(entry.index) || 0, next.length));
  next.splice(insertAt, 0, restoredItem);
  return { cart: next, restored: true };
}

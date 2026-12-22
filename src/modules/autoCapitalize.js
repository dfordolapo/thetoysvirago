/**
 * Non-intrusive auto-capitalization for text inputs and textareas.
 * Preserves existing uppercase acronyms (VI, GRA, FCT, BDSM, USB, etc.).
 */

export function capitalizeWords(value) {
  if (typeof value !== 'string' || !value) return value;
  return value.replace(/(^|[\s/(])([a-z])/g, (match, sep, ch) => `${sep}${ch.toUpperCase()}`);
}

export function capitalizeSentences(value) {
  if (typeof value !== 'string' || !value) return value;
  return value.replace(/(^|(?:[.!?]\s+|\n+))([a-z])/g, (match, prefix, ch) => `${prefix}${ch.toUpperCase()}`);
}

export function formatByAutocapitalizeMode(value, mode) {
  if (mode === 'words') return capitalizeWords(value);
  if (mode === 'sentences') return capitalizeSentences(value);
  return value;
}

let initialized = false;

export function initAutoCapitalize(root = typeof document !== 'undefined' ? document : null) {
  if (!root || initialized) return;
  initialized = true;

  const applyToTarget = (e) => {
    if (e && e.isComposing) return;
    const el = e && e.target;
    if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA')) return;
    if (el.readOnly || el.disabled) return;
    if (el.tagName === 'INPUT') {
      const type = String(el.type || 'text').toLowerCase();
      if (type !== 'text' && type !== 'search') return;
    }

    const mode = String(el.getAttribute('autocapitalize') || '').toLowerCase();
    if (mode !== 'words' && mode !== 'sentences') return;

    const prev = el.value;
    if (!prev) return;
    const next = formatByAutocapitalizeMode(prev, mode);
    if (next === prev) return;

    const start = typeof el.selectionStart === 'number' ? el.selectionStart : null;
    const end = typeof el.selectionEnd === 'number' ? el.selectionEnd : null;
    el.value = next;
    if (start !== null && end !== null && document.activeElement === el) {
      try {
        el.setSelectionRange(start, end);
      } catch (_) {}
    }
  };

  root.addEventListener('input', applyToTarget);
  root.addEventListener('blur', applyToTarget, true);
}

/**
 * Global Page Loader & Navigation Progress Indicator
 * - Dismisses the instant-paint #ttv-initial-loader once the page is ready
 * - Shows a sleek ruby top progress bar + spinner when navigating to a new page
 */

let initialized = false;
let barEl = null;
let navSpinnerEl = null;
let safetyTimer = null;
let spinnerDelayTimer = null;

function ensureLoaderStyles() {
  if (document.getElementById('ttv-page-loader-styles')) return;
  const style = document.createElement('style');
  style.id = 'ttv-page-loader-styles';
  style.textContent = `
    @keyframes ttvSpin {
      to { transform: rotate(360deg); }
    }
    #ttv-page-progress {
      position: fixed;
      top: 0;
      left: 0;
      height: 3px;
      width: 0%;
      background: linear-gradient(90deg, #9f1239 0%, #e11d48 60%, #fb7185 100%);
      box-shadow: 0 0 10px rgba(225, 29, 72, 0.55);
      z-index: 2147483647;
      pointer-events: none;
      opacity: 0;
      transition: width 0.35s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;
    }
    #ttv-page-progress.is-active {
      opacity: 1;
    }
    #ttv-nav-spinner-overlay {
      position: fixed;
      inset: 0;
      background: rgba(10, 10, 12, 0.55);
      backdrop-filter: blur(3px);
      -webkit-backdrop-filter: blur(3px);
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 2147483646;
      pointer-events: none;
    }
    #ttv-nav-spinner-overlay.is-visible {
      display: flex;
    }
    .ttv-loader-ring {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 3px solid rgba(225, 29, 72, 0.22);
      border-top-color: #e11d48;
      animation: ttvSpin 0.72s linear infinite;
    }
    .ttv-nav-loading {
      opacity: 0.72 !important;
      cursor: progress !important;
    }
  `;
  document.head.appendChild(style);
}

function ensureProgressBar() {
  ensureLoaderStyles();
  if (!barEl || !document.body.contains(barEl)) {
    barEl = document.createElement('div');
    barEl.id = 'ttv-page-progress';
    barEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(barEl);
  }
  if (!navSpinnerEl || !document.body.contains(navSpinnerEl)) {
    navSpinnerEl = document.createElement('div');
    navSpinnerEl.id = 'ttv-nav-spinner-overlay';
    navSpinnerEl.setAttribute('aria-hidden', 'true');
    navSpinnerEl.innerHTML = '<div class="ttv-loader-ring"></div>';
    document.body.appendChild(navSpinnerEl);
  }
  return barEl;
}

export function dismissInitialLoader() {
  const initialEl = document.getElementById('ttv-initial-loader');
  if (!initialEl || initialEl.dataset.dismissed === 'true') return;
  initialEl.dataset.dismissed = 'true';
  initialEl.style.opacity = '0';
  initialEl.style.pointerEvents = 'none';
  setTimeout(() => {
    if (initialEl.parentNode) initialEl.parentNode.removeChild(initialEl);
  }, 240);
}

export function startPageLoader(triggerEl = null) {
  const bar = ensureProgressBar();
  bar.style.transition = 'none';
  bar.style.width = '0%';
  void bar.offsetWidth;
  bar.style.transition = 'width 0.45s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease';
  bar.classList.add('is-active');
  bar.style.width = '78%';

  if (triggerEl && triggerEl.classList) {
    triggerEl.classList.add('ttv-nav-loading');
  }

  clearTimeout(spinnerDelayTimer);
  spinnerDelayTimer = setTimeout(() => {
    if (navSpinnerEl) navSpinnerEl.classList.add('is-visible');
  }, 180);

  clearTimeout(safetyTimer);
  safetyTimer = setTimeout(resetPageLoader, 8000);
}

export function resetPageLoader() {
  clearTimeout(safetyTimer);
  clearTimeout(spinnerDelayTimer);
  if (barEl) {
    barEl.classList.remove('is-active');
    barEl.style.width = '0%';
  }
  if (navSpinnerEl) {
    navSpinnerEl.classList.remove('is-visible');
  }
  document.querySelectorAll('.ttv-nav-loading').forEach((el) => {
    el.classList.remove('ttv-nav-loading');
  });
  dismissInitialLoader();
}

function isInternalPageLink(anchor) {
  if (!anchor || !anchor.getAttribute) return false;
  const rawHref = (anchor.getAttribute('href') || '').trim();
  if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
    return false;
  }
  if (anchor.hasAttribute('download')) return false;
  const target = (anchor.getAttribute('target') || '').trim().toLowerCase();
  if (target && target !== '_self') return false;

  try {
    const resolved = new URL(rawHref, window.location.href);
    if (resolved.origin !== window.location.origin) return false;
    if (resolved.pathname === window.location.pathname && resolved.search === window.location.search && resolved.hash) {
      return false;
    }
    return true;
  } catch (_) {
    return false;
  }
}

export function initPageLoader() {
  if (initialized) return;
  initialized = true;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      requestAnimationFrame(() => dismissInitialLoader());
    });
  } else {
    requestAnimationFrame(() => dismissInitialLoader());
  }

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const anchor = e.target.closest('a[href]');
    if (!anchor || !isInternalPageLink(anchor)) return;
    startPageLoader(anchor);
  });

  window.addEventListener('load', dismissInitialLoader);
  window.addEventListener('pageshow', resetPageLoader);
  window.addEventListener('pagehide', () => {
    clearTimeout(safetyTimer);
    clearTimeout(spinnerDelayTimer);
  });
  window.startPageLoader = startPageLoader;
  window.dismissInitialLoader = dismissInitialLoader;
}

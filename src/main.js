import { initWhatsAppWidget } from './modules/whatsappWidget.js';
import { initPullToRefresh } from './modules/pullToRefresh.js';
import { BLOG_ARTICLES } from './data/articles.js';
import { getSupabaseProducts, getSupabaseProductGallery, recordSupabaseConfession, getSupabaseConfessions, recordSupabaseOrder, getSupabaseOrders, submitRestockRequest, getCustomShippingZones } from './supabase.js';
import { DELIVERY_ZONES, autoDetectDeliveryZoneFromAddress, registerCustomDeliveryZones } from './modules/zones.js';
import { openPaystackInline, isPaystackConfigured, PAYSTACK_PUBLIC_KEY } from './modules/paystack.js';
import { resolveColorHex, isLightColor, formatColorName, isRecognizedColorName } from './modules/colorResolver.js';
import { enhanceCustomSelect } from './modules/customSelect.js';
import { resolveToastType, getToastIconSvg } from './modules/toastHelper.js';
import { initPageLoader } from './modules/pageLoader.js';
import { initAutoCapitalize } from './modules/autoCapitalize.js';
import { getCartPairingRecommendation } from './modules/cartPairings.js';
import {
  CART_UNDO_TTL_MS,
  getCartItemKey,
  createRemovedCartEntry,
  persistRemovedCartEntry,
  clearPersistedRemovedCartEntry,
  resolveRemovedCartEntry,
  restoreRemovedCartItem
} from './modules/cartUndo.js';
import {
  EMPTY_CART_BESTSELLERS,
  renderEmptyCartPicksHtml,
  getCartItemVariantOptions,
  switchCartItemVariant,
  buildWhatsAppShareUrl,
  initCartDrawerSwipeDismiss
} from './modules/cartEnhancements.js';

initPageLoader();
initAutoCapitalize();

/**
 * ROUGE NOIR - Haute Intimité & Sensual Wellness
 * Core Interactive Experience Engine & PWA Controller
 */

// ================= 1. PWA & SERVICE WORKER SETUP =================
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((reg) => console.log('ServiceWorker registered with scope:', reg.scope))
      .catch((err) => console.log('ServiceWorker registration notice:', err));
  });
}

let deferredPrompt = null;
const pwaBanner = document.getElementById('pwa-install-banner');
const btnInstallPwa = document.getElementById('btn-install-pwa');
const btnDismissPwa = document.getElementById('btn-dismiss-pwa');
const btnDesktopInstall = document.getElementById('btn-desktop-install');
const pwaIosInstructions = document.getElementById('pwa-ios-instructions');

const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth <= 768;
const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

// Desktop Web: Show discreet navbar pill when browser supports PWA installation
function setupDesktopInstall() {
  if (btnDesktopInstall && deferredPrompt && !isStandalone) {
    btnDesktopInstall.removeAttribute('hidden');
    btnDesktopInstall.style.display = 'inline-flex';
  }
}

// Mobile Web: Show tailored mobile bottom sheet for eligible devices
function showMobilePwaPrompt() {
  if (isStandalone || !isMobile) return;
  if (pwaBanner && sessionStorage.getItem('pwa_mobile_dismissed') !== 'true') {
    pwaBanner.removeAttribute('hidden');
    pwaBanner.style.display = 'flex';
    if (isIos && pwaIosInstructions) {
      pwaIosInstructions.removeAttribute('hidden');
      pwaIosInstructions.style.display = 'flex';
    }
  }
}

function hideMobilePwaPrompt() {
  if (pwaBanner) {
    pwaBanner.setAttribute('hidden', '');
    pwaBanner.style.display = 'none';
  }
  sessionStorage.setItem('pwa_mobile_dismissed', 'true');
}

// Native PWA install event
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (isMobile) {
    showMobilePwaPrompt();
  } else {
    setupDesktopInstall();
  }
});

// Mobile only: display after short browsing delay
if (isMobile && !isStandalone && sessionStorage.getItem('pwa_mobile_dismissed') !== 'true') {
  setTimeout(() => {
    showMobilePwaPrompt();
  }, 2500);
}

// Desktop navbar pill click
if (btnDesktopInstall) {
  btnDesktopInstall.addEventListener('click', async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      console.log('Desktop PWA outcome:', outcome);
      deferredPrompt = null;
      btnDesktopInstall.style.display = 'none';
    }
  });
}

// Mobile banner install button click
if (btnInstallPwa) {
  btnInstallPwa.addEventListener('click', async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      console.log('Mobile PWA install outcome:', outcome);
      deferredPrompt = null;
      hideMobilePwaPrompt();
    } else if (isIos) {
      if (pwaIosInstructions) {
        pwaIosInstructions.removeAttribute('hidden');
        pwaIosInstructions.style.display = 'flex';
      }
    } else {
      showToast('Tap your browser menu (⋮) and select "Add to Home screen".');
      hideMobilePwaPrompt();
    }
  });
}

if (btnDismissPwa) {
  btnDismissPwa.addEventListener('click', hideMobilePwaPrompt);
}

// General triggers (dropdown menu & footer)
// ================= COOKIE CONSENT =================
const COOKIE_CONSENT_KEY = 'ttv_cookie_consent';
function getCookieConsent() { try { return localStorage.getItem(COOKIE_CONSENT_KEY) || ''; } catch (e) { return ''; } }
function setCookieConsent(value) { try { localStorage.setItem(COOKIE_CONSENT_KEY, value); } catch (e) {} document.documentElement.dataset.cookieConsent = value; }
function initCookieConsentBanner() {
  const banner = document.getElementById('cookie-consent-banner');
  if (!banner) return;
  const accept = document.getElementById('btn-cookie-accept');
  const decline = document.getElementById('btn-cookie-decline');
  const current = getCookieConsent();
  if (current) { document.documentElement.dataset.cookieConsent = current; banner.hidden = true; banner.style.display = 'none'; return; }
  setTimeout(() => { banner.hidden = false; banner.style.display = 'flex'; }, 900);
  const close = (value) => { setCookieConsent(value); banner.hidden = true; banner.style.display = 'none'; };
  if (accept) accept.addEventListener('click', () => close('accepted'));
  if (decline) decline.addEventListener('click', () => close('declined'));
}
initCookieConsentBanner();

document.querySelectorAll('.btn-install-trigger').forEach((btn) => {
  btn.addEventListener('click', async (e) => {
    e.preventDefault();
    if (isMobile) {
      if (pwaBanner) {
        pwaBanner.removeAttribute('hidden');
        pwaBanner.style.display = 'flex';
      }
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        deferredPrompt = null;
        hideMobilePwaPrompt();
      } else if (isIos && pwaIosInstructions) {
        pwaIosInstructions.removeAttribute('hidden');
        pwaIosInstructions.style.display = 'flex';
      }
    } else {
      // Desktop action
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        deferredPrompt = null;
        if (btnDesktopInstall) btnDesktopInstall.style.display = 'none';
      } else {
        showToast('Look for the Install icon in your browser address bar.');
      }
    }
  });
});

// ================= 2. AGE VERIFICATION GATE =================
const ageGate = document.getElementById('age-gate');
const btnEnterGate = document.getElementById('btn-enter-gate');
const btnExitGate = document.getElementById('btn-exit-gate');
const resetAgeGate = document.getElementById('reset-age-gate');

const isAgeVerified = localStorage.getItem('thetoysvirago_age_verified') === 'true' || localStorage.getItem('rouge_age_verified') === 'true';

if (isAgeVerified) {
  document.documentElement.classList.add('age-gate-passed');
  if (ageGate) ageGate.style.display = 'none';
}

if (btnEnterGate) {
  btnEnterGate.addEventListener('click', () => {
    localStorage.setItem('thetoysvirago_age_verified', 'true');
    localStorage.setItem('rouge_age_verified', 'true');
    document.documentElement.classList.add('age-gate-passed');
    if (ageGate) {
      ageGate.classList.add('fade-out');
      setTimeout(() => {
        ageGate.style.display = 'none';
      }, 400);
    }
  });
}

if (btnExitGate) {
  btnExitGate.addEventListener('click', () => {
    window.location.replace('https://www.google.com');
  });
}

if (resetAgeGate) {
  resetAgeGate.addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.removeItem('thetoysvirago_age_verified');
    localStorage.removeItem('rouge_age_verified');
    document.documentElement.classList.remove('age-gate-passed');
    if (ageGate) {
      ageGate.classList.remove('fade-out');
      ageGate.style.display = 'flex';
    }
  });
}

// ================= 3. STEALTH SPREADSHEET SHIELD (BOSS KEY) =================
const stealthShield = document.getElementById('stealth-shield');
const appWrapper = document.getElementById('app-wrapper');
const btnExitStealth = document.getElementById('btn-exit-stealth');
const btnShuffleStealth = document.getElementById('btn-stealth-shuffle');
const originalTitle = document.title;

const STEALTH_DISGUISES = [
  {
    id: 'stealth-view-excel',
    title: 'Q4_Enterprise_Logistics_Inventory_Audit_Consolidated.xlsx - Excel'
  },
  {
    id: 'stealth-view-google',
    title: 'best inverter battery lagos 2026 - Google Search'
  },
  {
    id: 'stealth-view-wikipedia',
    title: 'Plate tectonics - Wikipedia'
  },
  {
    id: 'stealth-view-news',
    title: 'CBN Issues Updated Liquidity Risk Guidelines - BusinessDay'
  },
  {
    id: 'stealth-view-recipe',
    title: 'Authentic Smoky Party Jollof Rice Recipe - 9jaFoodie'
  }
];

let currentStealthIndex = 0;
let isStealthActive = false;

if (stealthShield) {
  stealthShield.style.display = 'none';
}

function applyStealthDisguise(index) {
  currentStealthIndex = (index + STEALTH_DISGUISES.length) % STEALTH_DISGUISES.length;
  const activeDisguise = STEALTH_DISGUISES[currentStealthIndex];
  STEALTH_DISGUISES.forEach((d, i) => {
    const el = document.getElementById(d.id);
    if (el) {
      if (i === currentStealthIndex) {
        el.style.display = d.id === 'stealth-view-excel' ? 'flex' : 'block';
      } else {
        el.style.display = 'none';
      }
    }
  });
  document.title = activeDisguise.title;
}

function shuffleStealthDisguise() {
  const nextIndex = (currentStealthIndex + 1) % STEALTH_DISGUISES.length;
  applyStealthDisguise(nextIndex);
}

function activateStealth() {
  isStealthActive = true;
  // Pick random disguise so it is not Excel every single time
  let randomIndex = Math.floor(Math.random() * STEALTH_DISGUISES.length);
  if (randomIndex === currentStealthIndex && STEALTH_DISGUISES.length > 1) {
    randomIndex = (randomIndex + 1) % STEALTH_DISGUISES.length;
  }
  applyStealthDisguise(randomIndex);

  if (stealthShield) {
    stealthShield.removeAttribute('hidden');
    stealthShield.style.display = 'block';
  }
  if (appWrapper) appWrapper.style.display = 'none';
}

function deactivateStealth() {
  isStealthActive = false;
  if (stealthShield) {
    stealthShield.setAttribute('hidden', '');
    stealthShield.style.display = 'none';
  }
  if (appWrapper) appWrapper.style.display = 'block';
  document.title = originalTitle;
}

function toggleStealth() {
  if (isStealthActive) {
    deactivateStealth();
  } else {
    activateStealth();
  }
}

// Stealth Triggers
['stealth-btn-top', 'btn-stealth-nav', 'floating-stealth-btn', 'footer-stealth-trigger'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      toggleStealth();
    });
  }
});

if (btnExitStealth) {
  btnExitStealth.addEventListener('click', deactivateStealth);
}

if (btnShuffleStealth) {
  btnShuffleStealth.addEventListener('click', shuffleStealthDisguise);
}

// Keyboard shortcuts (Escape closes ONLY the topmost visible overlay, else toggles stealth; Tab traps focus in active modal)
window.addEventListener('keydown', (e) => {
  const isVisibleOverlay = (el) => Boolean(el && !el.hasAttribute('hidden') && el.style.display !== 'none' && window.getComputedStyle(el).display !== 'none');

  if (e.key === 'Tab') {
    const modalStack = [
      document.getElementById('policy-modal'),
      document.getElementById('quick-search-modal'),
      document.getElementById('checkout-modal'),
      document.getElementById('quickview-modal'),
      document.getElementById('confession-modal'),
      document.getElementById('cart-drawer-overlay')
    ];
    const topModal = modalStack.find(isVisibleOverlay);
    if (topModal) {
      const focusables = Array.from(topModal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
        .filter((el) => el.offsetParent !== null);
      if (focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    return;
  }

  if (e.key === 'Escape') {
    if (isStealthActive) {
      toggleStealth();
      return;
    }
    const openDropdowns = document.querySelectorAll('.toolbar-dropdown.is-open');
    if (openDropdowns.length > 0) {
      openDropdowns.forEach(dd => {
        dd.classList.remove('is-open');
        const menu = dd.querySelector('.toolbar-dropdown-menu');
        if (menu) menu.setAttribute('hidden', '');
      });
      return;
    }

    const navDrop = document.getElementById('nav-dropdown');
    if (isVisibleOverlay(navDrop)) {
      navDrop.setAttribute('hidden', '');
      navDrop.style.display = 'none';
      return;
    }

    // Close ONLY the single topmost overlay in strict z-index priority order
    const orderedModals = [
      document.getElementById('policy-modal'),
      document.getElementById('quick-search-modal'),
      document.getElementById('checkout-modal'),
      document.getElementById('quickview-modal'),
      document.getElementById('confession-modal'),
      document.getElementById('cart-drawer-overlay')
    ];
    const topOpen = orderedModals.find(isVisibleOverlay);
    if (topOpen) {
      if (topOpen.id === 'cart-drawer-overlay' && typeof closeCartDrawer === 'function') {
        closeCartDrawer();
      } else {
        topOpen.classList.remove('open');
        topOpen.setAttribute('hidden', '');
        topOpen.style.display = 'none';
        if (typeof updateBodyScrollLock === 'function') updateBodyScrollLock();
      }
      return;
    }

    toggleStealth();
  } else if (e.altKey && (e.key === 's' || e.key === 'S')) {
    e.preventDefault();
    toggleStealth();
  }
});

// Mobile Double-Tap to Stealth
let lastTap = 0;
document.addEventListener('touchend', (e) => {
  const currentTime = new Date().getTime();
  const tapLength = currentTime - lastTap;
  if (tapLength < 300 && tapLength > 0) {
    // Check if the target is interactive (we don't want to trigger stealth if they're double-tapping a button or undo bar)
    const isInteractive = e.target.closest('button, a, input, [role="button"], label, .color-dot, .size-pill, #cart-undo-bar, .cart-undo-bar');
    if (!isInteractive) {
      // Prevent default to stop zooming if needed, though touchend preventDefault might not stop it.
      e.preventDefault(); 
      toggleStealth();
    }
  }
  lastTap = currentTime;
});

// Nav Dropdown (Hamburger Menu)
const btnMobileMenu = document.getElementById('btn-mobile-menu');
const navDropdown = document.getElementById('nav-dropdown');
const navClosers = document.querySelectorAll('.nav-closer');

function collapseNavDropdown() {
  const navDrop = document.getElementById('nav-dropdown');
  if (navDrop) {
    navDrop.setAttribute('hidden', '');
    navDrop.hidden = true;
    navDrop.style.display = 'none';
  }
}

function expandNavDropdown() {
  const navDrop = document.getElementById('nav-dropdown');
  if (navDrop) {
    navDrop.removeAttribute('hidden');
    navDrop.hidden = false;
    navDrop.style.display = 'flex';
  }
}

if (btnMobileMenu && navDropdown) {
  btnMobileMenu.addEventListener('click', (e) => {
    e.stopPropagation();
    const isClosed = navDropdown.hidden || navDropdown.hasAttribute('hidden') || navDropdown.style.display === 'none';
    if (isClosed) {
      expandNavDropdown();
    } else {
      collapseNavDropdown();
    }
  });
}

if (navClosers) {
  navClosers.forEach(c => {
    c.addEventListener('click', () => {
      collapseNavDropdown();
    });
  });
}

// Close dropdown when clicking anywhere outside header
document.addEventListener('click', (e) => {
  const navDrop = document.getElementById('nav-dropdown');
  const btnMenu = document.getElementById('btn-mobile-menu');
  if (navDrop && !navDrop.hidden && navDrop.style.display !== 'none') {
    if (!navDrop.contains(e.target) && !btnMenu?.contains(e.target)) {
      collapseNavDropdown();
    }
  }
});



// ================= THREE-REEL VISUAL EXPERIENCE =================
const reelsStage = document.querySelector('.collection-reels-stage');
if (reelsStage) {
  const reelTracks = reelsStage.querySelectorAll('.reel-track');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!prefersReduced.matches && 'IntersectionObserver' in window) {
    const reelsObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        reelTracks.forEach((track) => {
          track.style.animationPlayState = entry.isIntersecting ? 'running' : 'paused';
        });
      });
    }, { threshold: 0.05 });
    reelsObserver.observe(reelsStage);
  }
}

// ================= 5. PRODUCT CATALOGUE & FILTERING =================
const filterBtns = document.querySelectorAll('.filter-btn');
const productCards = document.querySelectorAll('.product-card');

const searchInput = document.getElementById('product-search-input');
const searchClearBtn = document.getElementById('product-search-clear');
const searchNoResults = document.getElementById('search-no-results');
const searchCount = document.getElementById('search-count');
const btnResetSearch = document.getElementById('btn-reset-search');

const GENERAL_PRODUCT_TERMS = {
  'sculpted-dildo': 'dildo dildos dildoe contour shaft silicone suction base realistic cock sculpted toy sex toys rubber phallus penetration insertable',
  'rose-blossom': 'rose sucker clitoral suction air pulse mouth oral vibrator toy sex toys flower',
  'pulsating-rose': 'pulsating rose sucker licker suction air pulse mouth oral tongue vibrator toy sex toys flower duo',
  'sceptre-wand': 'mini wand magic wand pocket vibrator deep rumble pocket massager vibe toy sex toys',
  'siren-app': 'siren flamingo app controlled wearable long distance vibrator remote bluetooth panty vibe toy sex toys red white abuja exclusive',
  'lipstick-vibe': 'lipstick vibrator bullet vibe discreet stealth hidden pocket secret travel toy sex toys white',
  'thrusting-dildo': 'thrusting dildo dildos remote controlled wireless automatic motorized reciprocating shaft suction base sex toys vibe black tan brown chocolate bronze flesh',
  'sucking-rabbit': 'sucking rabbit vibrator rabbit vibe clitoral suction air pulse dual stimulation g spot toys sex toys pink fuchsia dual motor',
  'non-vibrating-plugs': 'non vibrating plugs anal plug butt plug jeweled silicone chrome metal contour small medium large toy sex toys flared base chest crystal',
  'rabbit-cock-ring': 'rabbit cock ring rechargeable vibrating ring penis ring stamina delay couples clitoral teaser sex toys black silicone',
  'creature-cock-ring': 'creature cock ring non vibrating stamina delay ring s-hande penis silicone toy sex toys',
  'pocket-bullet': 'bullet pocket vibe mini lipstick bullet vibrator pocket power 10 modes sex toys fuchsia black blush purple chrome',
  'contour-bullet-6inch': '6 inches bullet 6 inch bullet vibrator heart crown slim wand long vibe sex toys purple black fuchsia',
  'sleek-bullet-7inch': '7 inches bullet 7 inch bullet vibrator magnetic charger pin charger flat top slim wand long vibe sex toys metallic silver chrome gold',
  'rose-jump-egg': 'rose jump egg app controlled egg vibrator wireless bluetooth remote panty vibe kegel clit stimulator sex toys fuchsia pink',
  'african-brute': 'african brute herbal tincture tonic stamina endurance libido energy sex drive nafdac supplement wellness potion liquid oral aphrodisiac lube'
};

// ── CATALOG PAGINATION & TOUCH SWIPE LOGIC ──
let currentCatalogPage = 1;
const CATALOG_PAGE_SIZE = 12;
let currentMatchingCatalogCards = [];

export function randomizeCatalogGrid() {
  const grid = document.getElementById('products-grid');
  if (!grid) return;
  const cards = Array.from(grid.children).filter(el => el.classList.contains('product-card'));
  if (cards.length <= 1) return;
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  cards.forEach(card => grid.appendChild(card));

  if (currentMatchingCatalogCards.length) {
    const matching = new Set(currentMatchingCatalogCards);
    currentMatchingCatalogCards = cards.filter(card => matching.has(card));
    updateCatalogPage(currentCatalogPage, false);
  }
}

function updateCatalogPage(page, smoothScroll = false) {
  const totalCards = currentMatchingCatalogCards.length;
  const totalPages = Math.ceil(totalCards / CATALOG_PAGE_SIZE) || 1;
  currentCatalogPage = Math.max(1, Math.min(page, totalPages));

  const startIdx = (currentCatalogPage - 1) * CATALOG_PAGE_SIZE;
  const endIdx = startIdx + CATALOG_PAGE_SIZE;

  const grid = document.getElementById('products-grid');
  if (grid) {
    grid.classList.add('page-transitioning');
  }

  // Show only matching cards within the current page window AND reorder DOM to match active sort
  const pageFragment = grid ? document.createDocumentFragment() : null;
  currentMatchingCatalogCards.forEach((card, index) => {
    if (index >= startIdx && index < endIdx) {
      card.style.display = 'flex';
      if (pageFragment) pageFragment.appendChild(card);
    } else {
      card.style.display = 'none';
    }
  });
  if (grid && pageFragment) {
    grid.prepend(pageFragment);
  }

  setTimeout(() => {
    if (grid) grid.classList.remove('page-transitioning');
  }, 120);

  renderPaginationControls(totalPages, totalCards, startIdx, endIdx);

  if (smoothScroll && grid) {
    const rect = grid.getBoundingClientRect();
    if (rect.top < 0 || rect.top > 250) {
      const topOffset = window.pageYOffset + rect.top - 90;
      window.scrollTo({ top: topOffset, behavior: 'smooth' });
    }
  }
}

function renderPaginationControls(totalPages, totalCards, startIdx, endIdx) {
  const container = document.getElementById('products-pagination');
  const btnRow = document.getElementById('pagination-buttons-row');
  const infoEl = document.getElementById('pagination-info');
  if (!container || !btnRow) return;

  if (totalCards === 0) {
    container.style.display = 'none';
    return;
  }
  container.style.display = 'flex';

  const displayedEnd = Math.min(endIdx, totalCards);
  const displayedStart = totalCards > 0 ? startIdx + 1 : 0;
  if (infoEl) {
    infoEl.textContent = `Showing ${displayedStart} - ${displayedEnd} of ${totalCards} products · Page ${currentCatalogPage} of ${totalPages}`;
  }

  if (totalPages <= 1) {
    btnRow.innerHTML = '';
    return;
  }

  let html = '';

  // Prev Button
  const prevDisabled = currentCatalogPage === 1 ? 'disabled' : '';
  html += `<button type="button" class="page-nav-btn" data-page="${currentCatalogPage - 1}" ${prevDisabled}>&larr; Prev</button>`;

  // Smart Page Numbers with Ellipses
  const pagesToShow = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= currentCatalogPage - 1 && i <= currentCatalogPage + 1)) {
      pagesToShow.push(i);
    }
  }

  let lastP = 0;
  pagesToShow.forEach(p => {
    if (lastP && p - lastP > 1) {
      html += `<span class="pagination-ellipsis">&hellip;</span>`;
    }
    const activeClass = p === currentCatalogPage ? 'active' : '';
    html += `<button type="button" class="page-num-btn ${activeClass}" data-page="${p}">${p}</button>`;
    lastP = p;
  });

  // Next Button
  const nextDisabled = currentCatalogPage === totalPages ? 'disabled' : '';
  html += `<button type="button" class="page-nav-btn" data-page="${currentCatalogPage + 1}" ${nextDisabled}>Next &rarr;</button>`;

  btnRow.innerHTML = html;

  // Bind pagination click events
  btnRow.querySelectorAll('button[data-page]').forEach(b => {
    b.addEventListener('click', () => {
      const p = Number(b.dataset.page);
      if (!isNaN(p) && p !== currentCatalogPage) {
        updateCatalogPage(p, true);
      }
    });
  });
}

function initCatalogTouchSwipe() {
  const grid = document.getElementById('products-grid');
  if (!grid) return;

  let startX = 0;
  let startY = 0;

  grid.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }
  }, { passive: true });

  grid.addEventListener('touchend', (e) => {
    if (e.changedTouches.length === 1) {
      const diffX = e.changedTouches[0].clientX - startX;
      const diffY = e.changedTouches[0].clientY - startY;

      // Deliberate horizontal swipe
      if (Math.abs(diffX) > 48 && Math.abs(diffX) > Math.abs(diffY) * 1.3) {
        const totalCards = currentMatchingCatalogCards.length;
        const totalPages = Math.ceil(totalCards / CATALOG_PAGE_SIZE) || 1;
        if (diffX < 0 && currentCatalogPage < totalPages) {
          updateCatalogPage(currentCatalogPage + 1, true);
        } else if (diffX > 0 && currentCatalogPage > 1) {
          updateCatalogPage(currentCatalogPage - 1, true);
        }
      }
    }
  }, { passive: true });
}

function initAbujaCarousel() {
  const track = document.getElementById('abuja-carousel-track');
  const btnPrev = document.getElementById('btn-abuja-prev');
  const btnNext = document.getElementById('btn-abuja-next');
  if (!track) return;

  if (btnNext) {
    btnNext.addEventListener('click', () => {
      track.scrollBy({ left: 300, behavior: 'smooth' });
    });
  }
  if (btnPrev) {
    btnPrev.addEventListener('click', () => {
      track.scrollBy({ left: -300, behavior: 'smooth' });
    });
  }
}

// ── HOUSE OF NINA STYLE SECONDARY FILTERS & SORTING ENGINE ──
const currentFilters = {
  type: 'all',
  color: 'all',
  price: 'all',
  sort: 'featured',
  inStockOnly: false,
  savedOnly: false
};

const WISHLIST_STORAGE_KEY = 'ttv_wishlist_ids';
function getWishlistIds() {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr.filter(Boolean) : []);
  } catch (_) {
    return new Set();
  }
}
function saveWishlistIds(set) {
  try {
    localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch (_) {}
}
let wishlistIds = getWishlistIds();

const productActivity = Object.create(null);
let soldActivityPromise = null;

function getCardPrice(card) {
  const addBtn = card.querySelector('.btn-add-cart');
  if (addBtn && addBtn.dataset.price) {
    const val = parseFloat(addBtn.dataset.price);
    if (!isNaN(val) && val > 0) return val;
  }
  const priceDisplay = card.querySelector('.product-price');
  if (priceDisplay) {
    const val = parseFloat(priceDisplay.textContent.replace(/[^0-9.]/g, ''));
    if (!isNaN(val) && val > 0) return val;
  }
  return 0;
}

function checkCardColor(card, colorKey, allSearchable) {
  if (!colorKey || colorKey === 'all') return true;
  const dots = Array.from(card.querySelectorAll('.color-dot')).map(d => (d.dataset.color || '').toLowerCase()).join(' ');
  const sizePills = Array.from(card.querySelectorAll('.size-pill')).map(p => (p.dataset.size || p.textContent || '').toLowerCase()).join(' ');
  const hay = `${dots} ${sizePills} ${allSearchable}`.toLowerCase();
  if (colorKey === 'black') return /\b(black|noir|midnight|ebony|onyx|dark)\b/i.test(hay);
  if (colorKey === 'pink') return /\b(pink|blush|rose|coral|pastel)\b/i.test(hay);
  if (colorKey === 'purple') return /\b(purple|violet|fuchsia|magenta)\b/i.test(hay);
  if (colorKey === 'red') return /\b(red|crimson|ruby|scarlet)\b/i.test(hay);
  if (colorKey === 'tan') return /\b(tan|bronze|brown|flesh|nude|chocolate|almond|caramel)\b/i.test(hay);
  return hay.includes(colorKey);
}

function checkCardType(card, typeKey, allSearchable) {
  if (!typeKey || typeKey === 'all') return true;
  const cardCat = (card.dataset.category || '').toLowerCase();
  const hay = `${allSearchable} ${cardCat}`.toLowerCase();
  if (typeKey === 'suction') return /suction|air-pulse|air pulse|sucker|licking|mouth|rose|clitoral/i.test(hay);
  if (typeKey === 'thrusting') return /thrust|thrusting|wand|hammer|reciprocating/i.test(hay);
  if (typeKey === 'bullet') return /bullet|egg|kegel|stealth|finger|ring|wearable/i.test(hay);
  if (typeKey === 'dildo') return /dildo|dong|shaft|jelly|glass|strap-on|harness/i.test(hay);
  if (typeKey === 'bondage') return /bdsm|bondage|harness|restraint|cuff|gag|rope|shibari|blindfold|collar|whip/i.test(hay);
  if (typeKey === 'lube') return /lube|oil|water-based|massage|tonic|chocolate|douche|wellness/i.test(hay);
  return hay.includes(typeKey);
}

function getBaseProductId(value) {
  return String(value || '').split('__')[0].trim();
}

function getCardId(card) {
  return getBaseProductId(card.dataset.id);
}

function getCardSoldAt(card) {
  const id = getCardId(card);
  const value = card.dataset.soldAt || productActivity[id]?.soldAt || 0;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : 0;
}

function getCardUploadedAt(card) {
  const id = getCardId(card);
  const value = card.dataset.updatedAt || card.dataset.createdAt || productActivity[id]?.updatedAt || 0;
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : 0;
}

function normalizeValueBadge(rawBadge, inStock = true) {
  if (inStock === false) return 'OUT OF STOCK';
  const up = String(rawBadge || '').replace(/\s+/g, ' ').trim().toUpperCase();
  if (!up) return '';
  if (up === 'UNAVAILABLE' || up === 'OUT OF STOCK' || up === 'SOLD OUT') return 'OUT OF STOCK';
  if (up.includes('PRE-ORDER') || up.includes('PREORDER')) return 'PRE-ORDER';
  if (up.includes('ABUJA')) return up.includes('ONLY') ? 'ABUJA ONLY' : 'ABUJA EXCLUSIVE';
  if (up === 'BESTSELLER' || up === 'BEST SELLER') return 'BESTSELLER';
  return '';
}

function getCardDropRank(card) {
  if (card.dataset.isRemote === 'true') return 10000;
  const badge = (card.querySelector('.product-badge')?.textContent || '').toLowerCase();
  const sku = (card.dataset.sku || card.querySelector('.product-sku')?.textContent || '').toLowerCase();
  if (card.dataset.storeDrop === 'true' || badge.includes('drop') || sku.includes('drop')) return 5000;
  const skuNumber = parseInt(sku.match(/\d+/)?.[0] || '0', 10);
  return skuNumber > 0 ? skuNumber : 0;
}

const initialShuffleRank = new Map();
const initialCategoryRank = new Map();

function getCardShuffleRank(card) {
  const id = getCardId(card) || String(card.dataset.origIdx || '');
  if (!initialShuffleRank.has(id)) {
    initialShuffleRank.set(id, Math.random());
  }
  return initialShuffleRank.get(id);
}

function getNormalizedBrowseCategory(card) {
  const raw = (card.dataset.category || '').trim().toLowerCase();
  if (raw === 'wellness') return 'lubes';
  if (raw === 'couples') return 'games';
  return raw || 'other';
}

function getCategoryShuffleRank(cat) {
  if (!initialCategoryRank.has(cat)) {
    initialCategoryRank.set(cat, Math.random());
  }
  return initialCategoryRank.get(cat);
}

function sortCards(cards, sortKey, options = {}) {
  const originalIndex = (card) => Number(card.dataset.origIdx) || 0;
  const { shuffleAllCategories = false } = options;

  if (sortKey === 'price-low-high') {
    cards.sort((a, b) => (getCardPrice(a) - getCardPrice(b)) || (originalIndex(a) - originalIndex(b)));
  } else if (sortKey === 'price-high-low') {
    cards.sort((a, b) => (getCardPrice(b) - getCardPrice(a)) || (originalIndex(a) - originalIndex(b)));
  } else if (sortKey === 'newest') {
    cards.sort((a, b) => {
      const uploadedDiff = getCardUploadedAt(b) - getCardUploadedAt(a);
      if (uploadedDiff !== 0) return uploadedDiff;
      const dropDiff = getCardDropRank(b) - getCardDropRank(a);
      if (dropDiff !== 0) return dropDiff;
      return originalIndex(b) - originalIndex(a);
    });
  } else if (shuffleAllCategories) {
    // Stable per-page-load random shuffle that guarantees Page 1 mixes all categories at random
    const byCat = new Map();
    cards.forEach((card) => {
      const cat = getNormalizedBrowseCategory(card);
      if (!byCat.has(cat)) byCat.set(cat, []);
      byCat.get(cat).push(card);
    });
    const orderedCats = Array.from(byCat.keys()).sort((a, b) => getCategoryShuffleRank(a) - getCategoryShuffleRank(b));
    orderedCats.forEach((cat) => {
      byCat.get(cat).sort((a, b) => getCardShuffleRank(a) - getCardShuffleRank(b));
    });

    const featuredFirstWave = [];
    const remaining = [];
    orderedCats.forEach((cat) => {
      const list = byCat.get(cat);
      if (list.length > 0) featuredFirstWave.push(list[0]);
      for (let i = 1; i < list.length; i++) remaining.push(list[i]);
    });
    remaining.sort((a, b) => getCardShuffleRank(a) - getCardShuffleRank(b));

    const combined = [...featuredFirstWave, ...remaining];
    cards.length = 0;
    cards.push(...combined);
  } else {
    cards.sort((a, b) => {
      const soldDiff = getCardSoldAt(b) - getCardSoldAt(a);
      if (soldDiff !== 0) return soldDiff;
      const uploadedDiff = getCardUploadedAt(b) - getCardUploadedAt(a);
      if (uploadedDiff !== 0) return uploadedDiff;
      return originalIndex(a) - originalIndex(b);
    });
  }
}

function applySoldActivityToCards() {
  document.querySelectorAll('#products-grid .product-card, #abuja-carousel-track .product-card').forEach((card) => {
    const id = getCardId(card);
    const title = (card.querySelector('.product-name')?.textContent || '').replace(/\([^)]*\)/g, '').trim().toLowerCase();
    const soldAt = productActivity[id]?.soldAt || productActivity[`title:${title}`]?.soldAt;
    if (soldAt) card.dataset.soldAt = soldAt;
  });
}

async function loadProductSoldActivity() {
  if (!soldActivityPromise) {
    soldActivityPromise = (async () => {
      let orders = [];
      try {
        const res = await getSupabaseOrders();
        orders = Array.isArray(res?.data) ? res.data : [];
      } catch (err) {
        console.info('[Catalog] Could not load sold activity:', err.message);
      }

      orders.forEach((order) => {
        const parsedSoldAt = Date.parse(order.created_at || order.createdAt || order.updated_at || 0);
        if (!Number.isFinite(parsedSoldAt)) return;
        const soldAt = new Date(parsedSoldAt).toISOString();
        const items = Array.isArray(order.items) ? order.items : [];

        items.forEach((item) => {
          if (!item || typeof item !== 'object') return;
          const id = item.id || item.product_id || item.productId;
          if (id) {
            const key = getBaseProductId(id);
            if (!productActivity[key] || Date.parse(productActivity[key].soldAt || 0) < parsedSoldAt) {
              productActivity[key] = { ...(productActivity[key] || {}), soldAt };
            }
          }
          const title = String(item.title || item.name || '').replace(/\([^)]*\)/g, '').trim().toLowerCase();
          if (title) {
            const titleKey = `title:${title}`;
            if (!productActivity[titleKey] || Date.parse(productActivity[titleKey].soldAt || 0) < parsedSoldAt) {
              productActivity[titleKey] = { ...(productActivity[titleKey] || {}), soldAt };
            }
          }
        });
      });
    })();
  }

  await soldActivityPromise;
  applySoldActivityToCards();
  if (currentMatchingCatalogCards.length) filterProducts(false);
}

function filterProducts(resetPage = true) {
  const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
  const activeBtn = document.querySelector('.filter-btn.active');
  const activeCategory = activeBtn ? activeBtn.dataset.filter : 'all';

  if (searchClearBtn) {
    searchClearBtn.style.display = query ? 'block' : 'none';
  }

  const catalogCards = document.querySelectorAll('#products-grid .product-card');
  const abujaCards = document.querySelectorAll('#abuja-carousel-track .product-card');

  // Tag original card indices for Featured sort stability
  catalogCards.forEach((card, idx) => {
    if (card.dataset.origIdx === undefined || card.dataset.origIdx === '') card.dataset.origIdx = idx;
  });

  currentMatchingCatalogCards = [];
  let visibleAbujaCount = 0;

  catalogCards.forEach((card) => {
    const cardCat = (card.dataset.category || '').trim().toLowerCase();
    const cardId = card.dataset.id || '';
    if (cardId === 'crystal-glass-plugs' || cardId === 'crystal-glass-bubble-plugs' || cardId === 'crystal-dual-dildo' || cardId === 'sweet-hammer-vibe' || cardId === 'escapade-expert-dildo' || cardId === 'dual-rose-stem-vibe' || cardId === 'motorized-dual-cock-ring') {
      card.remove();
      return;
    }
    const generalTerms = (GENERAL_PRODUCT_TERMS[cardId] || '').toLowerCase();
    const cardKeywords = (card.dataset.keywords || '').toLowerCase();
    const name = (card.querySelector('.product-name')?.textContent || '').toLowerCase();
    const sku = (card.dataset.sku || card.querySelector('.product-sku')?.textContent || '').toLowerCase();
    const line = (card.querySelector('.product-line')?.textContent || '').toLowerCase();
    const colors = Array.from(card.querySelectorAll('.color-dot')).map(d => (d.dataset.color || '').toLowerCase()).join(' ');

    const allSearchable = `${name} ${sku} ${line} ${cardKeywords} ${generalTerms} ${colors} ${cardCat}`;
    const matchesSearch = !query || allSearchable.includes(query);
    const matchesCat = (
      activeCategory === 'all' || !activeCategory ||
      cardCat === activeCategory ||
      (activeCategory === 'lubes' && (cardCat === 'lubes' || cardCat === 'wellness')) ||
      (activeCategory === 'abuja' && (card.dataset.region === 'abuja' || (card.dataset.keywords || '').includes('abuja'))) ||
      (activeCategory === 'games' && (cardCat === 'games' || cardCat === 'couples'))
    );

    const cardPrice = getCardPrice(card);
    const matchesPrice = (
      currentFilters.price === 'all' ||
      (currentFilters.price === 'under-20k' && cardPrice < 20000) ||
      (currentFilters.price === '20k-35k' && cardPrice >= 20000 && cardPrice <= 35000) ||
      (currentFilters.price === '35k-50k' && cardPrice > 35000 && cardPrice <= 50000) ||
      (currentFilters.price === 'above-50k' && cardPrice > 50000)
    );

    const matchesColor = checkCardColor(card, currentFilters.color, allSearchable);
    const matchesType = checkCardType(card, currentFilters.type, allSearchable);
    const isCardUnavailable = card.dataset.inStock === 'false' || Boolean(card.querySelector('.btn-unavailable, .btn-card-waitlist'));
    const matchesStock = !currentFilters.inStockOnly || !isCardUnavailable;
    const matchesSaved = !currentFilters.savedOnly || wishlistIds.has(cardId);

    if (matchesSearch && matchesCat && matchesPrice && matchesColor && matchesType && matchesStock && matchesSaved) {
      currentMatchingCatalogCards.push(card);
    } else {
      card.style.display = 'none';
    }
  });

  // Sort matching cards (shuffle all categories at random on initial unfiltered Shop load)
  const isUnfilteredAllCategories = (!activeCategory || activeCategory === 'all')
    && !query
    && currentFilters.type === 'all'
    && currentFilters.color === 'all'
    && currentFilters.price === 'all'
    && !currentFilters.inStockOnly
    && !currentFilters.savedOnly;
  sortCards(currentMatchingCatalogCards, currentFilters.sort, {
    shuffleAllCategories: isUnfilteredAllCategories && currentFilters.sort === 'featured'
  });

  // Filter cards in Abuja carousel track
  abujaCards.forEach((card) => {
    const cardCat = (card.dataset.category || '').trim().toLowerCase();
    const cardId = card.dataset.id || '';
    const generalTerms = (GENERAL_PRODUCT_TERMS[cardId] || '').toLowerCase();
    const cardKeywords = (card.dataset.keywords || '').toLowerCase();
    const name = (card.querySelector('.product-name')?.textContent || '').toLowerCase();
    const sku = (card.dataset.sku || card.querySelector('.product-sku')?.textContent || '').toLowerCase();
    const colors = Array.from(card.querySelectorAll('.color-dot')).map(d => (d.dataset.color || '').toLowerCase()).join(' ');

    const allSearchable = `${name} ${sku} ${cardKeywords} ${generalTerms} ${colors} ${cardCat}`;
    const matchesSearch = !query || allSearchable.includes(query);
    const matchesCat = (
      activeCategory === 'all' || !activeCategory ||
      activeCategory === 'abuja' ||
      cardCat === activeCategory ||
      (activeCategory === 'lubes' && (cardCat === 'lubes' || cardCat === 'wellness')) ||
      (activeCategory === 'games' && (cardCat === 'games' || cardCat === 'couples'))
    );
    const cardPrice = getCardPrice(card);
    const matchesPrice = (
      currentFilters.price === 'all' ||
      (currentFilters.price === 'under-20k' && cardPrice < 20000) ||
      (currentFilters.price === '20k-35k' && cardPrice >= 20000 && cardPrice <= 35000) ||
      (currentFilters.price === '35k-50k' && cardPrice > 35000 && cardPrice <= 50000) ||
      (currentFilters.price === 'above-50k' && cardPrice > 50000)
    );
    const matchesColor = checkCardColor(card, currentFilters.color, allSearchable);
    const matchesType = checkCardType(card, currentFilters.type, allSearchable);
    const isCardUnavailable = card.dataset.inStock === 'false' || Boolean(card.querySelector('.btn-unavailable, .btn-card-waitlist'));
    const matchesStock = !currentFilters.inStockOnly || !isCardUnavailable;
    const matchesSaved = !currentFilters.savedOnly || wishlistIds.has(cardId);

    if (matchesSearch && matchesCat && matchesPrice && matchesColor && matchesType && matchesStock && matchesSaved) {
      card.style.display = 'flex';
      visibleAbujaCount++;
    } else {
      card.style.display = 'none';
    }
  });

  const hasAnyActiveFilter = Boolean(
    query ||
    (activeCategory && activeCategory !== 'all') ||
    currentFilters.type !== 'all' ||
    currentFilters.color !== 'all' ||
    currentFilters.price !== 'all' ||
    currentFilters.inStockOnly ||
    currentFilters.savedOnly
  );

  const abujaSection = document.getElementById('abuja');
  if (abujaSection) {
    if (visibleAbujaCount === 0 && hasAnyActiveFilter) {
      abujaSection.style.display = 'none';
    } else {
      abujaSection.style.display = 'block';
    }
  }

  const totalVisible = currentMatchingCatalogCards.length + visibleAbujaCount;

  if (searchNoResults) {
    if (totalVisible === 0) {
      searchNoResults.removeAttribute('hidden');
      searchNoResults.style.display = 'block';
      const noResultsIcon = document.getElementById('no-results-icon');
      const noResultsTitle = document.getElementById('no-results-title');
      const noResultsDesc = document.getElementById('no-results-desc');
      const smartBtn = document.getElementById('btn-empty-smart-action');
      const resetBtn = document.getElementById('btn-reset-search');

      const icons = {
        heart: '<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
        stock: '<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
        search: '<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
        filter: '<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><line x1="21" y1="4" x2="14" y2="4"/><line x1="10" y1="4" x2="3" y2="4"/><line x1="21" y1="12" x2="12" y2="12"/><line x1="8" y1="12" x2="3" y2="12"/><line x1="21" y1="20" x2="16" y2="20"/><line x1="12" y1="20" x2="3" y2="20"/><line x1="14" y1="2" x2="14" y2="6"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="16" y1="18" x2="16" y2="22"/></svg>',
        category: '<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>'
      };

      const catName = activeCategory === 'bdsm' ? 'BDSM' : (activeCategory ? activeCategory.charAt(0).toUpperCase() + activeCategory.slice(1) : 'All');
      const safeQuery = query.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const activeLabels = [];
      if (activeCategory && activeCategory !== 'all') activeLabels.push(catName);
      if (currentFilters.type !== 'all') {
        const lbl = document.querySelector('#dropdown-type .trigger-label')?.textContent?.trim() || currentFilters.type;
        activeLabels.push(`Type: ${lbl}`);
      }
      if (currentFilters.color !== 'all') {
        const lbl = document.querySelector('#dropdown-color .trigger-label')?.textContent?.trim() || currentFilters.color;
        activeLabels.push(`Colour: ${lbl}`);
      }
      if (currentFilters.price !== 'all') {
        const lbl = document.querySelector('#dropdown-price .trigger-label')?.textContent?.trim() || currentFilters.price;
        activeLabels.push(`Price: ${lbl}`);
      }
      if (currentFilters.inStockOnly) activeLabels.push('In Stock');

      const setSmartAction = (label, handler) => {
        if (!smartBtn) return;
        if (!label || !handler) {
          smartBtn.setAttribute('hidden', '');
          smartBtn.style.display = 'none';
          smartBtn.onclick = null;
          if (resetBtn) resetBtn.className = 'btn btn-black btn-md';
          return;
        }
        smartBtn.textContent = label;
        smartBtn.removeAttribute('hidden');
        smartBtn.style.display = 'inline-flex';
        smartBtn.onclick = handler;
        if (resetBtn) resetBtn.className = 'btn btn-md saved-secondary-cta';
      };

      const hasSecondaryFilters = currentFilters.type !== 'all' || currentFilters.color !== 'all' || currentFilters.price !== 'all';

      if (currentFilters.savedOnly && wishlistIds.size === 0) {
        if (noResultsIcon) noResultsIcon.innerHTML = icons.heart;
        if (noResultsTitle) noResultsTitle.textContent = 'No saved pieces yet.';
        if (noResultsDesc) noResultsDesc.innerHTML = 'Tap the heart icon on any piece while browsing to build a private shortlist on this device.';
        setSmartAction(null, null);
        if (resetBtn) resetBtn.textContent = 'Browse All Products';
      } else if (currentFilters.savedOnly && wishlistIds.size > 0) {
        if (noResultsIcon) noResultsIcon.innerHTML = icons.heart;
        if (noResultsTitle) noResultsTitle.textContent = 'None of your saved pieces match these filters.';
        const countWord = wishlistIds.size === 1 ? 'piece' : 'pieces';
        if (noResultsDesc) noResultsDesc.innerHTML = `You have <strong>${wishlistIds.size} saved ${countWord}</strong> outside this filter view.`;
        setSmartAction(`Show All Saved (${wishlistIds.size})`, () => {
          if (typeof window.resetAllCatalogFilters === 'function') window.resetAllCatalogFilters(true);
          const btnSaved = document.getElementById('btn-saved-filter');
          if (btnSaved) btnSaved.click();
        });
        if (resetBtn) resetBtn.textContent = 'Reset All Filters';
      } else if (currentFilters.inStockOnly) {
        if (noResultsIcon) noResultsIcon.innerHTML = icons.stock;
        if (noResultsTitle) noResultsTitle.textContent = 'Everything here is currently out of stock.';
        if (noResultsDesc) noResultsDesc.innerHTML = 'Toggle off <strong>In Stock</strong> to view restocking pieces and join the waitlist, or widen your filters.';
        setSmartAction('Include Out-of-Stock', () => {
          const btnStock = document.getElementById('btn-instock-toggle');
          if (btnStock) btnStock.click();
        });
        if (resetBtn) resetBtn.textContent = 'Reset All Filters';
      } else if (query && (activeLabels.length > 0)) {
        if (noResultsIcon) noResultsIcon.innerHTML = icons.search;
        if (noResultsTitle) noResultsTitle.textContent = `No "${query}" in ${activeLabels.join(' · ')}.`;
        if (noResultsDesc) noResultsDesc.innerHTML = 'Try searching across the full shop or clear your filters to keep exploring.';
        setSmartAction('Search All Products', () => {
          const keepQ = searchInput ? searchInput.value : '';
          if (typeof window.resetAllCatalogFilters === 'function') window.resetAllCatalogFilters(false);
          if (searchInput) searchInput.value = keepQ;
          filterProducts(true);
        });
        if (resetBtn) resetBtn.textContent = 'Clear All';
      } else if (query) {
        if (noResultsIcon) noResultsIcon.innerHTML = icons.search;
        if (noResultsTitle) noResultsTitle.textContent = `No matches for "${query}".`;
        if (noResultsDesc) noResultsDesc.innerHTML = `Check the spelling or try searching for <strong>rose</strong>, <strong>wand</strong>, <strong>lingerie</strong>, <strong>bondage</strong>, or <strong>lube</strong>.`;
        setSmartAction(null, null);
        if (resetBtn) resetBtn.textContent = 'Clear Search';
      } else if (hasSecondaryFilters) {
        if (noResultsIcon) noResultsIcon.innerHTML = icons.filter;
        if (noResultsTitle) noResultsTitle.textContent = 'No pieces match those filters.';
        const safeLabels = activeLabels.map((l) => l.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')).join(' · ');
        if (noResultsDesc) noResultsDesc.innerHTML = `Nothing matched <strong>${safeLabels}</strong>. Try loosening a filter or browsing the full collection.`;
        setSmartAction(null, null);
        if (resetBtn) resetBtn.textContent = 'Clear Filters';
      } else {
        if (noResultsIcon) noResultsIcon.innerHTML = icons.category;
        if (noResultsTitle) noResultsTitle.textContent = `Restocking ${catName}.`;
        if (noResultsDesc) noResultsDesc.innerHTML = `Our <strong>${catName}</strong> collection is being refreshed right now. Browse the rest of the shop in the meantime.`;
        setSmartAction(null, null);
        if (resetBtn) resetBtn.textContent = 'Browse All Products';
      }
    } else {
      searchNoResults.setAttribute('hidden', '');
      searchNoResults.style.display = 'none';
    }
  }

  if (searchCount) {
    const totalAllCards = catalogCards.length + abujaCards.length;
    searchCount.textContent = `Showing ${totalVisible} of ${totalAllCards} products`;
  }

  // Display page 1 of paginated matching catalog cards
  updateCatalogPage(resetPage ? 1 : currentCatalogPage, false);
}

function applyProductFilter(category) {
  const allBtns = document.querySelectorAll('.filter-btn');
  allBtns.forEach((b) => {
    b.classList.toggle('active', b.dataset.filter === category);
  });
  if (document.getElementById('products-grid')) {
    try { sessionStorage.setItem('ttv_products_active_cat', category || 'all'); } catch (_) {}
  }
  if (typeof updateFilterBadgeAndClear === 'function') {
    updateFilterBadgeAndClear();
  }
  filterProducts(true);
}

// Restore saved category filter on products.html ONLY when returning directly from a product detail page
if (document.getElementById('products-grid')) {
  try {
    const cameFromProductDetail = /\/products\/[^/?#]+/i.test(document.referrer || '');
    const savedCat = cameFromProductDetail ? sessionStorage.getItem('ttv_products_active_cat') : null;
    if (!cameFromProductDetail) {
      sessionStorage.removeItem('ttv_products_active_cat');
    }
    if (savedCat && savedCat !== 'all' && document.querySelector(`.filter-btn[data-filter="${savedCat}"]`)) {
      requestAnimationFrame(() => applyProductFilter(savedCat));
    }
  } catch (_) {}
}

document.querySelectorAll('.filter-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const isAlreadyActive = btn.classList.contains('active');
    if (isAlreadyActive && btn.dataset.filter !== 'all') {
      applyProductFilter('all');
    } else {
      applyProductFilter(btn.dataset.filter);
    }
  });
});

initCatalogTouchSwipe();
initAbujaCarousel();
initCollectionToolbar();

function initCollectionToolbar() {
  const toolbar = document.getElementById('collection-toolbar');
  if (!toolbar) return;

  const btnToggle = document.getElementById('btn-filters-toggle');
  const group = document.getElementById('toolbar-dropdown-group');
  const activeCountBadge = document.getElementById('filter-active-count');
  const btnClear = document.getElementById('btn-clear-filters');
  const sortLabel = document.getElementById('active-sort-label');

  // Toggle secondary filter dropdowns (Type, Colour, Price) - closed by default on desktop & mobile
  if (btnToggle && group) {
    group.classList.add('is-collapsed');
    btnToggle.classList.remove('active');
    btnToggle.setAttribute('aria-expanded', 'false');

    btnToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const isCollapsed = group.classList.toggle('is-collapsed');
      group.classList.remove('desktop-hidden');
      btnToggle.classList.toggle('active', !isCollapsed);
      btnToggle.setAttribute('aria-expanded', (!isCollapsed).toString());
    });
  }

  // Close all open dropdown menus in toolbar
  function closeAllDropdowns() {
    toolbar.querySelectorAll('.toolbar-dropdown-menu').forEach((menu) => {
      menu.setAttribute('hidden', '');
    });
    toolbar.querySelectorAll('.toolbar-dropdown-trigger, .toolbar-sort-trigger').forEach((btn) => {
      btn.setAttribute('aria-expanded', 'false');
    });
    toolbar.querySelectorAll('.toolbar-dropdown').forEach((d) => {
      d.classList.remove('is-open');
    });
  }

  // Toggle dropdown menus on trigger click
  toolbar.querySelectorAll('.toolbar-dropdown-trigger, .toolbar-sort-trigger').forEach((trigger) => {
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const dropdown = trigger.closest('.toolbar-dropdown');
      const menu = dropdown ? dropdown.querySelector('.toolbar-dropdown-menu') : null;
      if (!menu) return;

      const isHidden = menu.hasAttribute('hidden');
      closeAllDropdowns();
      if (isHidden) {
        menu.removeAttribute('hidden');
        trigger.setAttribute('aria-expanded', 'true');
        dropdown.classList.add('is-open');
      }
    });
  });

  // Close menus on outside click
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.toolbar-dropdown')) {
      closeAllDropdowns();
    }
  });

  // Helper to update active filters count badge & clear button
  function updateFilterBadgeAndClear() {
    let count = 0;
    const activeCatBtn = document.querySelector('.filter-btn.active');
    if (activeCatBtn && activeCatBtn.dataset.filter && activeCatBtn.dataset.filter !== 'all') {
      count++;
    }
    if (currentFilters.type && currentFilters.type !== 'all') count++;
    if (currentFilters.color && currentFilters.color !== 'all') count++;
    if (currentFilters.price && currentFilters.price !== 'all') count++;
    if (currentFilters.inStockOnly) count++;
    if (currentFilters.savedOnly) count++;

    if (activeCountBadge) {
      if (count > 0) {
        activeCountBadge.textContent = count;
        activeCountBadge.classList.add('is-visible');
        activeCountBadge.style.display = 'inline-flex';
      } else {
        activeCountBadge.textContent = '0';
        activeCountBadge.classList.remove('is-visible');
        activeCountBadge.style.display = 'none';
      }
    }
    if (btnToggle) {
      btnToggle.classList.toggle('has-filter', count > 0);
    }
    if (btnClear) {
      btnClear.style.display = count > 0 ? 'inline-flex' : 'none';
    }
  }

  // Secondary Filter Dropdowns (Type, Color, Price)
  const filterConfigs = [
    { id: 'dropdown-type', key: 'type', defaultLabel: 'Type', dataAttr: 'type' },
    { id: 'dropdown-color', key: 'color', defaultLabel: 'Colour', dataAttr: 'color' },
    { id: 'dropdown-price', key: 'price', defaultLabel: 'Price', dataAttr: 'price' }
  ];

  filterConfigs.forEach(({ id, key, defaultLabel, dataAttr }) => {
    const dd = document.getElementById(id);
    if (!dd) return;
    const trigger = dd.querySelector('.toolbar-dropdown-trigger');
    const labelSpan = trigger?.querySelector('.trigger-label');
    const items = dd.querySelectorAll('.dropdown-item');

    items.forEach((item) => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const val = item.dataset[dataAttr] || 'all';
        currentFilters[key] = val;

        items.forEach((i) => i.classList.remove('active'));
        item.classList.add('active');

        if (labelSpan) {
          labelSpan.textContent = val === 'all' ? defaultLabel : item.textContent.trim();
        }
        if (trigger) {
          trigger.classList.toggle('has-filter', val !== 'all');
        }

        closeAllDropdowns();
        updateFilterBadgeAndClear();
        filterProducts(true);
      });
    });
  });

  // Sort Dropdown
  const sortDd = document.getElementById('dropdown-sort');
  if (sortDd) {
    const sortItems = sortDd.querySelectorAll('.dropdown-item');
    sortItems.forEach((item) => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const sortVal = item.dataset.sort || 'featured';
        currentFilters.sort = sortVal;

        sortItems.forEach((i) => i.classList.remove('active'));
        item.classList.add('active');

        if (sortLabel) {
          sortLabel.textContent = item.textContent.trim();
        }

        closeAllDropdowns();
        filterProducts(true);
      });
    });
  }

  const btnInStockToggle = document.getElementById('btn-instock-toggle');
  if (btnInStockToggle) {
    btnInStockToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      currentFilters.inStockOnly = !currentFilters.inStockOnly;
      btnInStockToggle.classList.toggle('active', currentFilters.inStockOnly);
      btnInStockToggle.setAttribute('aria-pressed', String(currentFilters.inStockOnly));
      updateFilterBadgeAndClear();
      filterProducts(true);
    });
  }

  const btnSavedFilter = document.getElementById('btn-saved-filter');
  if (btnSavedFilter) {
    btnSavedFilter.addEventListener('click', (e) => {
      e.stopPropagation();
      currentFilters.savedOnly = !currentFilters.savedOnly;
      btnSavedFilter.classList.toggle('active', currentFilters.savedOnly);
      btnSavedFilter.setAttribute('aria-pressed', String(currentFilters.savedOnly));
      updateFilterBadgeAndClear();
      filterProducts(true);
    });
  }

  function resetAllCatalogFilters(clearSearch = false) {
    currentFilters.type = 'all';
    currentFilters.color = 'all';
    currentFilters.price = 'all';
    currentFilters.inStockOnly = false;
    currentFilters.savedOnly = false;
    if (btnInStockToggle) {
      btnInStockToggle.classList.remove('active');
      btnInStockToggle.setAttribute('aria-pressed', 'false');
    }
    if (btnSavedFilter) {
      btnSavedFilter.classList.remove('active');
      btnSavedFilter.setAttribute('aria-pressed', 'false');
    }

    filterConfigs.forEach(({ id, defaultLabel, dataAttr }) => {
      const dd = document.getElementById(id);
      if (!dd) return;
      const trigger = dd.querySelector('.toolbar-dropdown-trigger');
      const labelSpan = trigger?.querySelector('.trigger-label');
      if (labelSpan) labelSpan.textContent = defaultLabel;
      if (trigger) trigger.classList.remove('has-filter');

      const items = dd.querySelectorAll('.dropdown-item');
      items.forEach((item) => {
        item.classList.toggle('active', (item.dataset[dataAttr] || 'all') === 'all');
      });
    });

    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    try { sessionStorage.removeItem('ttv_products_active_cat'); } catch (_) {}

    closeAllDropdowns();
    updateFilterBadgeAndClear();
    if (clearSearch && searchInput) searchInput.value = '';
    if (clearSearch && searchInput) {
      searchInput.closest('.collection-search-wrap')?.classList.remove('is-mobile-open');
      clearSearchQueryFromUrl();
    }
    filterProducts(true);
  }

  window.resetAllCatalogFilters = resetAllCatalogFilters;

  // Clear Filters Button
  if (btnClear) {
    btnClear.addEventListener('click', (e) => {
      e.stopPropagation();
      resetAllCatalogFilters(false);
    });
  }
}

function clearSearchQueryFromUrl() {
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('q') || url.searchParams.has('search')) {
      url.searchParams.delete('q');
      url.searchParams.delete('search');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    }
  } catch (_) {}
}

if (searchInput) {
  searchInput.addEventListener('input', () => {
    if (!searchInput.value.trim()) clearSearchQueryFromUrl();
    filterProducts();
  });
}
if (searchClearBtn) {
  searchClearBtn.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    const searchWrap = searchInput?.closest('.collection-search-wrap');
    if (searchWrap) searchWrap.classList.remove('is-mobile-open');
    clearSearchQueryFromUrl();
    filterProducts();
  });
}
if (btnResetSearch) {
  btnResetSearch.addEventListener('click', () => {
    if (typeof window.resetAllCatalogFilters === 'function') {
      window.resetAllCatalogFilters(true);
    } else {
      if (searchInput) searchInput.value = '';
      clearSearchQueryFromUrl();
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      try { sessionStorage.removeItem('ttv_products_active_cat'); } catch (_) {}
      filterProducts();
    }
  });
}

// URL Query Parameter filter & search auto-activation
const urlParams = new URLSearchParams(window.location.search);
const initialQuery = (urlParams.get('q') || '').trim();
if (initialQuery && searchInput) {
  searchInput.value = initialQuery;
  const searchWrap = searchInput.closest('.collection-search-wrap');
  if (searchWrap) searchWrap.classList.add('is-mobile-open');
  // Consume ?q= once so refreshing the Shop page resets cleanly instead of sticking on the old query
  clearSearchQueryFromUrl();
} else if (searchInput) {
  // Prevent browser form-state restoration from leaving an old query in the field on refresh
  searchInput.value = '';
  const searchWrap = searchInput.closest('.collection-search-wrap');
  if (searchWrap) searchWrap.classList.remove('is-mobile-open');
}
if (urlParams.get('search') === 'open' && searchInput) {
  setTimeout(() => {
    if (window.innerWidth <= 768) {
      const navSearchBtn = document.getElementById('btn-search-nav');
      if (navSearchBtn) navSearchBtn.click();
    } else {
      searchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      searchInput.focus();
    }
  }, 220);
}
const initialType = (urlParams.get('type') || '').trim().toLowerCase();
const initialFilter = urlParams.get('filter') || urlParams.get('cat') || urlParams.get('category');
if (initialFilter) {
  let targetCategory = initialFilter.toLowerCase();
  const matchBtn = Array.from(document.querySelectorAll('.filter-btn')).find(b => {
    const f = b.dataset.filter;
    return f === targetCategory ||
      (targetCategory === 'lingerie' && f === 'lingerie') ||
      (targetCategory === 'lubes' && (f === 'wellness' || f === 'lubes')) ||
      (targetCategory === 'wellness' && (f === 'wellness' || f === 'lubes')) ||
      (targetCategory === 'bdsm' && (f === 'accessories' || f === 'bdsm')) ||
      (targetCategory === 'accessories' && (f === 'accessories' || f === 'bdsm')) ||
      (targetCategory === 'games' && (f === 'games' || f === 'card-games')) ||
      (targetCategory === 'card-games' && (f === 'games' || f === 'card-games'));
  });

  if (matchBtn) {
    applyProductFilter(matchBtn.dataset.filter);
  } else {
    applyProductFilter('all');
  }
} else {
  applyProductFilter('all');
}

if (initialType) {
  const typeItem = document.querySelector(`#dropdown-type .dropdown-item[data-type="${CSS.escape(initialType)}"]`);
  if (typeItem) typeItem.click();
}

loadProductSoldActivity();

// Interactive Finish / Color Dots
document.querySelectorAll('.color-selector, .color-row').forEach((selector) => {
  const dots = selector.querySelectorAll('.color-dot');
  const label = selector.querySelector('.selected-color-name, .color-name');
  const card = selector.closest('.product-card');
  const cardImg = card?.querySelector('.product-img');
  const addBtn = card?.querySelector('.btn-add-cart');

  dots.forEach((dot) => {
    dot.addEventListener('click', (e) => {
      e.stopPropagation();
      dots.forEach((d) => d.classList.remove('active'));
      dot.classList.add('active');
      const chosenColor = dot.dataset.color;
      if (label && chosenColor) label.textContent = chosenColor;
      

      // Update card preview image if color dot has an individual image
      if (dot.dataset.img && cardImg) {
        cardImg.src = dot.dataset.img;
        if (addBtn) {
          addBtn.dataset.img = dot.dataset.img;
        }
      }

      // Update addBtn dataset and title
      if (addBtn && chosenColor) {
        addBtn.dataset.selectedColor = chosenColor;
        const activeSizePill = card?.querySelector('.size-pill.active');
        const activeSize = activeSizePill?.dataset.size || activeSizePill?.textContent.trim();
        const baseTitle = (addBtn.dataset.baseTitle || addBtn.dataset.title || '').replace(/\s*\([^)]*\)$/, '').trim();
        if (!addBtn.dataset.baseTitle) addBtn.dataset.baseTitle = baseTitle;
        if (activeSize) {
          addBtn.dataset.title = `${baseTitle} (${activeSize} ${chosenColor})`;
        } else {
          addBtn.dataset.title = `${baseTitle} (${chosenColor})`;
        }
      }
    });
  });
});

// Interactive Size Pills on Product & Bundle Cards
document.querySelectorAll('.product-card, .bundle-card').forEach((card) => {
  const sizePills = card.querySelectorAll('.size-pill');
  const priceDisplay = card.querySelector('.product-price');
  const addBtn = card.querySelector('.btn-add-cart');
  const sizeLabel = card.querySelector('.color-name');
  const cardImg = card.querySelector('.product-img');

  sizePills.forEach((pill) => {
    pill.addEventListener('click', (e) => {
      e.stopPropagation();
      sizePills.forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');

      const chosenSize = pill.dataset.size || pill.textContent.trim();

      // If variant has a preview image
      if (pill.dataset.img) {
        if (cardImg) cardImg.src = pill.dataset.img;
        if (addBtn) addBtn.dataset.img = pill.dataset.img;
      }

      const baseTitle = (addBtn?.dataset.baseTitle || addBtn?.dataset.title || '').replace(/\s*\([^)]*\)$/, '').trim();
      if (addBtn && !addBtn.dataset.baseTitle) addBtn.dataset.baseTitle = baseTitle;
      const activeColor = card.querySelector('.color-dot.active')?.dataset.color;

      // If size pill has a specific price (like dildo 6" vs 7" or plugs S vs M vs L)
      if (pill.dataset.price) {
        const newPrice = parseInt(pill.dataset.price, 10);
        const newPriceStr = pill.dataset.pricestr || ('₦' + newPrice.toLocaleString());
        if (priceDisplay) {
          priceDisplay.textContent = newPriceStr;
        }
        if (addBtn) {
          addBtn.dataset.price = newPrice;
          addBtn.dataset.pricestr = newPriceStr;
          addBtn.dataset.selectedSize = chosenSize;
          if (activeColor) {
            addBtn.dataset.title = `${baseTitle} (${chosenSize} ${activeColor})`;
          } else {
            addBtn.dataset.title = `${baseTitle} (${chosenSize})`;
          }
        }
      } else {
        // Lingerie, variant, or bottle size
        if (addBtn) {
          addBtn.dataset.selectedSize = chosenSize;
          if (activeColor) {
            addBtn.dataset.title = `${baseTitle} (${chosenSize} ${activeColor})`;
          } else {
            addBtn.dataset.title = `${baseTitle} (${chosenSize})`;
          }
        }
      }

      // Update card size text label if present and card has no color dots
      if (sizeLabel && !card.querySelector('.color-dot')) {
        if (chosenSize === 'Sucker' || chosenSize === 'Licker') {
          sizeLabel.textContent = `Variant: ${chosenSize}`;
        } else {
          sizeLabel.textContent = chosenSize.startsWith('Size') ? chosenSize : `Size: ${chosenSize}`;
        }
      }
    });
  });
});

// ================= 6. PRODUCT QUICK VIEW MODAL =================
const quickviewModal = document.getElementById('quickview-modal');
if (quickviewModal) quickviewModal.style.display = 'none';
const btnCloseModal = document.getElementById('btn-close-modal');
const qvImg = document.getElementById('qv-img');
const qvVideo = document.getElementById('qv-video');
const qvThumbs = document.getElementById('qv-thumbs');
const qvBadge = document.getElementById('qv-badge');
const qvTitle = document.getElementById('qv-title');
const qvPrice = document.getElementById('qv-price');
const qvDesc = document.getElementById('qv-desc');
const qvMaterial = document.getElementById('qv-material');
const qvAcoustics = document.getElementById('qv-acoustics');
const qvSpecs = document.getElementById('qv-specs');
const qvBtnAdd = document.getElementById('qv-btn-add');
let currentQvProduct = null;

// Build an optimised /product-image URL (optionally width-limited and versioned).
const supabaseMediaUrl = (id, index = 0, version = '') => {
  const params = [];
  if (index > 0) params.push('i=' + index);
  if (version) params.push('v=' + encodeURIComponent(version));
  return '/product-image/' + encodeURIComponent(id) + (params.length ? '?' + params.join('&') : '');
};

// Downscale remote product images for thumbnails; leave local/data URLs untouched.
const thumbImageUrl = (src, width = 240) => {
  if (!src || !/^\/product-image\//.test(src)) return src;
  return src + (src.includes('?') ? '&' : '?') + 'w=' + width;
};

// Resolve the photo that represents a colour variant: explicit image first,
// then the image at imgIndex (auto by upload order when no index is set).
const resolveVariantImage = (variant, images, position) => {
  if (!variant) return '';
  const explicit = (variant.img && !/^data:/i.test(String(variant.img))) ? String(variant.img) : '';
  if (explicit) return explicit;
  if (!Array.isArray(images) || images.length === 0) return '';
  const index = Number.isInteger(variant.imgIndex) ? variant.imgIndex : position;
  const safeIndex = Math.min(Math.max(index, 0), images.length - 1);
  return images[safeIndex] || '';
};

const PRODUCT_DATABASE = {
  'boudoir-pasties': {
    id: 'boudoir-pasties',
    title: 'Boudoir Pasties',
    badge: 'SATIN & VELVET',
    sku: 'LINGERIE · 01',
    price: 4500,
    priceStr: '₦4,500',
    img: '/assets/lingerie-catalog/boudoir-pasties-hero.webp',
    desc: "Playful satin and velvet nipple pasties featuring flirty boudoir motifs and provocative script. Crafted with medical-grade hypoallergenic adhesive for secure, skin-safe wear and effortless peel-away removal.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "One Size (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/boudoir-pasties-media-1.webp",
            "label": "Pasties Collection"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/boudoir-pasties-media-2.webp",
            "label": "Detail View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/boudoir-pasties-media-3.webp",
            "label": "Alternate View"
      }
],
    inStock: true,
    variants: [
        {
                "name": "One Size",
                "price": 4500,
                "priceStr": "₦4,500",
                "img": "/assets/lingerie-catalog/boudoir-pasties-hero.webp"
        }
]
  },

  'zebra-set': {
    id: 'zebra-set',
    title: 'Zebra Set',
    badge: '3-PIECE SET',
    sku: 'LINGERIE · 02',
    price: 20000,
    priceStr: '₦20,000',
    img: '/assets/lingerie-catalog/zebra-set-hero.webp',
    desc: "Untamed scarlet zebra-print lingerie ensemble featuring a structured underwire demi bra, matching strappy G-string, opera-length sheer mesh gloves, and coordinating thigh-high stockings for an unforgettable wild encounter.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L · XL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/zebra-set-media-1.webp",
            "label": "Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/zebra-set-media-2.webp",
            "label": "Full Ensemble"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/zebra-set-media-3.webp",
            "label": "Detail Angle"
      }
],
    inStock: true,
    variants: [
        {
                "name": "S",
                "price": 20000,
                "priceStr": "₦20,000",
                "img": "/assets/lingerie-catalog/zebra-set-hero.webp"
        },
        {
                "name": "M",
                "price": 20000,
                "priceStr": "₦20,000",
                "img": "/assets/lingerie-catalog/zebra-set-hero.webp"
        },
        {
                "name": "L",
                "price": 20000,
                "priceStr": "₦20,000",
                "img": "/assets/lingerie-catalog/zebra-set-hero.webp"
        },
        {
                "name": "XL",
                "price": 20000,
                "priceStr": "₦20,000",
                "img": "/assets/lingerie-catalog/zebra-set-hero.webp"
        }
]
  },

  'lilac-bodystocking': {
    id: 'lilac-bodystocking',
    title: 'Lilac Bodystocking',
    badge: 'SEAMLESS KNIT',
    sku: 'LINGERIE · 03',
    price: 11000,
    priceStr: '₦11,000',
    img: '/assets/lingerie-catalog/lilac-bodystocking-hero.webp',
    desc: "Ethereal lavender open-knit bodystocking with ribbed contour paneling, delicate long sleeves, and tantalizing peekaboo decolletage cutouts. Ultra-stretchy micro-mesh hugs every natural curve like liquid silk.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "One Size (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/lilac-bodystocking-media-1.webp",
            "label": "Model Front"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/lilac-bodystocking-media-2.webp",
            "label": "Model Angle"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/lilac-bodystocking-media-3.webp",
            "label": "Live Mannequin View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/lilac-bodystocking-media-4.webp",
            "label": "Back Angle"
      },
      {
            "type": "video",
            "src": "/assets/Lingerie/VIDEO-2026-08-14-17-47-48.mp4",
            "label": "Live Video Clip"
      }
],
    inStock: true,
    variants: [
        {
                "name": "One Size",
                "price": 12000,
                "priceStr": "₦12,000",
                "img": "/assets/lingerie-catalog/lilac-bodystocking-hero.webp"
        }
]
  },

  'cyan-coord': {
    id: 'cyan-coord',
    title: 'Cyan Co-ord',
    badge: '2-PIECE SET',
    sku: 'LINGERIE · 04',
    price: 12000,
    priceStr: '₦12,000',
    img: '/assets/lingerie-catalog/cyan-coord-hero.webp',
    desc: "Electric cyan two-piece knit set featuring a sparkling rhinestone-embellished long-sleeve crop top with flared bell cuffs and a matching low-rise mini skirt with seductive hip ladder cutouts.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "One Size (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/cyan-coord-media-1.webp",
            "label": "Model Front"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/cyan-coord-media-2.webp",
            "label": "Model Side View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/cyan-coord-media-3.webp",
            "label": "Studio Shot"
      },
      {
            "type": "video",
            "src": "/assets/Lingerie/VIDEO-2026-08-14-17-50-40.mp4",
            "label": "Live Video Clip"
      }
],
    inStock: true,
    variants: [
        {
                "name": "One Size",
                "price": 12000,
                "priceStr": "₦12,000",
                "img": "/assets/lingerie-catalog/cyan-coord-hero.webp"
        }
]
  },

  'heart-teddy': {
    id: 'heart-teddy',
    title: 'Heart Teddy',
    badge: 'HEART CUTOUT',
    sku: 'LINGERIE · 05',
    price: 21000,
    priceStr: '₦21,000',
    img: '/assets/lingerie-catalog/heart-teddy-hero.webp',
    desc: "Romantic blush pink teddy featuring heart-shaped embroidered mesh cups, adjustable satin garter straps, and scalloped lace trim. Seductively contours your silhouette while framing your decolletage in sweet allure.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/heart-teddy-media-1.webp",
            "label": "Model Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/heart-teddy-media-2.webp",
            "label": "Model Back View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/heart-teddy-media-3.webp",
            "label": "Live Mannequin View"
      },
      {
            "type": "video",
            "src": "/assets/Lingerie/VIDEO-2026-08-19-16-44-48.mp4",
            "label": "Live Video Clip"
      }
],
    inStock: true,
    variants: [
        {
                "name": "S",
                "price": 21000,
                "priceStr": "₦21,000",
                "img": "/assets/lingerie-catalog/heart-teddy-hero.webp"
        },
        {
                "name": "M",
                "price": 21000,
                "priceStr": "₦21,000",
                "img": "/assets/lingerie-catalog/heart-teddy-hero.webp"
        },
        {
                "name": "L",
                "price": 21000,
                "priceStr": "₦21,000",
                "img": "/assets/lingerie-catalog/heart-teddy-hero.webp"
        }
]
  },

  'noir-slip': {
    id: 'noir-slip',
    title: 'Noir Slip',
    badge: 'MAXI SHEER',
    sku: 'LINGERIE · 06',
    price: 23000,
    priceStr: '₦23,000',
    img: '/assets/lingerie-catalog/noir-slip-hero.webp',
    desc: "Dramatic midnight black sheer mesh maxi slip dress with intricate floral eyelash lace underwire cups, adjustable spaghetti straps, and a daring sheer cascade that billows with every sensual step.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/noir-slip-media-1.webp",
            "label": "Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/noir-slip-media-2.webp",
            "label": "Side Angle"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/noir-slip-media-3.webp",
            "label": "Back View"
      }
],
    inStock: true,
    variants: [
        {
                "name": "S",
                "price": 23000,
                "priceStr": "₦23,000",
                "img": "/assets/lingerie-catalog/noir-slip-hero.webp"
        },
        {
                "name": "M",
                "price": 23000,
                "priceStr": "₦23,000",
                "img": "/assets/lingerie-catalog/noir-slip-hero.webp"
        },
        {
                "name": "L",
                "price": 23000,
                "priceStr": "₦23,000",
                "img": "/assets/lingerie-catalog/noir-slip-hero.webp"
        }
]
  },

  'scarlet-corset': {
    id: 'scarlet-corset',
    title: 'Scarlet Corset',
    badge: 'LACE-UP BACK',
    sku: 'LINGERIE · 07',
    price: 21000,
    priceStr: '₦21,000',
    img: '/assets/lingerie-catalog/scarlet-corset-hero.webp',
    desc: "Fiery scarlet backless teddy with a dramatic crisscross corset tie running the full length of the spine. Features a deep sweetheart neckline and high-cut thong back designed to accentuate waist curvature.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/scarlet-corset-media-1.webp",
            "label": "Lace-Up Back"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/scarlet-corset-media-2.webp",
            "label": "Front Angle"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/scarlet-corset-media-3.webp",
            "label": "Side Profile"
      }
],
    inStock: true,
    variants: [
        {
                "name": "S",
                "price": 21000,
                "priceStr": "₦21,000",
                "img": "/assets/lingerie-catalog/scarlet-corset-hero.webp"
        },
        {
                "name": "M",
                "price": 21000,
                "priceStr": "₦21,000",
                "img": "/assets/lingerie-catalog/scarlet-corset-hero.webp"
        },
        {
                "name": "L",
                "price": 21000,
                "priceStr": "₦21,000",
                "img": "/assets/lingerie-catalog/scarlet-corset-hero.webp"
        }
]
  },

  'heart-mini': {
    id: 'heart-mini',
    title: 'Heart Mini',
    badge: 'UNAVAILABLE',
    sku: 'LINGERIE · 08',
    price: 14000,
    priceStr: '₦14,000',
    img: '/assets/lingerie-catalog/heart-mini-hero.webp',
    desc: "Playful bubblegum pink fishnet mini dress with off-shoulder long sleeves and charming green-stemmed cherry and heart motifs across the neckline. Stretches seamlessly over curves for flirty boudoir lounging.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L · XL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/heart-mini-media-1.webp",
            "label": "Live Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/heart-mini-media-2.webp",
            "label": "Side Angle"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/heart-mini-media-3.webp",
            "label": "Back Angle"
      },
      {
            "type": "video",
            "src": "/assets/Lingerie/VIDEO-2026-08-19-17-22-40.mp4",
            "label": "Live Video Clip"
      }
],
    inStock: false,
    variants: [
        {
                "name": "S",
                "price": 14000,
                "priceStr": "₦14,000",
                "img": "/assets/lingerie-catalog/heart-mini-hero.webp"
        },
        {
                "name": "M",
                "price": 14000,
                "priceStr": "₦14,000",
                "img": "/assets/lingerie-catalog/heart-mini-hero.webp"
        },
        {
                "name": "L",
                "price": 14000,
                "priceStr": "₦14,000",
                "img": "/assets/lingerie-catalog/heart-mini-hero.webp"
        },
        {
                "name": "XL",
                "price": 14000,
                "priceStr": "₦14,000",
                "img": "/assets/lingerie-catalog/heart-mini-hero.webp"
        }
]
  },

  'royal-slip': {
    id: 'royal-slip',
    title: 'Royal Slip',
    badge: 'COBALT LACE',
    sku: 'LINGERIE · 09',
    price: 23000,
    priceStr: '₦23,000',
    img: '/assets/lingerie-catalog/royal-slip-hero.webp',
    desc: "Sultry cobalt royal blue sheer lace chemise featuring an open lace front, plunging triangle cups, built-in garter loops, and a matching G-string. The vibrant sapphire hue elevates every boudoir setting.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "L · XL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/royal-slip-media-1.webp",
            "label": "Model Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/royal-slip-media-2.webp",
            "label": "Model Back View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/royal-slip-media-3.webp",
            "label": "Live Mannequin View"
      }
],
    inStock: true,
    variants: [
        {
                "name": "L",
                "price": 23000,
                "priceStr": "₦23,000",
                "img": "/assets/lingerie-catalog/royal-slip-hero.webp"
        },
        {
                "name": "XL",
                "price": 23000,
                "priceStr": "₦23,000",
                "img": "/assets/lingerie-catalog/royal-slip-hero.webp"
        }
]
  },

  'thigh-stockings': {
    id: 'thigh-stockings',
    title: 'Thigh Stockings',
    badge: 'STAY-UP SILICONE',
    sku: 'LINGERIE · 10',
    price: 6500,
    priceStr: '₦6,500',
    img: '/assets/lingerie-catalog/thigh-stockings-hero.webp',
    desc: "Classic ultra-sheer thigh-high stockings with wide satin comfort top bands lined with stay-up silicone ribbing. Available in both timeless noir black and bridal alabaster white for seamless pairing with any lingerie ensemble.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "One Size (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/thigh-stockings-media-1.webp",
            "label": "Black & White Pair"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/thigh-stockings-media-2.webp",
            "label": "Black Stocking"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/thigh-stockings-media-3.webp",
            "label": "White Stocking"
      }
],
    inStock: true,
    variants: [
        {
                "name": "One Size",
                "price": 6500,
                "priceStr": "₦6,500",
                "img": "/assets/lingerie-catalog/thigh-stockings-hero.webp"
        }
]
  },

  'ruby-corset': {
    id: 'ruby-corset',
    title: 'Ruby Corset',
    badge: 'SATIN BUSTIER',
    sku: 'LINGERIE · 11',
    price: 22000,
    priceStr: '₦22,000',
    img: '/assets/lingerie-catalog/ruby-corset-hero.webp',
    desc: "Luxe crimson satin and sheer illusion mesh corseted bodysuit with padded underwire cups, adjustable thigh garter straps, and a matching satin cheeky thong with delicate gold hardware accents.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L · XL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/ruby-corset-media-1.webp",
            "label": "Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/ruby-corset-media-2.webp",
            "label": "Mirror Angle"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/ruby-corset-media-3.webp",
            "label": "Back View"
      }
],
    inStock: true,
    variants: [
        {
                "name": "S",
                "price": 22000,
                "priceStr": "₦22,000",
                "img": "/assets/lingerie-catalog/ruby-corset-hero.webp"
        },
        {
                "name": "M",
                "price": 22000,
                "priceStr": "₦22,000",
                "img": "/assets/lingerie-catalog/ruby-corset-hero.webp"
        },
        {
                "name": "L",
                "price": 22000,
                "priceStr": "₦22,000",
                "img": "/assets/lingerie-catalog/ruby-corset-hero.webp"
        },
        {
                "name": "XL",
                "price": 22000,
                "priceStr": "₦22,000",
                "img": "/assets/lingerie-catalog/ruby-corset-hero.webp"
        }
]
  },

  'white-bodystocking': {
    id: 'white-bodystocking',
    title: 'White Bodystocking',
    badge: 'DIAMOND CUTOUT',
    sku: 'LINGERIE · 12',
    price: 12000,
    priceStr: '₦12,000',
    img: '/assets/lingerie-catalog/white-bodystocking-hero.webp',
    desc: "Seductive pure white high-neck bodystocking woven with intricate diamond lattice cutouts and open fishnet thighs. Designed to flatter the hourglass silhouette with dramatic skin reveals from collarbone to hip.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "One Size (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/white-bodystocking-media-1.webp",
            "label": "Model Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/white-bodystocking-media-2.webp",
            "label": "Model Angle"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/white-bodystocking-media-3.webp",
            "label": "Live Mannequin View"
      }
],
    inStock: true,
    variants: [
        {
                "name": "One Size",
                "price": 12000,
                "priceStr": "₦12,000",
                "img": "/assets/lingerie-catalog/white-bodystocking-hero.webp"
        }
]
  },

  'schoolgirl-set': {
    id: 'schoolgirl-set',
    title: 'Schoolgirl Set',
    badge: 'UNAVAILABLE',
    sku: 'LINGERIE · 13',
    price: 0,
    priceStr: '₦',
    img: '/assets/lingerie-catalog/schoolgirl-set-hero.webp',
    desc: "Classic boudoir roleplay outfit featuring a pleated red tartan mini skirt, sheer white floral lace tie-front crop top, matching lace choker collar with red ribbon bow, and cheeky lace thong.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L · XL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/schoolgirl-set-media-1.webp",
            "label": "Model Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/schoolgirl-set-media-2.webp",
            "label": "Back Angle"
      }
],
    inStock: false,
    variants: [
        {
                "name": "S",
                "price": 0,
                "priceStr": "₦",
                "img": "/assets/lingerie-catalog/schoolgirl-set-hero.webp"
        },
        {
                "name": "M",
                "price": 0,
                "priceStr": "₦",
                "img": "/assets/lingerie-catalog/schoolgirl-set-hero.webp"
        },
        {
                "name": "L",
                "price": 0,
                "priceStr": "₦",
                "img": "/assets/lingerie-catalog/schoolgirl-set-hero.webp"
        },
        {
                "name": "XL",
                "price": 0,
                "priceStr": "₦",
                "img": "/assets/lingerie-catalog/schoolgirl-set-hero.webp"
        }
]
  },

  'floral-gown': {
    id: 'floral-gown',
    title: 'Floral Gown',
    badge: 'MAXI SLIT',
    sku: 'LINGERIE · 14',
    price: 18000,
    priceStr: '₦18,000',
    img: '/assets/lingerie-catalog/floral-gown-hero.webp',
    desc: "Whimsical powder blue floral sheer chiffon maxi gown featuring double hip-high front slits that flutter dramatically with every motion, delicate sweetheart bust, and adjustable shoulder ribbons.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "M · L · XL · XXL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/floral-gown-media-1.webp",
            "label": "Model Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/floral-gown-media-2.webp",
            "label": "Side Slit Detail"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/floral-gown-media-3.webp",
            "label": "Back View"
      }
],
    inStock: true,
    variants: [
        {
                "name": "M",
                "price": 18000,
                "priceStr": "₦18,000",
                "img": "/assets/lingerie-catalog/floral-gown-hero.webp"
        },
        {
                "name": "L",
                "price": 18000,
                "priceStr": "₦18,000",
                "img": "/assets/lingerie-catalog/floral-gown-hero.webp"
        },
        {
                "name": "XL",
                "price": 18000,
                "priceStr": "₦18,000",
                "img": "/assets/lingerie-catalog/floral-gown-hero.webp"
        },
        {
                "name": "XXL",
                "price": 18000,
                "priceStr": "₦18,000",
                "img": "/assets/lingerie-catalog/floral-gown-hero.webp"
        }
]
  },

  'scarlet-gown': {
    id: 'scarlet-gown',
    title: 'Scarlet Gown',
    badge: 'BELTED SATIN',
    sku: 'LINGERIE · 15',
    price: 23000,
    priceStr: '₦23,000',
    img: '/assets/lingerie-catalog/scarlet-gown-hero.webp',
    desc: "Show-stopping scarlet red sheer mesh and liquid satin evening gown with structured underwire cups, gold buckled waist belt, and an ultra-daring thigh-high slit that commands pure adoration.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L · XL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/scarlet-gown-media-1.webp",
            "label": "Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/scarlet-gown-media-2.webp",
            "label": "Slit Detail"
      },
      {
            "type": "video",
            "src": "/assets/Lingerie/VIDEO-2026-09-14-10-30-10.mp4",
            "label": "Live Video Clip"
      }
],
    inStock: true,
    variants: [
        {
                "name": "S",
                "price": 23000,
                "priceStr": "₦23,000",
                "img": "/assets/lingerie-catalog/scarlet-gown-hero.webp"
        },
        {
                "name": "M",
                "price": 23000,
                "priceStr": "₦23,000",
                "img": "/assets/lingerie-catalog/scarlet-gown-hero.webp"
        },
        {
                "name": "L",
                "price": 23000,
                "priceStr": "₦23,000",
                "img": "/assets/lingerie-catalog/scarlet-gown-hero.webp"
        },
        {
                "name": "XL",
                "price": 23000,
                "priceStr": "₦23,000",
                "img": "/assets/lingerie-catalog/scarlet-gown-hero.webp"
        }
]
  },

  'crochet-set': {
    id: 'crochet-set',
    title: 'Crochet Set',
    badge: '2-PIECE SET',
    sku: 'LINGERIE · 16',
    price: 12000,
    priceStr: '₦12,000',
    img: '/assets/lingerie-catalog/crochet-set-hero.webp',
    desc: "Sensual textured open-knit 2-piece loungewear set featuring a short-sleeve crop top and high-waisted seamless leggings. Available in fiery scarlet red and sleek noir black.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "One Size (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/crochet-set-media-1.webp",
            "label": "Red Colorway"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/crochet-set-media-2.webp",
            "label": "Seated Pose"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/crochet-set-media-3.webp",
            "label": "Black Colorway"
      }
],
    inStock: true,
    variants: [
        {
                "name": "One Size",
                "price": 12000,
                "priceStr": "₦12,000",
                "img": "/assets/lingerie-catalog/crochet-set-hero.webp"
        }
]
  },

  'feather-teddy': {
    id: 'feather-teddy',
    title: 'Feather Teddy',
    badge: 'PLUME ACCENT',
    sku: 'LINGERIE · 17',
    price: 22000,
    priceStr: '₦22,000',
    img: '/assets/lingerie-catalog/feather-teddy-hero.webp',
    desc: "Exquisite baby pink ribbed knit bodysuit trimmed with luxurious matching marabou feathers along the shoulder straps and delicate scalloped lace along the plunging bustline and leg openings.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/feather-teddy-media-1.webp",
            "label": "Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/feather-teddy-media-2.webp",
            "label": "Feather Detail"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/feather-teddy-media-3.webp",
            "label": "Back Angle"
      }
],
    inStock: true,
    variants: [
        {
                "name": "S",
                "price": 22000,
                "priceStr": "₦22,000",
                "img": "/assets/lingerie-catalog/feather-teddy-hero.webp"
        },
        {
                "name": "M",
                "price": 22000,
                "priceStr": "₦22,000",
                "img": "/assets/lingerie-catalog/feather-teddy-hero.webp"
        },
        {
                "name": "L",
                "price": 22000,
                "priceStr": "₦22,000",
                "img": "/assets/lingerie-catalog/feather-teddy-hero.webp"
        }
]
  },

  'corset-babydoll': {
    id: 'corset-babydoll',
    title: 'Corset Babydoll',
    badge: 'UNAVAILABLE',
    sku: 'LINGERIE · 18',
    price: 0,
    priceStr: '₦',
    img: '/assets/lingerie-catalog/corset-babydoll-hero.webp',
    desc: "Sleek noir black boned corset mini babydoll dress featuring ruffled shoulder cap sleeves, front lace-up eyelets, and a flared pleated skater skirt that twirls provocatively.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L · XL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/corset-babydoll-media-1.webp",
            "label": "Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/corset-babydoll-media-2.webp",
            "label": "Side Angle"
      }
],
    inStock: false,
    variants: [
        {
                "name": "S",
                "price": 0,
                "priceStr": "₦",
                "img": "/assets/lingerie-catalog/corset-babydoll-hero.webp"
        },
        {
                "name": "M",
                "price": 0,
                "priceStr": "₦",
                "img": "/assets/lingerie-catalog/corset-babydoll-hero.webp"
        },
        {
                "name": "L",
                "price": 0,
                "priceStr": "₦",
                "img": "/assets/lingerie-catalog/corset-babydoll-hero.webp"
        },
        {
                "name": "XL",
                "price": 0,
                "priceStr": "₦",
                "img": "/assets/lingerie-catalog/corset-babydoll-hero.webp"
        }
]
  },

  'ombre-mini': {
    id: 'ombre-mini',
    title: 'Ombre Mini',
    badge: 'GRADIENT NET',
    sku: 'LINGERIE · 19',
    price: 11000,
    priceStr: '₦11,000',
    img: '/assets/lingerie-catalog/ombre-mini-hero.webp',
    desc: "Hypnotic scarlet-to-black ombre sheer fishnet mini dress with long sleeves, dramatic diamond-weave chest cutouts, and seamless stretch knit that clings sculpturally to every curve.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "One Size (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/ombre-mini-media-1.webp",
            "label": "Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/ombre-mini-media-2.webp",
            "label": "Side Profile"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/ombre-mini-media-3.webp",
            "label": "Back View"
      }
],
    inStock: true,
    variants: [
        {
                "name": "One Size",
                "price": 11000,
                "priceStr": "₦11,000",
                "img": "/assets/lingerie-catalog/ombre-mini-hero.webp"
        }
]
  },

  'pearl-mini': {
    id: 'pearl-mini',
    title: 'Pearl Mini',
    badge: 'RING CUTOUT',
    sku: 'LINGERIE · 20',
    price: 11000,
    priceStr: '₦11,000',
    img: '/assets/lingerie-catalog/pearl-mini-hero.webp',
    desc: "Midnight navy off-shoulder mini dress featuring shimmering silver O-ring and pearl cutout accents down the bust and sleeves, paired with textured animal print sheer mesh side paneling.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "One Size (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/pearl-mini-media-1.webp",
            "label": "Front Angle"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/pearl-mini-media-2.webp",
            "label": "Seated Profile"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/pearl-mini-media-3.webp",
            "label": "Detail View"
      }
],
    inStock: true,
    variants: [
        {
                "name": "One Size",
                "price": 11000,
                "priceStr": "₦11,000",
                "img": "/assets/lingerie-catalog/pearl-mini-hero.webp"
        }
]
  },

  'ruby-net': {
    id: 'ruby-net',
    title: 'Ruby Net',
    badge: 'SEAMLESS MINI',
    sku: 'LINGERIE · 21',
    price: 11000,
    priceStr: '₦11,000',
    img: '/assets/lingerie-catalog/ruby-net-hero.webp',
    desc: "Alluring deep ruby red seamless fishnet t-shirt mini dress with short sleeves and fine honeycomb mesh that flatters natural contours with an effortless second-skin feel.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "One Size (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/ruby-net-media-1.webp",
            "label": "Front Curve"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/ruby-net-media-2.webp",
            "label": "Side Profile"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/ruby-net-media-3.webp",
            "label": "Back View"
      }
],
    inStock: true,
    variants: [
        {
                "name": "One Size",
                "price": 11000,
                "priceStr": "₦11,000",
                "img": "/assets/lingerie-catalog/ruby-net-hero.webp"
        }
]
  },

  'blush-halter': {
    id: 'blush-halter',
    title: 'Blush Halter',
    badge: 'OUT OF STOCK',
    sku: 'LINGERIE · 22',
    price: 12000,
    priceStr: '₦12,000',
    img: '/assets/lingerie-catalog/blush-halter-hero.webp',
    desc: "Pastel blush pink halter neck fishnet mini dress with an alluring keyhole bust cutout, backless design, and intricate laser-distressed ladder ribbing along the hemline.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "One Size (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/blush-halter-media-1.webp",
            "label": "Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/blush-halter-media-2.webp",
            "label": "Backless View"
      }
],
    inStock: false,
    variants: [
        {
                "name": "One Size",
                "price": 12000,
                "priceStr": "₦12,000",
                "img": "/assets/lingerie-catalog/blush-halter-hero.webp"
        }
]
  },

  'ribbon-teddy': {
    id: 'ribbon-teddy',
    title: 'Ribbon Teddy',
    badge: 'SATIN BOWS',
    sku: 'LINGERIE · 23',
    price: 15000,
    priceStr: '₦15,000',
    img: '/assets/lingerie-catalog/ribbon-teddy-hero.webp',
    desc: "Vintage-inspired baby pink floral lace bodysuit adorned with charming satin ribbon bows along the plunging decolletage, delicate ruffle leg trims, and coordinating pink fishnet stockings.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "One Size (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/ribbon-teddy-media-1.webp",
            "label": "Boudoir Bed View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/ribbon-teddy-media-2.webp",
            "label": "Stockings Detail"
      },
      {
            "type": "video",
            "src": "/assets/Lingerie/VIDEO-2026-09-22-15-36-57.mp4",
            "label": "Live Video Clip"
      }
],
    inStock: true,
    variants: [
        {
                "name": "One Size",
                "price": 15000,
                "priceStr": "₦15,000",
                "img": "/assets/lingerie-catalog/ribbon-teddy-hero.webp"
        }
]
  },

  'heart-romper': {
    id: 'heart-romper',
    title: 'Heart Romper',
    badge: 'PASTEL CO-ORD',
    sku: 'LINGERIE · 24',
    price: 15000,
    priceStr: '₦15,000',
    img: '/assets/lingerie-catalog/heart-romper-hero.webp',
    desc: "Sweet and sultry two-tone pastel yellow and lavender mesh halter romper featuring an open back, high-cut cheeky bottoms, and an adorable heart-accented choker neckline.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "One Size (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/heart-romper-media-1.webp",
            "label": "Model Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/heart-romper-media-2.webp",
            "label": "Back Angle"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/heart-romper-media-3.webp",
            "label": "Live Mannequin View"
      }
],
    inStock: true,
    variants: [
        {
                "name": "One Size",
                "price": 15000,
                "priceStr": "₦15,000",
                "img": "/assets/lingerie-catalog/heart-romper-hero.webp"
        }
]
  },

  'lattice-gown': {
    id: 'lattice-gown',
    title: 'Lattice Gown',
    badge: 'WINE LACE',
    sku: 'LINGERIE · 25',
    price: 22000,
    priceStr: '₦22,000',
    img: '/assets/lingerie-catalog/lattice-gown-hero.webp',
    desc: "Sumptuous rich wine red floral lace backless gown featuring intricate lattice crisscross strapping along the hips and thighs, an open rear silhouette, and built-in underwire support.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L · XL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/lattice-gown-media-1.webp",
            "label": "Back Lattice View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/lattice-gown-media-2.webp",
            "label": "Front Angle"
      },
      {
            "type": "video",
            "src": "/assets/Lingerie/VIDEO-2026-09-22-17-11-53.mp4",
            "label": "Live Video Clip"
      }
],
    inStock: true,
    variants: [
        {
                "name": "S",
                "price": 22000,
                "priceStr": "₦22,000",
                "img": "/assets/lingerie-catalog/lattice-gown-hero.webp"
        },
        {
                "name": "M",
                "price": 22000,
                "priceStr": "₦22,000",
                "img": "/assets/lingerie-catalog/lattice-gown-hero.webp"
        },
        {
                "name": "L",
                "price": 22000,
                "priceStr": "₦22,000",
                "img": "/assets/lingerie-catalog/lattice-gown-hero.webp"
        },
        {
                "name": "XL",
                "price": 22000,
                "priceStr": "₦22,000",
                "img": "/assets/lingerie-catalog/lattice-gown-hero.webp"
        }
]
  },

  'maroon-babydoll': {
    id: 'maroon-babydoll',
    title: 'Maroon Babydoll',
    badge: 'RUFFLE CORSET',
    sku: 'LINGERIE · 27',
    price: 21000,
    priceStr: '₦21,000',
    img: '/assets/lingerie-catalog/maroon-babydoll-hero.webp',
    desc: "Deep maroon lace-up corset babydoll with underwire floral lace cups, playful chiffon ruffled mini hemline, lace-up front midsection, and integrated adjustable garter straps.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L · XL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/maroon-babydoll-media-1.webp",
            "label": "Model Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/maroon-babydoll-media-2.webp",
            "label": "Model Back View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/maroon-babydoll-media-3.webp",
            "label": "Live Mannequin View"
      }
],
    inStock: true,
    variants: [
        {
                "name": "S",
                "price": 21000,
                "priceStr": "₦21,000",
                "img": "/assets/lingerie-catalog/maroon-babydoll-hero.webp"
        },
        {
                "name": "M",
                "price": 21000,
                "priceStr": "₦21,000",
                "img": "/assets/lingerie-catalog/maroon-babydoll-hero.webp"
        },
        {
                "name": "L",
                "price": 21000,
                "priceStr": "₦21,000",
                "img": "/assets/lingerie-catalog/maroon-babydoll-hero.webp"
        },
        {
                "name": "XL",
                "price": 21000,
                "priceStr": "₦21,000",
                "img": "/assets/lingerie-catalog/maroon-babydoll-hero.webp"
        }
]
  },

  'kiss-chemise': {
    id: 'kiss-chemise',
    title: 'Kiss Chemise',
    badge: 'EMBROIDERED LIPS',
    sku: 'LINGERIE · 28',
    price: 19000,
    priceStr: '₦19,000',
    img: '/assets/lingerie-catalog/kiss-chemise-hero.webp',
    desc: "Seductive black sheer mesh babydoll slip embroidered with vibrant red lipstick kiss motifs, satin red center ribbon bow, scalloped lace trim, and matching kiss-print G-string.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L · XL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/kiss-chemise-media-1.webp",
            "label": "Model Seated"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/kiss-chemise-media-2.webp",
            "label": "Model Standing"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/kiss-chemise-media-3.webp",
            "label": "Live Mannequin View"
      },
      {
            "type": "video",
            "src": "/assets/Lingerie/VIDEO-2026-09-25-12-48-11.mp4",
            "label": "Live Video Clip"
      }
],
    inStock: true,
    variants: [
        {
                "name": "S",
                "price": 19000,
                "priceStr": "₦19,000",
                "img": "/assets/lingerie-catalog/kiss-chemise-hero.webp"
        },
        {
                "name": "M",
                "price": 19000,
                "priceStr": "₦19,000",
                "img": "/assets/lingerie-catalog/kiss-chemise-hero.webp"
        },
        {
                "name": "L",
                "price": 19000,
                "priceStr": "₦19,000",
                "img": "/assets/lingerie-catalog/kiss-chemise-hero.webp"
        },
        {
                "name": "XL",
                "price": 19000,
                "priceStr": "₦19,000",
                "img": "/assets/lingerie-catalog/kiss-chemise-hero.webp"
        }
]
  },

  'floral-slip': {
    id: 'floral-slip',
    title: 'Floral Slip',
    badge: 'FLORAL LACE',
    sku: 'LINGERIE · 29',
    price: 18000,
    priceStr: '₦18,000',
    img: '/assets/lingerie-catalog/floral-corset-hero.webp',
    desc: "Alluring black sheer mesh slip dress featuring vibrant hot pink floral lace underwire demi cups, a delicate center accent, adjustable satin straps, and scalloped pink lace hem.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L · XL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/floral-corset-media-1.webp",
            "label": "Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/floral-corset-media-2.webp",
            "label": "Side Angle"
      },
      {
            "type": "video",
            "src": "/assets/Lingerie/VIDEO-2026-09-26-18-07-23.mp4",
            "label": "Live Video Clip"
      }
],
    inStock: true,
    variants: [
        {
                "name": "S",
                "price": 18000,
                "priceStr": "₦18,000",
                "img": "/assets/lingerie-catalog/floral-corset-hero.webp"
        },
        {
                "name": "M",
                "price": 18000,
                "priceStr": "₦18,000",
                "img": "/assets/lingerie-catalog/floral-corset-hero.webp"
        },
        {
                "name": "L",
                "price": 18000,
                "priceStr": "₦18,000",
                "img": "/assets/lingerie-catalog/floral-corset-hero.webp"
        },
        {
                "name": "XL",
                "price": 18000,
                "priceStr": "₦18,000",
                "img": "/assets/lingerie-catalog/floral-corset-hero.webp"
        }
]
  },

  'nurse-set': {
    id: 'nurse-set',
    title: 'Nurse Set',
    badge: 'ROLEPLAY COSTUME',
    sku: 'LINGERIE · 30',
    price: 22000,
    priceStr: '₦22,000',
    img: '/assets/lingerie-catalog/nurse-set-hero.webp',
    desc: "Provocative white and red emergency nurse roleplay uniform dress featuring a zippered plunge front, corset waist lattice cutouts, matching nurse headpiece, and coordinating noir boudoir slip with neon lace trim.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L · XL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/nurse-set-hero.webp",
            "label": "Nurse Uniform Set"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/neon-slip-media-1.webp",
            "label": "Boudoir Slip (Front View)"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/neon-slip-media-2.webp",
            "label": "Boudoir Slip (Side View)"
      }
],
    inStock: true,
    variants: [
        {
                "name": "S",
                "price": 22000,
                "priceStr": "₦22,000",
                "img": "/assets/lingerie-catalog/nurse-set-hero.webp"
        },
        {
                "name": "M",
                "price": 22000,
                "priceStr": "₦22,000",
                "img": "/assets/lingerie-catalog/nurse-set-hero.webp"
        },
        {
                "name": "L",
                "price": 22000,
                "priceStr": "₦22,000",
                "img": "/assets/lingerie-catalog/nurse-set-hero.webp"
        },
        {
                "name": "XL",
                "price": 22000,
                "priceStr": "₦22,000",
                "img": "/assets/lingerie-catalog/nurse-set-hero.webp"
        }
]
  },

  'mermaid-set': {
    id: 'mermaid-set',
    title: 'Mermaid Set',
    badge: 'MAXI 2-PIECE',
    sku: 'LINGERIE · 31',
    price: 18000,
    priceStr: '₦18,000',
    img: '/assets/lingerie-catalog/mermaid-set-hero.webp',
    desc: "Breathtaking turquoise and lavender gradient knit 2-piece set featuring a high-neck halter crop top with keyhole cutout and a floor-sweeping sheer ombre mermaid skirt.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "One Size (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/mermaid-set-media-1.webp",
            "label": "Full Set"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/mermaid-set-media-2.webp",
            "label": "Crop Top Detail"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/mermaid-set-media-3.webp",
            "label": "Back Angle"
      }
],
    inStock: true,
    variants: [
        {
                "name": "One Size",
                "price": 18000,
                "priceStr": "₦18,000",
                "img": "/assets/lingerie-catalog/mermaid-set-hero.webp"
        }
]
  },

  'noir-chemise': {
    id: 'noir-chemise',
    title: 'Noir Chemise',
    badge: 'FAN EMBROIDERY',
    sku: 'LINGERIE · 32',
    price: 17000,
    priceStr: '₦17,000',
    img: '/assets/lingerie-catalog/noir-chemise-hero.webp',
    desc: "Ultra-luxe noir black sheer mini chemise featuring architectural fan-embroidered sheer underwire cups, ruched side seams that sculpt the hips, and a delicate flirty ruffle hem.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L · XL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/noir-chemise-media-1.webp",
            "label": "Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/noir-chemise-media-2.webp",
            "label": "Back Angle"
      }
],
    inStock: true,
    variants: [
        {
                "name": "S",
                "price": 17000,
                "priceStr": "₦17,000",
                "img": "/assets/lingerie-catalog/noir-chemise-hero.webp"
        },
        {
                "name": "M",
                "price": 17000,
                "priceStr": "₦17,000",
                "img": "/assets/lingerie-catalog/noir-chemise-hero.webp"
        },
        {
                "name": "L",
                "price": 17000,
                "priceStr": "₦17,000",
                "img": "/assets/lingerie-catalog/noir-chemise-hero.webp"
        },
        {
                "name": "XL",
                "price": 17000,
                "priceStr": "₦17,000",
                "img": "/assets/lingerie-catalog/noir-chemise-hero.webp"
        }
]
  },

  'lace-romper': {
    id: 'lace-romper',
    title: 'Lace Romper',
    badge: 'FLORAL PLAYSUIT',
    sku: 'LINGERIE · 33',
    price: 18000,
    priceStr: '₦18,000',
    img: '/assets/lingerie-catalog/lace-romper-hero.webp',
    desc: "Sultry noir black floral lace romper playsuit featuring a plunging V-neckline, supportive underbust band, strappy back details, and semi-sheer boy-short bottoms for effortless elegance.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "M · L · XL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/lace-romper-media-1.webp",
            "label": "Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/lace-romper-media-2.webp",
            "label": "Back Angle"
      }
],
    inStock: true,
    variants: [
        {
                "name": "M",
                "price": 18000,
                "priceStr": "₦18,000",
                "img": "/assets/lingerie-catalog/lace-romper-hero.webp"
        },
        {
                "name": "L",
                "price": 18000,
                "priceStr": "₦18,000",
                "img": "/assets/lingerie-catalog/lace-romper-hero.webp"
        },
        {
                "name": "XL",
                "price": 18000,
                "priceStr": "₦18,000",
                "img": "/assets/lingerie-catalog/lace-romper-hero.webp"
        }
]
  },

  'cutout-mini': {
    id: 'cutout-mini',
    title: 'Cutout Mini',
    badge: 'UNAVAILABLE',
    sku: 'LINGERIE · 34',
    price: 0,
    priceStr: '₦',
    img: '/assets/lingerie-catalog/cutout-mini-hero.webp',
    desc: "Architectural sheer noir mesh mini dress featuring a daring circular underboob cutout, high choker neckline, central silver O-ring connector, and an ultra-short sheer skirt.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L · XL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/cutout-mini-media-1.webp",
            "label": "Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/cutout-mini-media-2.webp",
            "label": "Back Angle"
      }
],
    inStock: false,
    variants: [
        {
                "name": "S",
                "price": 0,
                "priceStr": "₦",
                "img": "/assets/lingerie-catalog/cutout-mini-hero.webp"
        },
        {
                "name": "M",
                "price": 0,
                "priceStr": "₦",
                "img": "/assets/lingerie-catalog/cutout-mini-hero.webp"
        },
        {
                "name": "L",
                "price": 0,
                "priceStr": "₦",
                "img": "/assets/lingerie-catalog/cutout-mini-hero.webp"
        },
        {
                "name": "XL",
                "price": 0,
                "priceStr": "₦",
                "img": "/assets/lingerie-catalog/cutout-mini-hero.webp"
        }
]
  },

  'leopard-bodysuit': {
    id: 'leopard-bodysuit',
    title: 'Leopard Bodysuit',
    badge: 'SLEEVE SET',
    sku: 'LINGERIE · 35',
    price: 17000,
    priceStr: '₦17,000',
    img: '/assets/lingerie-catalog/leopard-bodysuit-hero.webp',
    desc: "Exotic warm leopard and blue butterfly print sheer off-shoulder bodysuit featuring strappy hip cutouts with adjustable tie bows and separate matching flared long sleeves.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "S · M · L · XL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/leopard-bodysuit-media-1.webp",
            "label": "Front View"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/leopard-bodysuit-media-2.webp",
            "label": "Back Angle"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/leopard-bodysuit-media-3.webp",
            "label": "Sleeve Detail"
      }
],
    inStock: true,
    variants: [
        {
                "name": "S",
                "price": 17000,
                "priceStr": "₦17,000",
                "img": "/assets/lingerie-catalog/leopard-bodysuit-hero.webp"
        },
        {
                "name": "M",
                "price": 17000,
                "priceStr": "₦17,000",
                "img": "/assets/lingerie-catalog/leopard-bodysuit-hero.webp"
        },
        {
                "name": "L",
                "price": 17000,
                "priceStr": "₦17,000",
                "img": "/assets/lingerie-catalog/leopard-bodysuit-hero.webp"
        },
        {
                "name": "XL",
                "price": 17000,
                "priceStr": "₦17,000",
                "img": "/assets/lingerie-catalog/leopard-bodysuit-hero.webp"
        }
]
  },

  'chain-teddy': {
    id: 'chain-teddy',
    title: 'Chain Teddy',
    badge: 'CHAIN HARNESS',
    sku: 'LINGERIE · 36',
    price: 15000,
    priceStr: '₦15,000',
    img: '/assets/lingerie-catalog/chain-teddy-hero.webp',
    desc: "Dominant and exquisite black floral lace teddy elevated with shimmering gold chain shoulder straps and draping bust chains, waist harness belt, and chain-linked thigh garter bands.",
    specs: [
      {
            "label": "Silhouette",
            "value": "Hourglass Contour & Boudoir Cut"
      },
      {
            "label": "Sizing",
            "value": "M · L · XL (Standard Boudoir Fit)"
      },
      {
            "label": "Care",
            "value": "Hand Wash Cold, Lay Flat to Dry"
      },
      {
            "label": "Packaging",
            "value": "100% Plain Discreet Courier Bag"
      }
],
    material: 'Premium Boudoir Lace & Sheer Microfiber',
    acoustics: 'Whisper Soft Intimate Comfort',
    freq: 0,
    pattern: 'luxe',
    media: [
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/chain-teddy-media-1.webp",
            "label": "Front Harness"
      },
      {
            "type": "image",
            "src": "/assets/lingerie-catalog/chain-teddy-media-2.webp",
            "label": "Back View"
      }
],
    inStock: true,
    variants: [
        {
                "name": "M",
                "price": 15000,
                "priceStr": "₦15,000",
                "img": "/assets/lingerie-catalog/chain-teddy-hero.webp"
        },
        {
                "name": "L",
                "price": 15000,
                "priceStr": "₦15,000",
                "img": "/assets/lingerie-catalog/chain-teddy-hero.webp"
        },
        {
                "name": "XL",
                "price": 15000,
                "priceStr": "₦15,000",
                "img": "/assets/lingerie-catalog/chain-teddy-hero.webp"
        }
]
  },

  // Alias for backward compatibility
  'floral-corset': null,
  'product-rose': {
    id: 'product-rose',
    title: 'The Rose',
    badge: 'BESTSELLER',
    price: 25000,
    priceStr: '₦25,000',
    img: '/assets/product-rose.webp',
    variants: [
      { name: 'Red', price: 25000, priceStr: '₦25,000', img: '/assets/product-rose.webp' },
      { name: 'Black', price: 25000, priceStr: '₦25,000', img: '/assets/product-rose.webp' },
      { name: 'Pink', price: 25000, priceStr: '₦25,000', img: '/assets/product-rose.webp' },
      { name: 'Purple', price: 25000, priceStr: '₦25,000', img: '/assets/product-rose.webp' },
      { name: 'Yellow', price: 25000, priceStr: '₦25,000', img: '/assets/product-rose.webp' },
      { name: 'Green', price: 25000, priceStr: '₦25,000', img: '/assets/product-rose.webp' }
    ],
    media: [
      { type: 'image', src: '/assets/product-rose.webp', label: 'Studio Cover' },
      { type: 'image', src: '/assets/rose-sucker-colors.webp', label: 'Colors' },
      { type: 'video', src: '/assets/rose-sucker-demo.mp4', thumb: '/assets/product-rose.webp', label: 'Live Video Demo' }
    ],
    desc: 'Whisper-quiet air waves and velvety soft touch. Pure, effortless calm.',
    specs: [
      { label: 'Material', value: '100% Medical-Grade Liquid Silicone' },
      { label: 'Sound Level', value: '< 30 dB (Whisper Silent)' },
      { label: 'Waterproof', value: 'IPX7 - Waterproof' },
      { label: 'Battery', value: 'Magnetic USB Rechargeable' }
    ],
    material: '100% Medical-Grade Liquid Silicone',
    acoustics: '< 30 dB (Whisper Silent)',
    freq: 72,
    pattern: 'surge'
  },

  'rose-blossom': {
    id: 'rose-blossom',
    title: 'The Rose Sucker',
    badge: 'BESTSELLER',
    price: 25000,
    priceStr: '₦25,000',
    img: '/assets/product-rose.webp',
    variants: [
      { name: 'Red', price: 25000, priceStr: '₦25,000', img: '/assets/product-rose.webp' },
      { name: 'Black', price: 25000, priceStr: '₦25,000', img: '/assets/product-rose.webp' },
      { name: 'Pink', price: 25000, priceStr: '₦25,000', img: '/assets/product-rose.webp' },
      { name: 'Purple', price: 25000, priceStr: '₦25,000', img: '/assets/product-rose.webp' },
      { name: 'Yellow', price: 25000, priceStr: '₦25,000', img: '/assets/product-rose.webp' },
      { name: 'Green', price: 25000, priceStr: '₦25,000', img: '/assets/product-rose.webp' }
    ],
    media: [
      { type: 'image', src: '/assets/product-rose.webp', label: 'Studio Cover' },
      { type: 'image', src: '/assets/rose-sucker-colors.webp', label: 'Colorways & USB' },
      { type: 'image', src: '/assets/rose-sucker-box.webp', label: 'Collector Vault' },
      { type: 'image', src: '/assets/rose-sucker-glow.webp', label: 'Night Glow Edition' },
      { type: 'video', src: '/assets/rose-sucker-demo.mp4', thumb: '/assets/product-rose.webp', label: 'Live Video Demo' }
    ],
    desc: 'Sculpted like an innocent blooming rose, engineered like an absolute powerhouse. Uses gentle aerodynamic air-wave pulses to stimulate without direct friction, taking you from a teasing flutter to an undeniable crescendo in minutes.',
    specs: [
      { label: 'Material', value: '100% Medical-Grade Liquid Silicone' },
      { label: 'Sound Level', value: '< 30 dB (Whisper Silent)' },
      { label: 'Waterproof', value: 'IPX7 - Waterproof' },
      { label: 'Battery', value: 'Magnetic USB Rechargeable' }
    ],
    material: '100% Medical-Grade Liquid Silicone',
    acoustics: '< 30 dB (Whisper Silent)',
    freq: 72,
    pattern: 'surge'
  },
  'pulsating-rose': {
    id: 'pulsating-rose',
    title: 'Pulsating Rose',
    badge: 'NEW ARRIVAL',
    price: 35000,
    priceStr: '₦35,000',
    img: '/assets/rose-pair-duo.webp',
    variants: [
      { name: 'Sucker', price: 35000, priceStr: '₦35,000', img: '/assets/rose-sucker-variant.webp' },
      { name: 'Licker', price: 35000, priceStr: '₦35,000', img: '/assets/rose-licker-variant.webp' }
    ],
    media: [
      { type: 'image', src: '/assets/rose-pair-duo.webp', label: 'Duo Models' },
      { type: 'image', src: '/assets/rose-pair-boxes.webp', label: 'Packaging & Variants' },
      { type: 'image', src: '/assets/rose-sucker-variant.webp', label: 'Sucker Variant' },
      { type: 'image', src: '/assets/rose-licker-variant.webp', label: 'Licker Variant' },
      { type: 'video', src: '/assets/rose-pulsating-demo.mp4', thumb: '/assets/rose-pair-duo.webp', label: 'Live Video Demo' }
    ],
    desc: 'Dual oral sensation options sculpted into a blooming rose silhouette. Choose the Sucker for airtight pulsing flutter waves, or the Licker for rhythmic tongue-stroking ecstasy.',
    specs: [
      { label: 'Material', value: '100% Medical-Grade Liquid Silicone' },
      { label: 'Sound Level', value: '< 30 dB (Whisper Silent)' },
      { label: 'Waterproof', value: 'IPX7 - Waterproof' },
      { label: 'Battery', value: 'Magnetic USB Rechargeable' }
    ],
    material: '100% Medical-Grade Liquid Silicone',
    acoustics: '< 30 dB (Whisper Silent)',
    freq: 72,
    pattern: 'pulse & flutter'
  },
  'sceptre-wand': {
    id: 'sceptre-wand',
    title: 'The Mini Wand',
    badge: 'DEEP RUMBLE',
    price: 15000,
    priceStr: '₦15,000',
    img: '/assets/product-wand.webp',
    variants: [
      { name: 'Black', price: 15000, priceStr: '₦15,000', img: '/assets/product-wand.webp' },
      { name: 'Pink', price: 15000, priceStr: '₦15,000', img: '/assets/mini-wand-colors.webp' },
      { name: 'Purple', price: 15000, priceStr: '₦15,000', img: '/assets/mini-wand-colors.webp' },
      { name: 'Green', price: 15000, priceStr: '₦15,000', img: '/assets/mini-wand-colors.webp' }
    ],
    media: [
      { type: 'image', src: '/assets/product-wand.webp', label: 'Studio Cover' },
      { type: 'image', src: '/assets/mini-wand-colors.webp', label: 'All 4 Colors' },
      { type: 'image', src: '/assets/mini-wand-hand.webp', label: 'In-Hand Scale' },
      { type: 'video', src: '/assets/mini-wand-demo.mp4', thumb: '/assets/product-wand.webp', label: 'Live Video Demo' }
    ],
    desc: 'Don’t let the compact silhouette fool you. The Mini Wand packs full-sized, bone-deep vibrations into a palm-sized frame with a 360° flexible silicone head. Perfect for pinpoint clitoral stimulation, all-over tension relief, or slipping into an overnight bag.',
    specs: [
      { label: 'Material', value: 'Silky Medical Silicone & Textured Grip' },
      { label: 'Sound Level', value: '< 30 dB (Subtle & Discreet)' },
      { label: 'Waterproof', value: 'Splashproof & Easy Clean' },
      { label: 'Battery', value: 'USB Fast Charging' }
    ],
    material: 'Silky Medical-Grade Silicone & Textured Wave Grip',
    acoustics: '< 30 dB (Subtle & Discreet)',
    freq: 85,
    pattern: 'continuous'
  },
  'siren-app': {
    id: 'siren-app',
    title: 'The Siren',
    badge: 'ABUJA EXCLUSIVE',
    price: 27000,
    priceStr: '₦27,000',
    img: '/assets/siren-app-red.webp',
    variants: [
      { name: 'Red', price: 27000, priceStr: '₦27,000', img: '/assets/siren-app-red.webp' },
      { name: 'White', price: 27000, priceStr: '₦27,000', img: '/assets/siren-app-white.webp' }
    ],
    media: [
      { type: 'image', src: '/assets/siren-app.webp', label: 'Studio Cover' },
      { type: 'image', src: '/assets/siren-app-red.webp', label: 'Red' },
      { type: 'image', src: '/assets/siren-app-white.webp', label: 'White' },
      { type: 'video', src: '/assets/siren-app-demo.mp4', thumb: '/assets/siren-app.webp', label: 'Live Video Demo' }
    ],
    desc: 'Long distance? What distance? Discreet, whisper-quiet, and ergonomically curved to slip seamlessly into your panties. Hand full control over to your partner from across the room or across the globe via smartphone app-or surrender to customized rhythm playlists and music vibration modes.',
    specs: [
      { label: 'Material', value: 'Silky Medical Liquid Silicone' },
      { label: 'Sound Level', value: '< 30 dB (Discreet in Public)' },
      { label: 'Waterproof', value: 'IPX7 - Waterproof' },
      { label: 'Connectivity', value: 'Bluetooth App Sync (iOS & Android)' },
      { label: 'Battery', value: 'Magnetic USB Rechargeable' }
    ],
    material: 'Silky Medical-Grade Liquid Silicone & Flexible Ergonomic Tail',
    acoustics: '< 30 dB (Discreet in Public)',
    freq: 95,
    pattern: 'bluetooth'
  },
  'lipstick-vibe': {
    id: 'lipstick-vibe',
    title: 'Lipstick Vibe',
    badge: 'RECHARGEABLE',
    price: 22000,
    priceStr: '₦22,000',
    img: '/assets/lipstick-hand.webp',
    media: [
      { type: 'image', src: '/assets/lipstick-vibe.webp', label: 'White' },
      { type: 'image', src: '/assets/lipstick-hand.webp', label: 'White (In-Hand)' },
      { type: 'video', src: '/assets/lipstick-demo.mp4', thumb: '/assets/lipstick-vibe.webp', label: 'Live Video Demo' }
    ],
    desc: 'The ultimate embarrassment-proof secret. Disguised in plain sight as a chic white and gold designer lipstick. Toss it into your handbag, cosmetic pouch, or desk drawer without fear-nobody will ever look twice. Features a velvet-soft angled silicone bullet, multiple whisper-quiet vibration speeds, and convenient USB recharging.',
    specs: [
      { label: 'Material', value: 'Medical-Grade Soft Silicone & Gold Alloy' },
      { label: 'Sound Level', value: '< 25 dB (Total Stealth)' },
      { label: 'Discretion', value: 'Authentic Lipstick Silhouette' },
      { label: 'Battery', value: 'Discreet USB Rechargeable' }
    ],
    material: 'Medical-Grade Soft Silicone & Electroplated Gold Alloy',
    acoustics: '< 25 dB (Total Stealth & Discretion)',
    freq: 78,
    pattern: 'stealth'
  },
  'sculpted-dildo': {
    id: 'sculpted-dildo',
    title: 'The Contour Shaft',
    badge: 'DUAL SIZE',
    price: 15000,
    priceStr: '₦15,000 (6") • ₦17,000 (7")',
    img: '/assets/dildo-trio.webp',
    variants: [
      { name: 'Tan', price: 15000, priceStr: '₦15,000', img: '/assets/dildo-tan.webp' },
      { name: 'Brown', price: 15000, priceStr: '₦15,000', img: '/assets/dildo-bronze.webp' },
      { name: 'Black', price: 15000, priceStr: '₦15,000', img: '/assets/dildo-noir.webp' },
      { name: 'Tan', price: 17000, priceStr: '₦17,000', img: '/assets/dildo-tan.webp' },
      { name: 'Brown', price: 17000, priceStr: '₦17,000', img: '/assets/dildo-bronze.webp' },
      { name: 'Black', price: 17000, priceStr: '₦17,000', img: '/assets/dildo-noir.webp' }
    ],
    media: [
      { type: 'image', src: '/assets/dildo-trio.webp', label: 'All 3 Colors' },
      { type: 'image', src: '/assets/dildo-tan.webp', label: 'Tan' },
      { type: 'image', src: '/assets/dildo-bronze.webp', label: 'Brown' },
      { type: 'image', src: '/assets/dildo-noir.webp', label: 'Black' }
    ],
    desc: 'Anatomically sculpted with a lifelike contoured shaft, raised head, and heavy-duty hands-free suction base that mounts firmly to shower tiles, mirrors, and flat surfaces. Fully harness-ready and crafted from velvety, body-safe material. Choose between 6" (₦15,000) and 7" (₦17,000) in three rich skin tones.',
    specs: [
      { label: 'Material', value: 'Ultra-Pure Medical PVC & Body-Safe Silicone' },
      { label: 'Mounting', value: 'Heavy-Duty Hands-Free Suction Base' },
      { label: 'Waterproof', value: '100% Waterproof & Submersible' },
      { label: 'Compatibility', value: 'Harness Ready & Shower Compatible' }
    ],
    material: 'Ultra-Pure Medical PVC & Body-Safe Silicone with Suction Base',
    acoustics: '100% Waterproof & Harness Compatible',
    freq: 0,
    pattern: 'manual'
  },
  'thrusting-dildo': {
    id: 'thrusting-dildo',
    title: 'Kinetic Thrusting Shaft',
    badge: 'REMOTE CONTROLLED',
    price: 45000,
    priceStr: '₦45,000',
    img: '/assets/thrusting-dildo-duo.webp',
    variants: [
      { name: 'Black', price: 45000, priceStr: '₦45,000', img: '/assets/thrusting-dildo-black.webp' },
      { name: 'Brown', price: 45000, priceStr: '₦45,000', img: '/assets/thrusting-dildo-brown.webp' },
      { name: 'Tan', price: 45000, priceStr: '₦45,000', img: '/assets/thrusting-dildo-tan.webp' }
    ],
    media: [
      { type: 'image', src: '/assets/thrusting-dildo-duo.webp', label: 'Dual Colors (In-Hand)' },
      { type: 'image', src: '/assets/thrusting-dildo-kit.webp', label: 'Complete Remote Kit' },
      { type: 'image', src: '/assets/thrusting-dildo-black.webp', label: 'Black Variant' },
      { type: 'image', src: '/assets/thrusting-dildo-brown.webp', label: 'Brown Variant' },
      { type: 'image', src: '/assets/thrusting-dildo-tan.webp', label: 'Tan Variant' },
      { type: 'video', src: '/assets/thrusting-dildo-demo-1.mp4', thumb: '/assets/thrusting-dildo-duo.webp', label: 'Thrusting Action Demo 1' },
      { type: 'video', src: '/assets/thrusting-dildo-demo-2.mp4', thumb: '/assets/thrusting-dildo-kit.webp', label: 'Remote Control Demo 2' },
      { type: 'video', src: '/assets/thrusting-dildo-demo-3.mp4', thumb: '/assets/thrusting-dildo-brown.webp', label: 'Brown Thrusting Demo 3' }
    ],
    desc: 'Unstoppable motorized rhythm at the press of a button. Engineered with high-torque reciprocating thrusting mechanics and deep vibration rumbles, completely controlled hands-free via wireless ergonomic remote. Features a heavy-duty suction base that locks firmly onto flat surfaces or shower tiles.',
    specs: [
      { label: 'Material', value: 'Ultra-Pure Body-Safe Silicone & Suction Base' },
      { label: 'Action', value: 'Motorized Reciprocating Thrusting & Rumbles' },
      { label: 'Control', value: 'Wireless Ergonomic Remote Control (Included)' },
      { label: 'Mounting', value: 'Heavy-Duty Hands-Free Suction Lock Base' },
      { label: 'Waterproof', value: 'IPX7 Waterproof Shaft (Shower & Wash Safe)' },
      { label: 'Battery', value: 'USB Magnetic Rechargeable Shaft' }
    ],
    material: 'Ultra-Pure Body-Safe Silicone with Suction Base',
    acoustics: 'High-Torque Motorized Thrusting & Sub-Bass Rumble',
    freq: 60,
    pattern: 'thrust'
  },
  'sucking-rabbit': {
    id: 'sucking-rabbit',
    title: 'The Sucking Rabbit',
    badge: 'AIR-PULSE SUCTION',
    price: 35000,
    priceStr: '₦35,000',
    img: '/assets/sucking-rabbit.webp',
    media: [
      { type: 'image', src: '/assets/sucking-rabbit.webp', label: 'Studio Showcase' },
      { type: 'image', src: '/assets/sucking-rabbit-box.webp', label: 'Packaging Vault' },
      { type: 'video', src: '/assets/sucking-rabbit-demo.mp4', thumb: '/assets/sucking-rabbit.webp', label: 'Live Suction Demo' }
    ],
    desc: 'The legendary rabbit silhouette reimagined for absolute sensory overload. Combines fluttering air-pulse clitoral suction ears with a flexible, deeply ribbed shaft designed to reach and stimulate the G-spot. Independent dual motor controls let you tailor your vibration speed and suction intensity simultaneously.',
    specs: [
      { label: 'Material', value: 'Silky Medical-Grade Liquid Silicone & Pearlescent Handle' },
      { label: 'Dual Stimulation', value: 'Air-Wave Clitoral Suction + G-Spot Shaft Vibration' },
      { label: 'Sound Level', value: '< 35 dB (Discreet & Powerful)' },
      { label: 'Waterproof', value: 'IPX7 Waterproof (Fully Submersible in Bath/Shower)' },
      { label: 'Battery', value: 'Magnetic USB Fast Rechargeable' }
    ],
    material: 'Silky Medical-Grade Liquid Silicone & Pearlescent Handle',
    acoustics: '< 35 dB (Discreet & Powerful)',
    freq: 80,
    pattern: 'dual'
  },
  'non-vibrating-plugs': {
    id: 'non-vibrating-plugs',
    title: 'Contour Crystal Plugs',
    badge: 'NON-VIBRATING',
    price: 8000,
    priceStr: '₦8,000 (S) • ₦9,000 (M) • ₦10,000 (L)',
    img: '/assets/plugs-vault-chest.webp',
    variants: [
      { name: 'Small', price: 8000, priceStr: '₦8,000', img: '/assets/plug-size-small.webp' },
      { name: 'Medium', price: 9000, priceStr: '₦9,000', img: '/assets/plug-size-medium.webp' },
      { name: 'Large', price: 10000, priceStr: '₦10,000', img: '/assets/plug-size-large.webp' }
    ],
    media: [
      { type: 'image', src: '/assets/plugs-vault-chest.webp', label: 'Collector Vault Chest (All Plugs)' },
      { type: 'image', src: '/assets/plugs-lineup-all.webp', label: 'Full Lineup of All Sizes & Finishes' },
      { type: 'image', src: '/assets/plugs-jeweled-trio.webp', label: 'Faceted Jeweled Chrome Trio' },
      { type: 'image', src: '/assets/plugs-silicone-trio.webp', label: 'Velvet Silicone Trio (In-Hand)' },
      { type: 'image', src: '/assets/plugs-metal-glove.webp', label: 'Chrome Metal Trio (In-Hand)' },
      { type: 'image', src: '/assets/plug-size-small.webp', label: 'Small Size (₦8,000)' },
      { type: 'image', src: '/assets/plug-size-medium.webp', label: 'Medium Size (₦9,000)' },
      { type: 'image', src: '/assets/plug-size-large.webp', label: 'Large Size (₦10,000)' }
    ],
    desc: 'Anatomically tapered for seamless insertion and effortless all-day wear. Crafted in premium non-porous body-safe materials with a slim ergonomic neck and wide flared anchor base for complete safety and confidence. Available in Small (₦8,000), Medium (₦9,000), and Large (₦10,000).',
    specs: [
      { label: 'Finishes', value: 'Velvet Silicone & Mirror Chrome with Faceted Gems' },
      { label: 'Safety', value: 'Slim Flexible Neck with Flared Anchor Base' },
      { label: 'Calibrated Sizing', value: 'Small (₦8k) • Medium (₦9k) • Large (₦10k)' },
      { label: 'Waterproof', value: '100% Waterproof & Submersible (Temperature Play Ready)' },
      { label: 'Hygiene', value: 'Non-Porous, Hypoallergenic & Easy to Clean' }
    ],
    material: 'Body-Safe Liquid Silicone & Solid Chrome Alloy',
    acoustics: '100% Waterproof & Temperature Play Compatible',
    freq: 0,
    pattern: 'manual'
  },
  'rabbit-cock-ring': {
    id: 'rabbit-cock-ring',
    title: 'Rabbit Cock Ring',
    badge: 'RECHARGEABLE',
    price: 25000,
    priceStr: '₦25,000',
    img: '/assets/rabbit-cock-ring.webp',
    media: [
      { type: 'image', src: '/assets/rabbit-cock-ring.webp', label: 'Studio Showcase' },
      { type: 'image', src: '/assets/rabbit-cock-ring-gold.webp', label: 'In-Hand Scale & Charger' },
      { type: 'video', src: '/assets/rabbit-cock-ring-demo.mp4', thumb: '/assets/rabbit-cock-ring.webp', label: 'Live Vibration Demo' }
    ],
    desc: 'Engineered for shared ecstasy and extended stamina. Crafted from ultra-stretchy, silky liquid silicone with an ergonomic dual-loop design that gently restricts blood flow for firmer, longer-lasting erections while simultaneously thrilling her clitoris with powerful buzzing rabbit ears.',
    specs: [
      { label: 'Material', value: '100% Ultra-Elastic Medical Liquid Silicone' },
      { label: 'Couples Function', value: 'Erection Support + Clitoral Flutter Teaser' },
      { label: 'Sound Level', value: '< 30 dB (Whisper Quiet Power)' },
      { label: 'Waterproof', value: 'IPX7 Waterproof (Shower & Bath Safe)' },
      { label: 'Battery', value: 'Magnetic USB Fast Rechargeable' }
    ],
    material: '100% Ultra-Elastic Medical Liquid Silicone',
    acoustics: '< 30 dB (Whisper Quiet Power)',
    freq: 75,
    pattern: 'couples'
  },
  'creature-cock-ring': {
    id: 'creature-cock-ring',
    title: 'Creature Cock Ring',
    badge: 'STAMINA LOCK',
    price: 15000,
    priceStr: '₦15,000',
    img: '/assets/creature-cock-ring.webp',
    media: [
      { type: 'image', src: '/assets/creature-cock-ring.webp', label: 'Packaging Vault & Dimensions Card' },
      { type: 'image', src: '/assets/creature-cock-ring-fitted.webp', label: 'Shaft-Fitted Ergonomic Contour' },
      { type: 'image', src: '/assets/creature-cock-ring-hand.webp', label: 'Textured Spine & Grip (In-Hand)' }
    ],
    desc: 'Engineered by S-HANDE for unmatched stamina control and extended endurance. Crafted from velvety, medical-grade liquid silicone with an ergonomic contoured spine and dual-retention loops. Locks firm blood flow, prolongs hardness, separates testicles comfortably, and provides an effortless hands-free grip without vibration distraction.',
    specs: [
      { label: 'Brand & Model', value: 'S-HANDE Creature Ergonomic Cock Ring' },
      { label: 'Material', value: '100% Medical-Grade Liquid Silicone' },
      { label: 'Length', value: '142 mm (5.59 inches)' },
      { label: 'Dual Loops', value: '34 mm Base Ring & 47 mm Retention Loop' },
      { label: 'Function', value: 'Non-Vibrating Stamina Lock & Delay' },
      { label: 'Waterproof', value: '100% Waterproof & Submersible' }
    ],
    material: 'Ultra-Pure Medical Liquid Silicone & Ergonomic Contoured Spine',
    acoustics: '100% Silent (Non-Vibrating Ergonomic Design)',
    freq: 0,
    pattern: 'manual'
  },
  'pocket-bullet': {
    id: 'pocket-bullet',
    title: 'Velvet Pocket Bullet',
    badge: 'POCKET POWER',
    price: 15000,
    priceStr: '₦15,000',
    img: '/assets/bullet-vibe-all-colors.webp',
    variants: [
      { name: 'Fuchsia', price: 15000, priceStr: '₦15,000', img: '/assets/bullet-vibe-all-colors.webp' },
      { name: 'Black', price: 15000, priceStr: '₦15,000', img: '/assets/bullet-vibe-matte-trio.webp' },
      { name: 'Blush', price: 15000, priceStr: '₦15,000', img: '/assets/bullet-vibe-matte-trio.webp' },
      { name: 'Purple', price: 15000, priceStr: '₦15,000', img: '/assets/bullet-vibe-matte-trio.webp' },
      { name: 'Chrome', price: 15000, priceStr: '₦15,000', img: '/assets/bullet-vibe-all-colors.webp' }
    ],
    media: [
      { type: 'image', src: '/assets/bullet-vibe-all-colors.webp', label: 'All 5 Colors In-Hand' },
      { type: 'image', src: '/assets/bullet-vibe-matte-trio.webp', label: 'Velvet Matte Colorways' },
      { type: 'image', src: '/assets/bullet-vibe-size-scale.webp', label: 'Scale Comparison & Hand Grip' },
      { type: 'video', src: '/assets/bullet-vibe-demo.mp4', thumb: '/assets/bullet-vibe-all-colors.webp', label: 'Live Vibration Demo' }
    ],
    desc: 'Pure concentrated power in a sleek, lipstick-sized silhouette. Engineered with a whisper-quiet high-torque micro motor and 10 dynamic pulse patterns. Features a velvety soft-touch silicone body (or mirror chrome) with single-button intuitive control. Travel-friendly, 100% waterproof, and completely discreet.',
    specs: [
      { label: 'Vibration Modes', value: '10 Multi-Speed Rhythms & Pulses' },
      { label: 'Finishes', value: '5 Colorways (Fuchsia, Black, Blush, Purple, Chrome)' },
      { label: 'Sound Level', value: '< 35 dB (Sub-Whisper Travel Friendly)' },
      { label: 'Waterproof', value: 'IPX7 Waterproof (Bath & Shower Safe)' },
      { label: 'Portability', value: 'Compact Pocket & Purse Scale' }
    ],
    material: 'Body-Safe Velvet Liquid Silicone & Mirror-Plated Chrome',
    acoustics: '< 35 dB (Discreet Travel Power)',
    freq: 65,
    pattern: 'pulse'
  },
  'contour-bullet-6inch': {
    id: 'contour-bullet-6inch',
    title: 'Heart Bullet 6"',
    badge: '6 INCHES',
    price: 18000,
    priceStr: '₦18,000',
    img: '/assets/bullet-6inch-in-hand.webp',
    variants: [
      { name: 'Purple', price: 18000, priceStr: '₦18,000', img: '/assets/bullet-6inch-in-hand.webp' },
      { name: 'Black', price: 18000, priceStr: '₦18,000', img: '/assets/bullet-6inch-in-hand.webp' },
      { name: 'Fuchsia', price: 18000, priceStr: '₦18,000', img: '/assets/bullet-6inch-in-hand.webp' }
    ],
    media: [
      { type: 'image', src: '/assets/bullet-6inch-in-hand.webp', label: 'All 3 Colors In-Hand' },
      { type: 'image', src: '/assets/bullet-6inch-kit.webp', label: 'Complete Kit & USB Charger' },
      { type: 'video', src: '/assets/bullet-6inch-demo.mp4', thumb: '/assets/bullet-6inch-in-hand.webp', label: 'Live Vibration Rhythm Demo' }
    ],
    desc: 'Extended 6-inch slender reach capped with a brilliant chrome crown and tactile heart button. Features 10 escalating vibration rumbles and flutter rhythms engineered for pinpoint clitoral and full-body pleasure. USB rechargeable with whisper-silent motor and liquid silicone finish.',
    specs: [
      { label: 'Length', value: '6.0 inches (152 mm) Slender Silhouette' },
      { label: 'Control', value: 'One-Touch Tactile Heart Button & Chrome Crown' },
      { label: 'Vibration Modes', value: '10 Multi-Speed Rhythms & Escalating Pulses' },
      { label: 'Sound Level', value: '< 35 dB (Discreet Whisper Power)' },
      { label: 'Waterproof', value: 'IPX7 Waterproof (Bath & Shower Safe)' },
      { label: 'Battery', value: 'USB Magnetic Fast Rechargeable' }
    ],
    material: 'Ultra-Pure Velvet Liquid Silicone & Mirror Chrome Alloy',
    acoustics: '< 35 dB (Discreet Whisper Power)',
    freq: 70,
    pattern: 'pulse'
  },
  'sleek-bullet-7inch': {
    id: 'sleek-bullet-7inch',
    title: 'Sleek Bullet 7"',
    badge: '7 INCHES',
    price: 20000,
    priceStr: '₦20,000',
    img: '/assets/bullet-7inch-metallic-pair.webp',
    variants: [
      { name: 'Magnetic', price: 20000, priceStr: '₦20,000', img: '/assets/bullet-7inch-magnetic-pin-pair.webp' },
      { name: 'Pin', price: 20000, priceStr: '₦20,000', img: '/assets/bullet-7inch-floral-display.webp' }
    ],
    media: [
      { type: 'image', src: '/assets/bullet-7inch-metallic-pair.webp', label: 'Dual Metallic Showcase' },
      { type: 'image', src: '/assets/bullet-7inch-magnetic-pin-pair.webp', label: 'Magnetic (Flat Top) vs Pin Charger' },
      { type: 'image', src: '/assets/bullet-7inch-floral-display.webp', label: 'Floral Scale Showcase' },
      { type: 'video', src: '/assets/bullet-7inch-demo.mp4', thumb: '/assets/bullet-7inch-metallic-pair.webp', label: 'Live Rhythm & Power Demo' },
      { type: 'video', src: '/assets/bullet-7inch-action.mp4', thumb: '/assets/bullet-7inch-magnetic-pin-pair.webp', label: 'Action & Speed Demo' }
    ],
    desc: 'Extended 7-inch luxury metallic silhouette delivering high-velocity deep rumbling vibrations. Available in a seamless flat-top magnetic rechargeable edition and a classic fast-charging pin edition. Fully waterproof, whisper quiet, and ergonomically balanced for pinpoint sensations.',
    specs: [
      { label: 'Length', value: '7.0 inches (178 mm) Extended Shaft' },
      { label: 'Charging Variants', value: 'Magnetic Contact (Flat Top) / Fast DC Pin' },
      { label: 'Vibration Modes', value: '10 Multi-Frequency Rumbles & Waves' },
      { label: 'Sound Level', value: '< 35 dB (Discreet Luxury Power)' },
      { label: 'Waterproof', value: 'IPX7 Waterproof (Bath & Shower Safe)' },
      { label: 'Battery', value: 'USB Fast Rechargeable' }
    ],
    material: 'Body-Safe Velvet Liquid Silicone & Mirror Plated Alloy',
    acoustics: '< 35 dB (Discreet Luxury Power)',
    freq: 75,
    pattern: 'pulse'
  },
  'rose-jump-egg': {
    id: 'rose-jump-egg',
    title: 'Rose Jump Egg',
    badge: 'APP CONNECT',
    price: 28000,
    priceStr: '₦28,000',
    img: '/assets/rose-jump-egg-kit.webp',
    media: [
      { type: 'image', src: '/assets/rose-jump-egg-kit.webp', label: 'Egg, Packaging & USB Cable' },
      { type: 'image', src: '/assets/rose-jump-egg-manual.webp', label: 'Instruction Manual & Complete Kit' },
      { type: 'video', src: '/assets/rose-jump-egg-demo.mp4', thumb: '/assets/rose-jump-egg-kit.webp', label: 'Live Vibration Rhythm & App Demo' }
    ],
    desc: 'Discreet, ultra-powerful egg vibrator with an ergonomic retrieval tail and external teaser tip. Seamlessly syncs with your smartphone for intimate long-distance partner control, customized vibration playlists, sound-activated pulsing, and explosive pinpoint pleasure whether at home or out in public.',
    specs: [
      { label: 'Control', value: 'Smartphone App (iOS & Android) + Manual Base Control' },
      { label: 'Long Distance', value: 'Global Partner Control via Internet Sync' },
      { label: 'Design', value: 'Ergonomic Jump Egg with External Teaser Tail' },
      { label: 'Sound Level', value: '< 30 dB (Discreet In-Public Wear)' },
      { label: 'Waterproof', value: 'IPX7 Waterproof & Easy Clean' },
      { label: 'Battery', value: 'USB Fast Rechargeable (Pin Cable Included)' }
    ],
    material: 'Body-Safe Velvety Medical Liquid Silicone',
    acoustics: '< 30 dB (Discreet in Public)',
    freq: 90,
    pattern: 'bluetooth'
  },
  'african-brute': {
    id: 'african-brute',
    title: 'African Brute Tonic',
    badge: 'STAMINA',
    price: 27000,
    priceStr: '₦27,000',
    img: '/assets/african-brute.webp',
    media: [
      { type: 'image', src: '/assets/african-brute.webp', label: 'Bottle Front' },
      { type: 'image', src: '/assets/african-brute-back.webp', label: 'Directions & NAFDAC Label' }
    ],
    desc: 'An authentic African botanical elixir scientifically crafted with 8 potent natural aphrodisiac extracts including Corynanthe Yohimbe, Muira Puama, and Cola Acuminata. Formulated to enhance stamina, maximize blood flow to sensitive zones, revitalize libido, and intensify climax sensations.',
    specs: [
      { label: 'Volume', value: '500ml Oral Liquid Tonic' },
      { label: 'Certification', value: 'NAFDAC Reg No. A7-5237L' },
      { label: 'Active Formula', value: '8 Traditional African Botanical Extracts' },
      { label: 'Directions', value: '5 Tablespoons (40ml) 30-40 mins before intimacy' }
    ],
    material: '100% Traditional African Botanical Extracts (NAFDAC Reg No. A7-5237L)',
    acoustics: 'Oral Liquid Tonic (500ml) • Rapid Absorption',
    freq: 0,
    pattern: 'herbal'
  },
  'emerald-snakeskin-bdsm-trunk': {
    "id": "emerald-snakeskin-bdsm-trunk",
    "title": "Emerald Bondage Trunk",
    "badge": "10-PIECE VAULT",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_8501.webp",
    "desc": "An opulent collector trunk crafted in embossed emerald snakeskin leather with satin crimson lining. Includes heavy-gauge faux-leather wrist cuffs, ankle restraints, connector straps, studded collar with leash, silicone ball gag, and a braided multi-tail flogger with polished gold-tone hardware.",
    "specs": [
        {
            "label": "Ensemble",
            "value": "Collector Chest + 8 Deluxe Restraints"
        },
        {
            "label": "Finish",
            "value": "Emerald Snakeskin Leather & Ruby Velvet"
        },
        {
            "label": "Hardware",
            "value": "Heavy Duty Reinforced Gold-Tone Alloy"
        },
        {
            "label": "Comfort",
            "value": "Plush Padded Neoprene Inner Lining"
        }
    ],
    "material": "Embossed Vegan Leather, Gold Hardware & Soft Neoprene Lining",
    "acoustics": "Sensory Deprivation & Bondage Suite",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_8501.webp",
            "label": "Emerald Bondage Trunk"
        }
    ]
},
  'bdsm-kit-essentials': {
    id: 'bdsm-kit-essentials',
    title: 'Bondage Essentials Kit',
    badge: 'BESTSELLER',
    price: 22000,
    priceStr: '₦22,000',
    img: '/assets/10pc-bdsm-1.jpg',
    desc: 'Curated 10-piece luxury BDSM starter collection featuring plush padded restraints, sensory blindfold, soft feather tickler, and bondage essentials for thrilling bedroom submission.',
    specs: [
      { label: 'Includes', value: '10-Piece Kit: Restraints, Blindfold, Whip, Gag, Collar & More' },
      { label: 'Comfort', value: 'Padded Body-Safe Vegan Leather' },
      { label: 'Hardware', value: 'Quick-Release Alloy Clasps' },
      { label: 'Packaging', value: '100% Plain Discreet Courier Bag' }
    ],
    material: 'Body-Safe Vegan Leather, Velvet Padding & Alloy Hardware',
    acoustics: 'Sensual Bondage & Sensory Play',
    freq: 70,
    pattern: 'luxe',
    media: [
      { type: 'image', src: '/assets/10pc-bdsm-1.jpg', label: '10-Piece Bondage Kit Overview' },
      { type: 'image', src: '/assets/10pc-bdsm-2.jpg', label: 'Restraints & Cuffs Detail' },
      { type: 'image', src: '/assets/10pc-bdsm-3.jpg', label: 'Accessories & Finishes' },
      { type: 'image', src: '/assets/10pc-bdsm-4.jpg', label: 'Complete 10-Piece Collection' }
    ],
    inStock: true,
    variants: [
      { name: 'Black', price: 22000, priceStr: '₦22,000', img: '/assets/10pc-bdsm-1.jpg' }
    ]
  },
  'leather-bondage-chest': {
    "id": "leather-bondage-chest",
    "title": "Noir Boudoir Chest",
    "badge": "LUXURY BDSM VAULT",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_8618.webp",
    "desc": "Encased in a lockable high-gloss black crocodile-embossed vanity trunk with crimson velvet interior. Features a seductive cat-eye masquerade mask with red piping, padded heart impact paddle, adjustable wrist & ankle cuffs, leash, and gag.",
    "specs": [
        {
            "label": "Includes",
            "value": "Cat Mask, Heart Paddle, Cuffs, Collar & Leash"
        },
        {
            "label": "Trunk Case",
            "value": "Black Crocodile Embossed Lockable Trunk"
        },
        {
            "label": "Accent",
            "value": "High-Contrast Red Edge-Stitching"
        },
        {
            "label": "Safety",
            "value": "Quick-Release Swivel Alloy Clasps"
        }
    ],
    "material": "Crocodile Vegan Leather & Red Velvet Padding",
    "acoustics": "Domination & Sensual Discipline",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_8618.webp",
            "label": "Noir Boudoir Chest"
        }
    ]
},
  'love-is-a-gamble-kit': {
    "id": "love-is-a-gamble-kit",
    "title": "Gamble Intimacy Kit",
    "badge": "COUPLES STARTER",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_1284.webp",
    "desc": "A playful boudoir starter set combining plush pink fur handcuffs, a delicate tickler feather, soft satin blindfold, and glow-in-the-dark Kama Sutra intimacy dice. Surrender anticipation to the roll of the dice.",
    "specs": [
        {
            "label": "Contents",
            "value": "Fur Cuffs, Satin Blindfold, Tickler, Glow Dice"
        },
        {
            "label": "Cuff Finish",
            "value": "Ultra-Soft Faux Fur with Safety Release Keys"
        },
        {
            "label": "Sensory",
            "value": "Sensory Deprivation & Feather Tease"
        }
    ],
    "material": "Faux Fur, Satin Silk, Natural Feather & Acrylic Dice",
    "acoustics": "Whisper Soft Sensory Play",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_1284.webp",
            "label": "Gamble Intimacy Kit"
        }
    ]
},
  'fluffy-bunny-tail-plugs': {
    "id": "fluffy-bunny-tail-plugs",
    "title": "Bunny Tail Plug",
    "badge": "FAUX FUR TAIL",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_0283.webp",
    "desc": "An ultra-soft plush faux-fur pom-pom bunny tail mounted to an ergonomically tapered plug. Available in silky liquid silicone stems and mirror-polished stainless steel stems capped with sparkling base jewels.",
    "specs": [
        {
            "label": "Tail Material",
            "value": "Hypoallergenic Ultra-Soft Faux Fur Pom-Pom"
        },
        {
            "label": "Shaft Material",
            "value": "Medical Silicone / Mirror Stainless Steel"
        },
        {
            "label": "Base",
            "value": "Ergonomic Flared Anchor with Embedded Crystal"
        }
    ],
    "material": "Plush Faux Fur & Medical Liquid Silicone / Stainless Steel",
    "acoustics": "Cosplay & Sensual Submission",
    "freq": 70,
    "pattern": "luxe",
    "variants": [
        {
            "name": "Scarlet",
            "price": 18000,
            "priceStr": "₦18,000",
            "img": "/assets/IMG_0283.webp"
        },
        {
            "name": "Noir",
            "price": 18000,
            "priceStr": "₦18,000",
            "img": "/assets/IMG_0284.webp"
        },
        {
            "name": "Violet",
            "price": 20000,
            "priceStr": "₦20,000",
            "img": "/assets/IMG_0286.webp"
        },
        {
            "name": "Blush",
            "price": 20000,
            "priceStr": "₦20,000",
            "img": "/assets/IMG_0288.webp"
        }
    ],
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_0283.webp",
            "label": "Bunny Tail Plug"
        }
    ]
},
  'shibari-bondage-rope': {
    "id": "shibari-bondage-rope",
    "title": "Braided Shibari Rope",
    "badge": "JAPANESE SHIBARI",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_5209.webp",
    "desc": "Authentic 10-meter Japanese-style twisted Shibari rope crafted from silky, skin-gentle braided cotton fibers. Zero friction burn, effortless knot tying, and high tensile strength for decorative suspension and sensual body ties.",
    "specs": [
        {
            "label": "Length",
            "value": "10 Meters (32.8 Feet)"
        },
        {
            "label": "Diameter",
            "value": "8mm Skin-Safe Twisted Weave"
        },
        {
            "label": "Texture",
            "value": "Silky Soft Fibers, Zero Rug Burn"
        }
    ],
    "material": "100% Skin-Gentle Braided Cotton Weave",
    "acoustics": "Silent Shibari Bondage Art",
    "freq": 70,
    "pattern": "luxe",
    "variants": [
        {
            "name": "Crimson",
            "price": 15000,
            "priceStr": "₦15,000",
            "img": "/assets/IMG_5209.webp"
        },
        {
            "name": "Midnight",
            "price": 15000,
            "priceStr": "₦15,000",
            "img": "/assets/IMG_5210.webp"
        }
    ],
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_5209.webp",
            "label": "Braided Shibari Rope"
        }
    ]
},
  'luxury-leather-cuffs': {
    "id": "luxury-leather-cuffs",
    "title": "Sovereign Leather Cuffs",
    "badge": "LEATHER RESTRAINTS",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_7072.webp",
    "desc": "Handcrafted black vegan leather wrist restraints lined with plush fleece to protect delicate skin. Interconnected by a detachable, polished gold link chain and dual swivel snap-hooks.",
    "specs": [
        {
            "label": "Lining",
            "value": "Ultra-Soft Fleece Padding"
        },
        {
            "label": "Hardware",
            "value": "High-Tensile Polished Gold-Tone Steel"
        },
        {
            "label": "Adjustability",
            "value": "Universal Buckle Fit (Wrists & Ankles)"
        }
    ],
    "material": "Heavy Vegan Leather & Polished Gold Alloy",
    "acoustics": "Restraint & Sweet Surrender",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_7072.webp",
            "label": "Sovereign Leather Cuffs"
        }
    ]
},
  'hogtie-set': {
    "id": "hogtie-set",
    "title": "Hogtie Set",
    "badge": "BDSM RESTRAINT",
    "price": 10000,
    "priceStr": "₦10,000",
    "img": "/assets/category-bdsm.webp",
    "desc": "A classic hogtie restraint set engineered for delicious immobility and surrender. Features durable reinforced straps with secure quick-connect swivel clips to anchor wrists and ankles in sensual submission. Only available in noir black.",
    "specs": [
        {
            "label": "Color",
            "value": "Black"
        },
        {
            "label": "Hardware",
            "value": "Reinforced Metal Swivel Clasps"
        },
        {
            "label": "Fit",
            "value": "Fully Adjustable Wrist & Ankle Straps"
        },
        {
            "label": "Comfort",
            "value": "Smooth Skin-Safe Padded Straps"
        }
    ],
    "material": "Durable Reinforced Leatherette & Heavy-Duty Hardware",
    "acoustics": "Complete Surrender & Bondage Play",
    "freq": 70,
    "pattern": "luxe",
    "variants": [
        {
            "name": "Black",
            "price": 10000,
            "priceStr": "₦10,000",
            "img": "/assets/category-bdsm.webp"
        }
    ],
    "media": [
        {
            "type": "image",
            "src": "/assets/category-bdsm.webp",
            "label": "Hogtie Set"
        }
    ]
},
  'restraint-bed-harness': {
    "id": "restraint-bed-harness",
    "title": "Boudoir Bed Harness",
    "badge": "SPREAD-EAGLE",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_1496.webp",
    "desc": "Discreet under-mattress bed restraint harness designed to transform any standard bed into an inescapable pleasure zone. Fully adjustable nylon straps slip silently beneath your mattress, leaving 4 plush cuffs accessible at each corner.",
    "specs": [
        {
            "label": "Compatibility",
            "value": "Universal Fits Twin, Queen, and King Beds"
        },
        {
            "label": "Straps",
            "value": "Heavy Duty Military Grade Woven Nylon"
        },
        {
            "label": "Cuffs",
            "value": "4 Padded Neoprene Limb Cuffs Included"
        }
    ],
    "material": "High-Tensile Woven Nylon & Soft Neoprene Limb Cuffs",
    "acoustics": "Under-Mattress Stealth Restraint",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_1496.webp",
            "label": "Boudoir Bed Harness"
        }
    ]
},
  'strap-on-harness-briefs': {
    "id": "strap-on-harness-briefs",
    "title": "Harness Briefs",
    "badge": "ABUJA ONLY",
    "price": 17000,
    "priceStr": "₦17,000",
    "img": "/assets/IMG_3561.webp",
    "desc": "Ergonomic faux-leather strap-on underwear briefs engineered with a rigid front O-ring plate for maximum thrusting stability. Features elasticized waist adjusters and side buckle cinches for an immovable, non-slip fit.",
    "specs": [
        {
            "label": "Design",
            "value": "Form-Fitting Low Rise Strap-On Briefs"
        },
        {
            "label": "O-Ring Size",
            "value": "1.75 inch (45mm) Heavy-Duty Metal Ring"
        },
        {
            "label": "Fit",
            "value": "Multi-Adjustable Elastic Side Straps"
        }
    ],
    "material": "Textured Faux Leather & Flexible Stretch Elastic",
    "acoustics": "Rigid Thrusting Stability",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_3561.webp",
            "label": "Leather Harness Briefs"
        }
    ]
},
  'strap-on-vegan-harness': {
    "id": "strap-on-vegan-harness",
    "title": "Strap-On Harness",
    "badge": "UNIVERSAL HARNESS",
    "price": 18000,
    "priceStr": "₦18,000",
    "img": "/assets/IMG_9851.webp",
    "desc": "Heavy-duty pebbled faux-leather strap-on harness featuring snap-on interchangeable O-rings (3 sizes included) to accommodate slim, medium, or girthy dildos. Wide elastic waistband keeps the base firmly anchored.",
    "specs": [
        {
            "label": "Rings Included",
            "value": "3 Sizes (Chrome Alloy & High-Elastic Rubber)"
        },
        {
            "label": "Waistband",
            "value": "Wide Comfort Stretch Elastic (Waist 26\"-48\")"
        },
        {
            "label": "Base Plate",
            "value": "Triple-Riveted Leather Shield"
        }
    ],
    "material": "Pebbled Vegan Leather, Chrome Rivets & Elastic",
    "acoustics": "Universal Dildo Harness Platform",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_9851.webp",
            "label": "Vegan Strap-On Harness"
        }
    ]
},
  'silicone-bone-gag': {
    "id": "silicone-bone-gag",
    "title": "Silicone Bone Gag",
    "badge": "ABUJA EXCLUSIVE",
    "price": 18000,
    "priceStr": "₦18,000",
    "img": "/assets/IMG_9989.webp",
    "desc": "Novelty dog bone silhouette crafted from seamless, medical-grade velvety silicone mounted to an adjustable vegan leather strap with red top-stitching and secure chrome roller buckle.",
    "specs": [
        {
            "label": "Mouthpiece",
            "value": "Ergonomic Contoured Silicone Dog Bone"
        },
        {
            "label": "Strap",
            "value": "Adjustable Vegan Leather with Metal Buckle"
        },
        {
            "label": "Safety",
            "value": "Zero Chemical Odor, Hypoallergenic & Easy Wash"
        }
    ],
    "material": "100% Medical Grade Liquid Silicone & Vegan Leather",
    "acoustics": "Sensory Speech Restriction",
    "freq": 70,
    "pattern": "luxe",
    "variants": [
        {
            "name": "Red",
            "img": "/assets/IMG_9989.webp"
        },
        {
            "name": "Black",
            "img": "/assets/IMG_9989.webp"
        },
        {
            "name": "Pink",
            "img": "/assets/IMG_9989.webp"
        }
    ],
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_9989.webp",
            "label": "Silicone Bone Gag"
        }
    ]
},
  'hemp-bondage-harness': {
    "id": "hemp-bondage-harness",
    "title": "Hemp Shibari Harness",
    "badge": "NATURAL FIBER",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_6900.webp",
    "desc": "Twisted natural hemp cuffs equipped with modern quick-slide tension locks. Wrap around wrists, ankles, or thighs in seconds without requiring complex knots, then lock or release with a single push.",
    "specs": [
        {
            "label": "Mechanism",
            "value": "Push-Button Spring Loaded Quick Sliders"
        },
        {
            "label": "Rope Fiber",
            "value": "Natural Braided Hemp Fibers"
        },
        {
            "label": "Usage",
            "value": "Thigh Spreaders, Wrist Cuffs & Ankle Binds"
        }
    ],
    "material": "Natural Hemp Cord & Heavy-Duty ABS Tension Sliders",
    "acoustics": "Instant Quick-Lock Bondage",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_6900.webp",
            "label": "Hemp Shibari Harness"
        }
    ]
},
  'twist-nipple-suckers': {
    "id": "twist-nipple-suckers",
    "title": "Twist Vacuum Suckers",
    "badge": "ABUJA EXCLUSIVE",
    "price": 11000,
    "priceStr": "₦11,000",
    "img": "/assets/IMG_2193.webp",
    "variants": [
        {
                "name": "Small",
                "price": 11000,
                "priceStr": "₦11,000",
                "img": "/assets/IMG_2193.webp"
        },
        {
                "name": "Large",
                "price": 12000,
                "priceStr": "₦12,000",
                "img": "/assets/IMG_2193.webp"
        }
],
    "desc": "Dual cylinder suction pumps engineered with a smooth twist-action screw piston. Simply position the soft silicone rim over nipples or clitoris and twist the dial clockwise to dial in calibrated vacuum pressure.",
    "sizes": ["Small", "Large"],
    "specs": [
        {
            "label": "Operation",
            "value": "Twist-Piston Calibrated Vacuum"
        },
        {
            "label": "Rim",
            "value": "Skin-Gentle Airtight Silicone Beveled Rim"
        },
        {
            "label": "Benefits",
            "value": "Heightened Sensitivity & Engorgement"
        }
    ],
    "material": "Medical Polystyrene & Soft Silicone Seal",
    "acoustics": "Silent Mechanical Vacuum Control",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_2193.webp",
            "label": "Twist Vacuum Suckers"
        }
    ]
},
  'crystal-glass-plugs': {
    "id": "crystal-glass-plugs",
    "title": "Crystal Glass Plugs",
    "badge": "ABUJA EXCLUSIVE",
    "price": 16000,
    "priceStr": "₦16,000",
    "img": "/assets/IMG_6238.webp",
    "desc": "Handcrafted from pure medical borosilicate glass, suspended with ethereal internal champagne micro-bubbles. Non-porous, perfectly smooth, and ideal for sensory temperature play: soak in warm water for radiant heat or chill in ice.",
    "specs": [
        {
            "label": "Material",
            "value": "100% Medical Grade Borosilicate Glass"
        },
        {
            "label": "Sensation",
            "value": "Temperature Responsive (Heat / Ice Safe)"
        },
        {
            "label": "Safety",
            "value": "Broad Flared Base for Complete Security"
        }
    ],
    "material": "Pure Borosilicate Crystal Glass",
    "acoustics": "Smooth Glass Sensations",
    "freq": 70,
    "pattern": "luxe",
    "variants": [
        {
                "name": "Small",
                "price": 16000,
                "priceStr": "₦16,000",
                "img": "/assets/IMG_6238.webp"
        },
        {
                "name": "Medium",
                "price": 17000,
                "priceStr": "₦17,000",
                "img": "/assets/IMG_6238.webp"
        },
        {
                "name": "Large",
                "price": 18000,
                "priceStr": "₦18,000",
                "img": "/assets/IMG_6238.webp"
        }
],
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_6238.webp",
            "label": "Crystal Glass Plugs"
        }
    ]
},
  'fantasy-tentacle-dildo': {
    "id": "fantasy-tentacle-dildo",
    "title": "Kraken Tentacle Shaft",
    "badge": "ABUJA EXCLUSIVE",
    "price": 32000,
    "priceStr": "₦32,000",
    "img": "/assets/IMG_5969.webp",
    "desc": "An otherworldly dual-tone octopus tentacle dildo sculpted with escalating raised suction pods along a flexible tapered tip. Features a heavy-duty suction cup base that mounts firmly to any smooth surface.",
    "specs": [
        {
            "label": "Design",
            "value": "Dual-Tone Red & Black Kraken Tentacle"
        },
        {
            "label": "Texture",
            "value": "Graduating Suction Rings & Ridges"
        },
        {
            "label": "Base",
            "value": "Heavy Duty Hands-Free Vacuum Suction Cup"
        }
    ],
    "material": "100% Ultra-Pure Medical Silicone",
    "acoustics": "Deep Texture Fantasy Penetration",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_5969.webp",
            "label": "Kraken Tentacle Shaft"
        }
    ]
},
  'naughty-wooden-blocks': {
    "id": "naughty-wooden-blocks",
    "title": "Sex Jenga",
    "badge": "ABUJA EXCLUSIVE",
    "price": 25000,
    "priceStr": "₦25,000",
    "img": "/assets/IMG_8178.webp",
    "desc": "A steamy twist on classic block stacking. Each natural pine wood block is laser-engraved with seductive foreplay commands, dares, and sensual challenges. Pull a block without toppling the tower - or perform whatever sweet punishment is revealed.",
    "specs": [
        {
            "label": "Blocks",
            "value": "48 Solid Engraved Hardwood Blocks"
        },
        {
            "label": "Prompts",
            "value": "Foreplay, Massages, Positions & Dares"
        },
        {
            "label": "Players",
            "value": "Couples & Intimate Groups"
        }
    ],
    "material": "100% Eco-Friendly Laser-Engraved Hardwood",
    "acoustics": "Interactive Couple Game",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_8178.webp",
            "label": "Naughty Stacking Blocks"
        }
    ]
},
  'couples-card-vault': {
    "id": "couples-card-vault",
    "title": "Boudoir Card Vault",
    "badge": "TALK FLIRT DARE",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_8097.webp",
    "desc": "The ultimate intimacy icebreaker and foreplay catalyst. Features 3 distinct progressive decks: Talk (deep sensual questions), Flirt (teasing micro-touches & flirtations), and Dare (spicy bedroom commands and explicit physical challenges).",
    "specs": [
        {
            "label": "Levels",
            "value": "Level 1: Talk • Level 2: Flirt • Level 3: Dare"
        },
        {
            "label": "Cards",
            "value": "150 Premium Linen Finish Playing Cards"
        },
        {
            "label": "Ideal For",
            "value": "Date Nights, Anniversaries & Passion Restarts"
        }
    ],
    "material": "Linen-Finish 350gsm Coated Playing Cards",
    "acoustics": "Intimate Conversation & Foreplay",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_8097.webp",
            "label": "Boudoir Card Vault"
        }
    ]
},
  'sexual-position-cards': {
    "id": "sexual-position-cards",
    "title": "52 Position Cards",
    "badge": "WEEKLY INSPIRATION",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_5106.webp",
    "desc": "52 exquisitely illustrated Kama Sutra position cards designed to inspire passion and expand your bedroom repertoire. Includes difficulty ratings, muscle target guides, and secret stimulation tips for every single week of the year.",
    "specs": [
        {
            "label": "Deck Size",
            "value": "52 Illustrated Position Cards + Rules"
        },
        {
            "label": "Details",
            "value": "Pleasure Ratings & Stimulation Tips"
        },
        {
            "label": "Finish",
            "value": "Gloss Laminated Splash-Resistant Cardstock"
        }
    ],
    "material": "Heavyweight Gloss Coated Playing Cards",
    "acoustics": "Bedroom Inspiration",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_5106.webp",
            "label": "52 Position Cards"
        }
    ]
},
  'kailin-water-lube': {
    "id": "kailin-water-lube",
    "title": "Pure Water-Based Lube",
    "badge": "BESTSELLER",
    "price": 10000,
    "priceStr": "₦10,000",
    "inStock": true,
    "img": "/assets/IMG_3632.webp",
    "desc": "Crystal-clear, non-sticky water-based personal lubricant formulated for long-lasting glide and effortless cleanup. 100% condom and silicone-toy compatible, pH-balanced, hypoallergenic, and never leaves a tacky residue.",
    "specs": [
        {
            "label": "Volume",
            "value": "200ml (6.76 fl oz) Dispenser Bottle"
        },
        {
            "label": "Formula",
            "value": "Pure Water-Soluble, pH-Balanced, Glycerin Safe"
        },
        {
            "label": "Safety",
            "value": "Condom & 100% Silicone Toy Compatible"
        }
    ],
    "material": "Aqua, Hydroxyethylcellulose, Vegetable Glycerin, pH Buffer",
    "acoustics": "Effortless Glide & Clean Rinse",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_3632.webp",
            "label": "Kailin Pure Lube"
        }
    ]
},
  'kailin-fruitastic-lube': {
    "id": "kailin-fruitastic-lube",
    "title": "Fruitastic Lube Set",
    "badge": "DUO FLAVORS",
    "price": 4500,
    "priceStr": "₦4,500",
    "img": "/assets/IMG_5001.webp",
    "desc": "Edible, sugar-free flavored personal lubricant in a 5-tube box set (5x 30ml tubes). Delicious natural taste designed for oral foreplay, gentle warming sensations, and sweet intimate discovery without stickiness.",
    "specs": [
        {
            "label": "Flavors",
            "value": "Ripe Strawberry & Sun-Ripened Lemon"
        },
        {
            "label": "Formula",
            "value": "100% Sugar-Free, Non-Staining, Edible"
        },
        {
            "label": "Package",
            "value": "Set of 5 Individual 30ml Travel Tubes"
        }
    ],
    "material": "Purified Water, Natural Fruit Essence, Food-Grade Base",
    "acoustics": "Oral Foreplay & Flavorful Intimacy",
    "freq": 70,
    "pattern": "luxe",
    "variants": [
        {
                "name": "Single Piece",
                "price": 4500,
                "priceStr": "₦4,500",
                "img": "/assets/IMG_5001.webp"
        },
        {
                "name": "Pack of 5",
                "price": 17000,
                "priceStr": "₦17,000",
                "img": "/assets/IMG_5001.webp"
        }
],
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_5001.webp",
            "label": "Fruitastic Lube Set"
        }
    ]
},
  'fragrant-massage-oil': {
    "id": "fragrant-massage-oil",
    "title": "Sensual Massage Oil",
    "badge": "BOTANICAL 500ML",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_6120.webp",
    "desc": "A luxurious 500ml botanical body massage oil that warms upon contact to melt away muscle tension while unlocking skin-to-skin erotic glide. Infused with floral aromatics to awaken sensual arousal.",
    "specs": [
        {
            "label": "Volume",
            "value": "500ml (16.9 fl oz) Convenient Pump Bottle"
        },
        {
            "label": "Botanicals",
            "value": "Natural Sweet Almond, Jojoba & Jasmine Extracts"
        },
        {
            "label": "Absorption",
            "value": "Silky Glide, Deep Hydration, Zero Greasy Residue"
        }
    ],
    "material": "Cold-Pressed Botanical Seed Oils & Jasmine Fragrance",
    "acoustics": "Full Body Skin-to-Skin Sensations",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_6120.webp",
            "label": "Sensual Massage Oil"
        }
    ]
},
  'boss-man-tonic': {
    "id": "boss-man-tonic",
    "title": "Boss Man Elixir",
    "badge": "GINSENG & HONEY",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_8709.webp",
    "desc": "Potent traditional botanical elixir combining wild red Panax Ginseng with pure raw honey and root aphrodisiacs. Formulated to enhance male physical vitality, strengthen erection firmness, and supercharge bedroom endurance.",
    "specs": [
        {
            "label": "Volume",
            "value": "125ml Concentrated Oral Tonic"
        },
        {
            "label": "Certification",
            "value": "NAFDAC Reg No. A7-4830L"
        },
        {
            "label": "Key Actives",
            "value": "Red Ginseng Extract, Pure Honey, Herbal Extracts"
        },
        {
            "label": "Dosage",
            "value": "Drink 2 tablespoons 30 mins before intimacy"
        }
    ],
    "material": "Wild Ginseng Extract, Natural Honey & Traditional African Herbs",
    "acoustics": "Peak Endurance & Libido Tonic",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_8709.webp",
            "label": "Boss Man Elixir"
        }
    ]
},
  'rhino-choco-vip': {
    "id": "rhino-choco-vip",
    "title": "Rhino VIP Chocolate",
    "badge": "STAMINA CHOCOLATE",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_7934.webp",
    "desc": "Rich gourmet dark chocolate infused with natural stamina herbs including Maca Root, Tongkat Ali, and Epimedium. Formulated for quick absorption, enhancing blood circulation, firm erections, and intense staying power.",
    "specs": [
        {
            "label": "Form",
            "value": "Gourmet Herbal Dark Chocolate Bar"
        },
        {
            "label": "Active Herbal Blend",
            "value": "Maca, Tongkat Ali, Horny Goat Weed"
        },
        {
            "label": "Onset",
            "value": "Take 30–45 minutes prior to action"
        }
    ],
    "material": "Natural Cocoa, Maca Root Extract & Herbal Stamina Compounds",
    "acoustics": "Sensual Foreplay Treat",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_7934.webp",
            "label": "Rhino VIP Chocolate"
        }
    ]
},
  'hygiene-anal-douche': {
    "id": "hygiene-anal-douche",
    "title": "Silicone Douche Bulb",
    "badge": "MEDICAL HYGIENE",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_3538.webp",
    "desc": "An essential hygiene companion for confident, clean backdoor intimacy. Features an ergonomic squeezable silicone bulb and a smooth, rounded nozzle with multi-directional spray holes for gentle and thorough cleansing.",
    "specs": [
        {
            "label": "Capacity",
            "value": "225ml Squeeze Bulb"
        },
        {
            "label": "Nozzle",
            "value": "Smooth Rounded Multi-Hole Silicone Tip"
        },
        {
            "label": "Safety",
            "value": "BPA-Free, Phthalate-Free Medical Grade Silicone"
        }
    ],
    "material": "100% Medical Grade Silicone & Detachable Stem",
    "acoustics": "Hygiene & Confidence",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_3538.webp",
            "label": "Silicone Douche Bulb"
        }
    ]
},
  'stealth-brush-vibe': {
    "id": "stealth-brush-vibe",
    "title": "Velvet Brush Vibe",
    "badge": "STEALTH DISGUISE",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_0360.webp",
    "desc": "Disguised seamlessly as an elegant high-end cosmetic powder brush. The top bristles remove to reveal an integrated direct USB charging plug, while the silky soft-touch body packs 10 intense vibration modes controlled by an embossed heart button.",
    "specs": [
        {
            "label": "Discretion",
            "value": "Authentic Makeup Powder Brush Silhouette"
        },
        {
            "label": "Vibration Modes",
            "value": "10 Whisper-Quiet Escalating Frequencies"
        },
        {
            "label": "Charging",
            "value": "Integrated Direct USB Plug (No Cables Needed)"
        },
        {
            "label": "Sound Level",
            "value": "< 30 dB (Complete Privacy)"
        }
    ],
    "material": "Silky Soft-Touch Silicone, Rose-Gold Alloy & Synthetic Bristles",
    "acoustics": "< 30 dB (Stealth In Plain Sight)",
    "freq": 70,
    "pattern": "luxe",
    "variants": [
        {
            "name": "Emerald",
            "price": 22000,
            "priceStr": "₦22,000",
            "img": "/assets/IMG_0360.webp"
        },
        {
            "name": "Noir",
            "price": 22000,
            "priceStr": "₦22,000",
            "img": "/assets/IMG_0364.webp"
        },
        {
            "name": "Bronze",
            "price": 22000,
            "priceStr": "₦22,000",
            "img": "/assets/IMG_0364.webp"
        }
    ],
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_0360.webp",
            "label": "Velvet Brush Vibe"
        }
    ]
},
  'satisfyer-pro-suction': {
    "id": "satisfyer-pro-suction",
    "title": "Satisfyer Pro 2",
    "badge": "AIR-PULSE SUCTION",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_4334.webp",
    "desc": "The world-renowned touchless clitoral air-wave stimulator in radiant rose gold. Delivers contactless aerodynamic pressure waves that stimulate the deeper clitoral nerves for fast, overwhelming climaxes without numbing or overstimulation.",
    "specs": [
        {
            "label": "Technology",
            "value": "Patented Air-Pulse Wave Technology"
        },
        {
            "label": "Intensity Levels",
            "value": "11 Air-Pressure Wave Settings"
        },
        {
            "label": "Waterproof",
            "value": "IPX7 Submersible (Bath & Shower Safe)"
        },
        {
            "label": "Battery",
            "value": "Magnetic USB Fast Rechargeable"
        }
    ],
    "material": "Body-Safe Matte Silicone & Rose Gold Metal Alloy",
    "acoustics": "< 35 dB (Subtle & Quiet)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_4334.webp",
            "label": "Satisfyer Pro 2"
        }
    ]
},
  'empress-magic-wand': {
    "id": "empress-magic-wand",
    "title": "Empress Magic Wand",
    "badge": "HEAVY-DUTY RUMBLE",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_6459.webp",
    "desc": "A full-sized luxury magic wand massager delivering deep, bone-rattling low-frequency rumbles. Features a 3-button digital controller (`+`, power, `-`), 360° flexible silicone neck, and weighted motor that conquers tension and induces full-body orgasms.",
    "specs": [
        {
            "label": "Motor Power",
            "value": "High-Torque Deep-Rumble Heavy Motor"
        },
        {
            "label": "Controls",
            "value": "3-Button Intuitive Speed & Rhythm Switcher"
        },
        {
            "label": "Head Design",
            "value": "Flexible 360° Cushioned Silicone Head"
        },
        {
            "label": "Battery",
            "value": "Rechargeable High-Capacity Lithium-Ion"
        }
    ],
    "material": "Silky Medical Silicone & Rose Gold Mirror Trim",
    "acoustics": "Deep Sub-Bass Low-Frequency Rumble",
    "freq": 70,
    "pattern": "luxe",
    "variants": [
        {
            "name": "Matte",
            "price": 35000,
            "priceStr": "₦35,000",
            "img": "/assets/IMG_6459.webp"
        },
        {
            "name": "Fuchsia",
            "price": 35000,
            "priceStr": "₦35,000",
            "img": "/assets/IMG_6459.webp"
        },
        {
            "name": "Purple",
            "price": 35000,
            "priceStr": "₦35,000",
            "img": "/assets/IMG_6459.webp"
        },
        {
            "name": "Chrome",
            "price": 35000,
            "priceStr": "₦35,000",
            "img": "/assets/IMG_6459.webp"
        }
    ],
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_6459.webp",
            "label": "Empress Magic Wand"
        }
    ]
},
  'cherry-blossom-wand': {
    "id": "cherry-blossom-wand",
    "title": "Sakura Petal Wand",
    "badge": "FLEXIBLE HEAD",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_4705.webp",
    "desc": "An enchanting cordless wand massager crowned with delicate silicone blossom petals at the base. Combines a cushioned flexible neck with 10 pulsing rhythms for pinpoint clitoral bliss and decadent relaxation.",
    "specs": [
        {
            "label": "Aesthetics",
            "value": "Sakura Petal Crown & Pearlescent Stem"
        },
        {
            "label": "Patterns",
            "value": "10 Vibration Speeds & Pulsing Waves"
        },
        {
            "label": "Charging",
            "value": "USB DC Pin Fast Rechargeable"
        }
    ],
    "material": "Hypoallergenic Velvet Silicone & Pearlescent Polymer",
    "acoustics": "< 32 dB (Whisper Silent)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_4705.webp",
            "label": "Sakura Petal Wand"
        }
    ]
},
  'chrome-pocket-wand': {
    "id": "chrome-pocket-wand",
    "title": "Luxe Pocket Wand",
    "badge": "MIRROR CHROME",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_4697.webp",
    "desc": "A sleek, mirror-plated pocket wand featuring an infinite-glide speed slider and a soft ribbed silicone head. Delivers instant, pinpoint clitoral vibrations in an ultra-portable silhouette.",
    "specs": [
        {
            "label": "Control",
            "value": "Smooth Variable Speed Slider Dial"
        },
        {
            "label": "Head",
            "value": "Ribbed Flexible Silicone Nodding Neck"
        },
        {
            "label": "Portability",
            "value": "Compact Travel & Handbag Scale"
        }
    ],
    "material": "High-Gloss Chrome Plated Alloy & Soft Silicone",
    "acoustics": "< 35 dB (Discreet Travel Wand)",
    "freq": 70,
    "pattern": "luxe",
    "variants": [
        {
            "name": "Gold",
            "price": 18000,
            "priceStr": "₦18,000",
            "img": "/assets/IMG_4697.webp"
        },
        {
            "name": "Violet",
            "price": 18000,
            "priceStr": "₦18,000",
            "img": "/assets/IMG_4697.webp"
        }
    ],
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_4697.webp",
            "label": "Luxe Pocket Wand"
        }
    ]
},
  'tulip-dual-stem-vibe': {
    "id": "tulip-dual-stem-vibe",
    "title": "Tulip Blossom Vibe",
    "badge": "DUAL-END STIM",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_6732.webp",
    "desc": "A flexible dual-ended pleasure masterpiece sculpted with an airtight tulip suction mouth on one end and a curved, ribbed G-spot wand on the other. Bend and contour to simultaneously stimulate clitoris and G-spot.",
    "specs": [
        {
            "label": "Dual Function",
            "value": "Aerodynamic Tulip Sucker + Ribbed Wand"
        },
        {
            "label": "Stem",
            "value": "360° Fully Flexible Silicone Connecting Neck"
        },
        {
            "label": "Motors",
            "value": "Independent Dual Power Motors"
        }
    ],
    "material": "100% Medical Grade Liquid Silicone & Rose Gold Accents",
    "acoustics": "< 30 dB (Whisper Silent)",
    "freq": 70,
    "pattern": "luxe",
    "variants": [
        {
            "name": "Blush",
            "price": 32000,
            "priceStr": "₦32,000",
            "img": "/assets/IMG_6732.webp"
        },
        {
            "name": "Rose",
            "price": 32000,
            "priceStr": "₦32,000",
            "img": "/assets/IMG_6732.webp"
        }
    ],
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_6732.webp",
            "label": "Tulip Blossom Vibe"
        }
    ]
},
  'foxshow-kegel-egg': {
    "id": "foxshow-kegel-egg",
    "title": "Fox Smart Egg",
    "badge": "APP-CONTROLLED",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_8112.webp",
    "desc": "Housed in an exquisite jewelry clamshell charging box with rose-gold trim. The ergonomic C-shaped wearable egg slips discreetly inside for pelvic floor toning and orgasmic thrills, connected globally via smartphone app.",
    "specs": [
        {
            "label": "Smart App",
            "value": "Global Partner Control + Music Sync"
        },
        {
            "label": "Case",
            "value": "Magnetic Wireless Clamshell Charging Pod"
        },
        {
            "label": "Sound Level",
            "value": "< 28 dB (Virtually Undetectable in Public)"
        }
    ],
    "material": "Velvety Medical Silicone & Pearl Chrome Shell",
    "acoustics": "< 28 dB (Ultra Silent Stealth)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_8112.webp",
            "label": "Fox Smart Egg"
        }
    ]
},
  'wearable-panty-vibe': {
    "id": "wearable-panty-vibe",
    "title": "Fly Panty Vibe",
    "badge": "WIRELESS REMOTE",
    "price": 30000,
    "priceStr": "₦30,000",
    "img": "/assets/IMG_3791.webp",
    "variants": [
      { "name": "Pink", "img": "/assets/IMG_3791.webp" },
      { "name": "Purple", "img": "/assets/IMG_3791.webp" }
    ],
    "desc": "Ultra-thin, ergonomic butterfly wings designed to rest comfortably against the vulva inside any panty. Sync with the wireless remote or smartphone app for heart-racing secret stimulation at the dinner table, movies, or wherever you dare.",
    "specs": [
        {
            "label": "Form Factor",
            "value": "Concealed Curved Wearable Butterfly Wings"
        },
        {
            "label": "Connectivity",
            "value": "Bluetooth Smartphone App + Ergonomic Remote"
        },
        {
            "label": "Waterproof",
            "value": "IPX7 Waterproof & Submersible"
        }
    ],
    "material": "Liquid Silicone & Whisper Silent High-Torque Motor",
    "acoustics": "< 25 dB (Total Public Discretion)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_3791.webp",
            "label": "Fly Panty Vibe"
        }
    ]
},
  'c-shape-sucking-vibe': {
    "id": "c-shape-sucking-vibe",
    "title": "C-Shape Panty Vibe",
    "badge": "HANDS-FREE SUCTION",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_7047.webp",
    "desc": "An advanced anatomical C-curve vibrator that inserts effortlessly for deep G-spot sensations while its external arm locks over the clitoris with targeted suction waves. Hands-free and wearable under lingerie.",
    "specs": [
        {
            "label": "Sensations",
            "value": "Targeted Suction Mouth + Insertable Shaft"
        },
        {
            "label": "Included",
            "value": "Velvet Travel Pouch & USB Fast Pin Cord"
        },
        {
            "label": "Waterproof",
            "value": "100% Waterproof"
        }
    ],
    "material": "100% Medical Grade Velvet Liquid Silicone",
    "acoustics": "< 30 dB (Discreet Wearable)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_7047.webp",
            "label": "C-Shape Panty Vibe"
        }
    ]
},
  'palm-sphere-sucker': {
    "id": "palm-sphere-sucker",
    "title": "Palm Sphere Sucker",
    "badge": "ERGONOMIC PALM",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_7509.webp",
    "desc": "Compact spherical ergonomic air-pulse sucker that fits naturally into the palm of your hand. Delivers pulsing suction flutter waves with whisper-quiet discretion in vibrant citrus yellow.",
    "specs": [
        {
            "label": "Design",
            "value": "Ergonomic Palm-Grip Round Silhouette"
        },
        {
            "label": "Modes",
            "value": "10 Pulse Frequencies"
        },
        {
            "label": "Charging",
            "value": "Magnetic USB Fast Rechargeable"
        }
    ],
    "material": "Silky Soft Liquid Silicone",
    "acoustics": "< 30 dB (Whisper Silent)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_7509.webp",
            "label": "Palm Sphere Sucker"
        }
    ]
},
  'winged-rabbit-sucker': {
    "id": "winged-rabbit-sucker",
    "title": "Winged Empress Rabbit",
    "badge": "AIR-PULSE RABBIT",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_0530.webp",
    "desc": "Bold crimson silicone rabbit vibrator featuring contoured butterfly suction wings that envelop the clitoris in airtight air-wave pulses, paired with an insertable ribbed shaft for blended internal orgasms.",
    "specs": [
        {
            "label": "Dual Stim",
            "value": "Air-Wave Suction Wings + G-Spot Internal Ribs"
        },
        {
            "label": "Modes",
            "value": "Independent Dual Motor Controls (10x10 Modes)"
        },
        {
            "label": "Finish",
            "value": "Liquid Silicone & Rose Gold Metal Trim"
        }
    ],
    "material": "Medical Grade Liquid Silicone",
    "acoustics": "< 35 dB (Discreet & Powerful)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_0530.webp",
            "label": "Winged Empress Rabbit"
        }
    ]
},
  'triple-threat-remote-rabbit': {
    "id": "triple-threat-remote-rabbit",
    "title": "Heated Remote Rabbit",
    "badge": "THERMAL WARMING",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_8684.webp",
    "desc": "The ultimate climax machine. Features 3 simultaneous stimulation zones: clitoral suction ears, an anatomical curved G-spot shaft, and a beaded flexible anal teaser tail, complete with intelligent body-safe warming and wireless remote.",
    "specs": [
        {
            "label": "Triple Zones",
            "value": "G-Spot Shaft + Clitoral Suction + Beaded Anal Tail"
        },
        {
            "label": "Warming",
            "value": "Intelligent 42°C Body-Temperature Thermal Heating"
        },
        {
            "label": "Remote",
            "value": "Ergonomic Wireless Remote Control Included"
        }
    ],
    "material": "100% Medical Grade Velvet Silicone",
    "acoustics": "< 35 dB (Whisper Powerful)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_8684.webp",
            "label": "Heated Remote Rabbit"
        }
    ]
},
  'crystal-beaded-rabbit': {
    "id": "crystal-beaded-rabbit",
    "title": "Crystal Beaded Rabbit",
    "badge": "ROTATING BEADS",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_0474.webp",
    "desc": "Crafted from crystal-clear hypoallergenic jelly-silicone with internally rotating beads that mimic the rhythmic circling of a lover’s fingers, paired with buzzing rabbit ears for intense clitoral thrills.",
    "specs": [
        {
            "label": "Action",
            "value": "Motorized Bi-Directional 360° Rotating Beads"
        },
        {
            "label": "Clitoral Stim",
            "value": "High-Frequency Rabbit Ears"
        },
        {
            "label": "Handle",
            "value": "Ergonomic Chrome Grip with Tactile Controls"
        }
    ],
    "material": "Crystal Jelly Silicone & Chrome Alloy Handle",
    "acoustics": "< 38 dB (Rumbling Sensation)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_0474.webp",
            "label": "Crystal Beaded Rabbit"
        }
    ]
},
  'dual-rabbit-tongue-vibe': {
    "id": "dual-rabbit-tongue-vibe",
    "title": "Licking Rabbit Vibe",
    "badge": "FLICKERING TONGUE",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_4494.webp",
    "desc": "An exquisite royal purple silicone masterpiece featuring dual parallel insertable shafts for blended internal fullness, paired with a motorized silicone flicking tongue that laps rhythmically against the clitoris.",
    "specs": [
        {
            "label": "Dual Shafts",
            "value": "Parallel Contoured Penetrating Stems"
        },
        {
            "label": "Clit Teaser",
            "value": "Motorized Rhythmic Licking Tongue"
        },
        {
            "label": "Finish",
            "value": "Velvety Soft Liquid Silicone & Gold Rings"
        }
    ],
    "material": "Medical Liquid Silicone & Gold Alloy Trim",
    "acoustics": "< 35 dB (Subtle Power)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_4494.webp",
            "label": "Licking Rabbit Vibe"
        }
    ]
},
  'jump-o-curved-vibe': {
    "id": "jump-o-curved-vibe",
    "title": "Jump-O G-Spot Vibe",
    "badge": "CURVED SILICONE",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_5414.webp",
    "desc": "A gracefully curved G-spot dildo vibrator molded from velvety deep-purple silicone, anchored by an ergonomic gold retrieval O-ring handle for effortless grip and thrusting leverage.",
    "specs": [
        {
            "label": "Ergonomics",
            "value": "Curved Anatomical Head & Gold O-Ring Handle"
        },
        {
            "label": "Functions",
            "value": "10 Escalating Multi-Speed Rhythms"
        },
        {
            "label": "Waterproof",
            "value": "100% Submersible & Shower Friendly"
        }
    ],
    "material": "Silky Medical Silicone & Mirror Gold ABS Ring",
    "acoustics": "< 32 dB (Discreet Luxury)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_5414.webp",
            "label": "Jump-O G-Spot Vibe"
        }
    ]
},
  'curved-gspot-bullet': {
    "id": "curved-gspot-bullet",
    "title": "Curved G-Spot Bullet",
    "badge": "RETRIEVAL TAIL",
    "price": 16000,
    "priceStr": "₦16,000",
    "img": "/assets/IMG_5141.webp",
    "desc": "Anatomically curved bullet vibrator featuring an angled head designed to hit the G-spot directly, balanced by an ergonomic retrieval tail that allows precise positioning and safe wear.",
    "specs": [
        {
            "label": "Tip",
            "value": "Angled G-Spot Anatomical Pressure Head"
        },
        {
            "label": "Tail",
            "value": "Hooked Tail for Retrieval & Clitoral Flutter"
        },
        {
            "label": "Charging",
            "value": "USB DC Fast Rechargeable"
        }
    ],
    "material": "Velvet-Smooth Liquid Silicone",
    "acoustics": "< 30 dB (Whisper Silent)",
    "freq": 70,
    "pattern": "luxe",
    "variants": [
        {
            "name": "Black",
            "img": "/assets/IMG_5141.webp"
        },
        {
            "name": "Fuchsia",
            "img": "/assets/IMG_5141.webp"
        }
    ],
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_5141.webp",
            "label": "Curved G-Spot Bullet"
        }
    ]
},
  'two-fingers-thrusting-vibe': {
    "id": "two-fingers-thrusting-vibe",
    "title": "Golden Hand Finger Vibe",
    "badge": "ABUJA EXCLUSIVE",
    "price": 35000,
    "priceStr": "₦35,000",
    "img": "/assets/IMG_1662.webp",
    "desc": "Engineered with dual reciprocating silicone fingers that thrust in and out in rapid rhythmic sequence, recreating the sensation of skilled foreplay fingers with motorized power.",
    "specs": [
        {
            "label": "Action",
            "value": "High-Torque Motorized Reciprocating Thrusting"
        },
        {
            "label": "Fingers",
            "value": "Dual Flexible Anatomical Silicone Tips"
        },
        {
            "label": "Rechargeable",
            "value": "Magnetic USB Rapid Charge"
        }
    ],
    "material": "100% Medical Grade Silicone",
    "acoustics": "< 38 dB (Motorized Thrust)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_1662.webp",
            "label": "Peace Thrusting Vibe"
        }
    ]
},
  'finger-vibe-ring': {
    "id": "finger-vibe-ring",
    "title": "Sensual Ring Vibe",
    "badge": "FINGER WEARABLE",
    "price": 20000,
    "priceStr": "₦20,000",
    "img": "/assets/IMG_5568.webp",
    "desc": "An elastic silicone ring that slips onto any finger, transforming your hand into a precision vibrating instrument for sensual massage, nipple play, and clitoral teasing.",
    "specs": [
        {
            "label": "Wearability",
            "value": "Elastic Flexible Ring Fits All Finger Sizes"
        },
        {
            "label": "Tip",
            "value": "Textured Nodule Teaser Tip"
        },
        {
            "label": "Battery",
            "value": "Micro USB Rechargeable"
        }
    ],
    "material": "Silky Stretch Silicone",
    "acoustics": "< 25 dB (Ultra Quiet)",
    "freq": 70,
    "pattern": "luxe",
    "variants": [
        {
            "name": "Black",
            "img": "/assets/IMG_5568.webp"
        },
        {
            "name": "Purple",
            "img": "/assets/IMG_5568.webp"
        },
        {
            "name": "Pink",
            "img": "/assets/IMG_5568.webp"
        }
    ],
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_5568.webp",
            "label": "Sensual Ring Vibe"
        }
    ]
},
  'interchangeable-vault-4in1': {
    "id": "interchangeable-vault-4in1",
    "title": "4-in-1 Luxury Vault",
    "badge": "ABUJA EXCLUSIVE",
    "price": 70000,
    "priceStr": "₦70,000",
    "img": "/assets/IMG_2442.webp",
    "desc": "A complete boudoir modular vault containing a rechargeable power handle and 4 twist-lock interchangeable pleasure attachments: air-pulse suction cup, G-spot wand, rabbit head, and pinpoint bullet.",
    "specs": [
        {
            "label": "Attachments",
            "value": "Suction Head, G-Spot Shaft, Rabbit Dual, Bullet"
        },
        {
            "label": "Mechanism",
            "value": "Quick Twist-Lock Watertight Seal"
        },
        {
            "label": "Battery",
            "value": "High-Capacity USB Rechargeable Core"
        }
    ],
    "material": "Medical Silicone & Satin Rose Gold Alloy",
    "acoustics": "< 30 dB (Multi-Head System)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_2442.webp",
            "label": "4-in-1 Luxury Vault"
        }
    ]
},
  'strap-on-dildo-kit': {
    "id": "strap-on-dildo-kit",
    "title": "Vibrating Harness Kit",
    "badge": "COMPLETE SUITE",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_0094.webp",
    "desc": "All-inclusive strap-on pleasure kit featuring an adjustable multi-strap harness, realistic vibrating silicone dildo with suction cup base, and an internal bullet vibe that stimulates the wearer during play.",
    "specs": [
        {
            "label": "Includes",
            "value": "Adjustable Harness, Vibrating Dildo & Wearer Bullet"
        },
        {
            "label": "Shaft",
            "value": "6.5-inch Lifelike Veined Shaft with Suction Base"
        },
        {
            "label": "Vibration",
            "value": "Multi-Speed Bullet Insert Included"
        }
    ],
    "material": "Body-Safe Silicone, Vegan Leather & Woven Nylon",
    "acoustics": "Shared Couples Thrill",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_0094.webp",
            "label": "Vibrating Harness Kit"
        }
    ]
},
  'expansion-remote-dildo': {
    "id": "expansion-remote-dildo",
    "title": "Wireless Remote Shaft",
    "badge": "REMOTE SUCTION",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_3675.webp",
    "desc": "Lifelike dark ebony silicone dildo with dual-density core, heavy-duty suction cup base, and wireless remote control allowing hands-free operation from across the room.",
    "specs": [
        {
            "label": "Length",
            "value": "7.5 inches Anatomical Silhouette"
        },
        {
            "label": "Control",
            "value": "Wireless Ergonomic Remote Control"
        },
        {
            "label": "Base",
            "value": "Heavy Duty Suction Mount Base"
        }
    ],
    "material": "Dual-Density Medical Grade Silicone",
    "acoustics": "< 32 dB (Remote Controlled)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_3675.webp",
            "label": "Wireless Remote Shaft"
        }
    ]
},
  'veined-suction-dildo': {
    "id": "veined-suction-dildo",
    "title": "Veined Suction Shaft",
    "badge": "HANDS-FREE BASE",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_1280.webp",
    "desc": "Lifelike non-vibrating silicone dildo crafted with a soft outer skin and firm inner spine for natural flex. Features an airtight suction cup base that mounts firmly to mirrors, tiles, and harness plates.",
    "specs": [
        {
            "label": "Feel",
            "value": "Dual-Density Soft Skin with Firm Core"
        },
        {
            "label": "Mounting",
            "value": "Hands-Free Suction Base & Harness Compatible"
        },
        {
            "label": "Length",
            "value": "7.0 inches (178mm)"
        }
    ],
    "material": "100% Non-Porous Medical Liquid Silicone",
    "acoustics": "Silent Pure Penetration",
    "freq": 70,
    "pattern": "luxe",
    "variants": [
        {
            "name": "Ebony",
            "price": 20000,
            "priceStr": "₦20,000",
            "img": "/assets/IMG_1280.webp"
        },
        {
            "name": "Chocolate",
            "price": 20000,
            "priceStr": "₦20,000",
            "img": "/assets/IMG_1281.webp"
        }
    ],
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_1280.webp",
            "label": "Veined Suction Shaft"
        }
    ]
},
  'spiral-swirl-dildo': {
    "id": "spiral-swirl-dildo",
    "title": "Spiral Swirl Shaft",
    "badge": "SPIRAL RIBS",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_3943.webp",
    "desc": "Sculpted with continuous raised corkscrew spiral ridges designed to stimulate internal ridges with every thrust. Anchored by a heavy suction base for hands-free bathroom or wall-mounted play.",
    "specs": [
        {
            "label": "Texture",
            "value": "Continuous 360° Corkscrew Spiral Ridges"
        },
        {
            "label": "Base",
            "value": "Wide Vacuum Suction Base"
        },
        {
            "label": "Length",
            "value": "7.2 inches (183mm)"
        }
    ],
    "material": "Velvety Hypoallergenic Medical Silicone",
    "acoustics": "Silent Spiral Thrill",
    "freq": 70,
    "pattern": "luxe",
    "variants": [
        {
            "name": "Tan",
            "price": 22000,
            "priceStr": "₦22,000",
            "img": "/assets/IMG_3943.webp"
        },
        {
            "name": "Crystal",
            "price": 22000,
            "priceStr": "₦22,000",
            "img": "/assets/IMG_3943.webp"
        },
        {
            "name": "Midnight",
            "price": 22000,
            "priceStr": "₦22,000",
            "img": "/assets/IMG_3943.webp"
        }
    ],
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_3943.webp",
            "label": "Spiral Swirl Shaft"
        }
    ]
},
  'dual-prong-dildo': {
    "id": "dual-prong-dildo",
    "title": "Double Trouble Shaft",
    "badge": "V-DILDO DUO",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_2516.webp",
    "desc": "Anatomically designed V-fork dual dildo engineered for simultaneous vaginal and anal fullness. Flexible shafts bend to match individual contours, anchored by a broad suction base.",
    "specs": [
        {
            "label": "Configuration",
            "value": "Dual Flexible Shafts (Vaginal + Anal)"
        },
        {
            "label": "Flexibility",
            "value": "Semi-Rigid Flexible Silicone Core"
        },
        {
            "label": "Base",
            "value": "Suction Cup Base for Hands-Free Play"
        }
    ],
    "material": "Silky Pure Medical Silicone",
    "acoustics": "Dual Penetration Fulfilment",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_2516.webp",
            "label": "Double Trouble Shaft"
        }
    ]
},
  'crystal-dual-dildo': {
    "id": "crystal-dual-dildo",
    "title": "Crystal Jelly Dual-Penetration Dildo",
    "badge": "DUAL PRONG JELLY",
    "price": 22000,
    "priceStr": "₦22,000",
    "img": "/assets/IMG_8928.webp",
    "desc": "Clear glass-effect translucent jelly dildo with two side-by-side shafts for deep double stimulation. Perfectly non-porous, waterproof, and compatible with all water-based lubricants.",
    "specs": [
        {
            "label": "Design",
            "value": "Translucent Glass-Look Double Shaft"
        },
        {
            "label": "Base",
            "value": "Wide Clear Suction Lock"
        },
        {
            "label": "Hygiene",
            "value": "100% Non-Porous & Bath Safe"
        }
    ],
    "material": "Crystal Clear Hypoallergenic Jelly PVC",
    "acoustics": "Sublime Internal Fullness",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_8928.webp",
            "label": "Crystal Jelly Shaft"
        }
    ]
},
  'neon-pink-remote-dildo': {
    "id": "neon-pink-remote-dildo",
    "title": "Neon Remote Shaft",
    "badge": "ABUJA EXCLUSIVE",
    "price": 45000,
    "priceStr": "₦45,000",
    "img": "/assets/IMG_2768.webp",
    "variants": [
        {
                "name": "Thrusting",
                "price": 45000,
                "priceStr": "₦45,000",
                "img": "/assets/IMG_2768.webp"
        },
        {
                "name": "Rotating",
                "price": 45000,
                "priceStr": "₦45,000",
                "img": "/assets/IMG_2768.webp"
        }
],
    "desc": "Vibrant translucent neon pink silicone dildo with realistic anatomical contours and a tethered remote control for effortless speed and vibration pattern changes during play.",
    "specs": [
        {
            "label": "Control",
            "value": "Tethered Push-Button Hand Controller"
        },
        {
            "label": "Base",
            "value": "Heavy Duty Suction Base"
        },
        {
            "label": "Color",
            "value": "Translucent Hot Pink Dual Density"
        }
    ],
    "material": "Silky Soft Silicone & Suction Lock",
    "acoustics": "< 35 dB (Discreet Power)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_2768.webp",
            "label": "Neon Remote Shaft"
        }
    ]
},
  'dual-rabbit-suction-dildo': {
    "id": "dual-rabbit-suction-dildo",
    "title": "Dual-Action Rabbit Shaft",
    "badge": "RABBIT SUCTION",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_8745.webp",
    "desc": "Realistic veined shaft featuring an integrated clitoral nudge arm that rests against the clitoris with every thrust. Equipped with a heavy-duty suction base for hands-free shower and wall mounting.",
    "specs": [
        {
            "label": "Design",
            "value": "Veined Penetrating Shaft + Clitoral Nudge Arm"
        },
        {
            "label": "Base",
            "value": "Airtight Vacuum Suction Cup"
        },
        {
            "label": "Compatibility",
            "value": "Harness Ready & Shower Tile Mounting"
        }
    ],
    "material": "Dual-Layer Medical Silicone",
    "acoustics": "Silent Simultaneous Sensation",
    "freq": 70,
    "pattern": "luxe",
    "variants": [
        {
            "name": "Tan",
            "price": 30000,
            "priceStr": "₦30,000",
            "img": "/assets/IMG_8745.webp"
        },
        {
            "name": "Ebony",
            "price": 30000,
            "priceStr": "₦30,000",
            "img": "/assets/IMG_8745.webp"
        }
    ],
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_8745.webp",
            "label": "Dual-Action Rabbit Shaft"
        }
    ]
},
  'martha-pussy-pump': {
    "id": "martha-pussy-pump",
    "title": "Automatic Vacuum Pump",
    "badge": "RECHARGEABLE PUMP",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_1091.webp",
    "desc": "Rechargeable automatic intimate pump featuring an anatomical transparent chamber with a soft silicone seal. Creates gentle, pulsing vacuum pressure to enhance blood flow, swell sensitive tissues, and heighten sensitivity.",
    "specs": [
        {
            "label": "Motor",
            "value": "Automatic Electric Micro-Vacuum Motor"
        },
        {
            "label": "Safety",
            "value": "Instant One-Touch Pressure Relief Valve"
        },
        {
            "label": "Chamber",
            "value": "Clear Measurement Scale & Cushioned Rim"
        }
    ],
    "material": "Surgical Acrylic & Soft Body-Safe Silicone",
    "acoustics": "< 30 dB (Quiet Motor)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_1091.webp",
            "label": "Automatic Vacuum Pump"
        }
    ]
},
  'textured-penis-sleeves': {
    "id": "textured-penis-sleeves",
    "title": "Ribbed Extension Sleeves",
    "badge": "3-PACK SLEEVES",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_1208.webp",
    "desc": "Ultra-elastic textured extension sleeves engineered with deep interior ribs and raised external nodules to add extra girth, increase endurance, and heighten sensations for both partners.",
    "specs": [
        {
            "label": "Texture",
            "value": "Deep External Nodules & Internal Ribs"
        },
        {
            "label": "Stretch",
            "value": "High-Elasticity Stretches to Fit All Sizes"
        },
        {
            "label": "Reusable",
            "value": "Easy Wash, Reusable & Condom Safe"
        }
    ],
    "material": "100% Hypoallergenic TPR Silicone",
    "acoustics": "Intense Girth Sensation",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_1208.webp",
            "label": "Ribbed Extension Sleeves"
        }
    ]
},
  'cyclone-stroker': {
    "id": "cyclone-stroker",
    "title": "Gawk Gawk 3000",
    "badge": "360 ROTATING · THRUSTING",
    "price": 40000,
    "priceStr": "From ₦40,000",
    "img": "/assets/IMG_2385.webp",
    "desc": "State-of-the-art automatic male masturbator with 360° motorized multi-directional rotation. Houses a super-soft, beaded ribbed chamber that mimics lifelike oral sensations, complete with hands-free suction control.",
    "specs": [
        {
            "label": "Mechanism",
            "value": "360° Motorized Rotating Beaded Chamber"
        },
        {
            "label": "Speeds",
            "value": "10 Rotational Rhythms & Speeds"
        },
        {
            "label": "Hygiene",
            "value": "Detachable Inner Sleeve for Fast Cleaning"
        }
    ],
    "variants": [
        {
            "name": "Ordinary",
            "price": 40000,
            "priceStr": "₦40,000",
            "img": "/assets/IMG_2385.webp"
        },
        {
            "name": "Thrusting",
            "price": 45000,
            "priceStr": "₦45,000",
            "img": "/assets/IMG_2385.webp"
        }
    ],
    "material": "Medical TPE Inner Core & ABS Ergonomic Casing",
    "acoustics": "< 45 dB (High-Torque Quiet Motor)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_2385.webp",
            "label": "Gawk Gawk 3000"
        }
    ]
},
  'champion-suction-stroker': {
    "id": "champion-suction-stroker",
    "title": "Champion Cup Stroker",
    "badge": "SUCTION STAND",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_5375.webp",
    "desc": "Futuristic vibrating masturbator cup mounted on a heavy-duty articulating ball-joint suction stand. Locks to desks, chairs, or floors for completely hands-free pleasure, with multi-speed vibration waves.",
    "specs": [
        {
            "label": "Mounting",
            "value": "Hands-Free 360° Articulating Suction Base"
        },
        {
            "label": "Vibration",
            "value": "10 Powerful Rhythmic Pulses"
        },
        {
            "label": "Chamber",
            "value": "Realistic Textured Lip & Inner Tunnel"
        }
    ],
    "material": "Lifelike TPE Sleeve & Heavy Duty Suction Mount",
    "acoustics": "< 40 dB (Hands-Free Pleasure)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_5375.webp",
            "label": "Champion Cup Stroker"
        }
    ]
},
  'beer-cup-stroker': {
    "id": "beer-cup-stroker",
    "title": "Stealth Can Stroker",
    "badge": "DISGUISE CAN",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_0702.webp",
    "desc": "Disguised in plain sight as a realistic beer drink can. The twist-off lid reveals an ultra-soft, lifelike dual-orifice textured silicone inner sleeve with airtight vacuum suction.",
    "specs": [
        {
            "label": "Discretion",
            "value": "Authentic Beverage Can Exterior Design"
        },
        {
            "label": "Inner Sleeve",
            "value": "Ultra-Soft Textured Ribbed TPE"
        },
        {
            "label": "Suction",
            "value": "Air-Release Vacuum Valve on Bottom"
        }
    ],
    "material": "Lifelike TPE Sleeve & Food-Grade Aluminum Shell",
    "acoustics": "Silent Stealth Masturbation",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_0702.webp",
            "label": "Stealth Can Stroker"
        }
    ]
},
  'dual-ended-pocket-stroker': {
    "id": "dual-ended-pocket-stroker",
    "title": "Dual Pocket Stroker",
    "badge": "ORAL & VAGINAL",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_1906.webp",
    "desc": "Pocket-sized dual-channel masturbator with realistic soft lips and teeth on one end, and an anatomical textured vagina on the opposite end. High-elastic TPE hugs firmly with natural body warmth.",
    "specs": [
        {
            "label": "Dual Entry",
            "value": "Realistic Mouth Entry + Textured Vaginal Tunnel"
        },
        {
            "label": "Feel",
            "value": "Super-Elastic Soft TPE with Natural Suction"
        },
        {
            "label": "Portability",
            "value": "Pocket Scale Travel Friendly"
        }
    ],
    "material": "100% Ultra-Soft Hypoallergenic TPE",
    "acoustics": "Silent Natural Sensation",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_1906.webp",
            "label": "Dual Pocket Stroker"
        }
    ]
},
  'stamina-lip-stroker': {
    "id": "stamina-lip-stroker",
    "title": "Stamina Lips Stroker",
    "badge": "VIBRATING LIPS",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_4289.webp",
    "desc": "Ergonomic handheld stroker cup capped with realistic sculpted oral lips. Houses an internal USB vibrating bullet that sends tingling waves straight down the shaft during use.",
    "specs": [
        {
            "label": "Features",
            "value": "Sculpted Oral Lips + Vibrating Bullet Motor"
        },
        {
            "label": "Vibration",
            "value": "Multi-Pattern Rechargeable Bullet"
        },
        {
            "label": "Grip",
            "value": "Contoured Non-Slip Casing"
        }
    ],
    "material": "Silky TPE Sleeve & Protective Hard Case",
    "acoustics": "< 35 dB (Subtle Power)",
    "freq": 70,
    "pattern": "luxe",
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_4289.webp",
            "label": "Stamina Lips Stroker"
        }
    ]
},
  'full-torso-doll': {
    "id": "full-torso-doll",
    "title": "Aphrodite Torso Doll",
    "badge": "DUAL CHANNEL TPE",
    "price": 0,
    "priceStr": "",
    "img": "/assets/IMG_7267.webp",
    "desc": "A heavy, life-sized dual-channel torso sex doll crafted from medical-grade TPE. Features anatomically detailed breasts, sculpted waist, voluptuous hips, and two deeply ribbed canals (vaginal & anal) with airtight suction and lifelike warmth.",
    "specs": [
        {
            "label": "Scale",
            "value": "Life-Sized Realistic Female Torso (approx. 7–9kg)"
        },
        {
            "label": "Canals",
            "value": "Dual Channel (Vaginal & Anal Textured Tunnels)"
        },
        {
            "label": "Material",
            "value": "Medical-Grade Hyper-Realistic Soft TPE"
        }
    ],
    "material": "Hyper-Realistic Medical Grade TPE",
    "acoustics": "Sensual Realistic Full Body Touch",
    "freq": 70,
    "pattern": "luxe",
    "variants": [
        {
            "name": "Almond",
            "price": 150000,
            "priceStr": "₦150,000",
            "img": "/assets/IMG_7267.webp"
        },
        {
            "name": "Caramel",
            "price": 150000,
            "priceStr": "₦150,000",
            "img": "/assets/IMG_7321.webp"
        }
    ],
    "media": [
        {
            "type": "image",
            "src": "/assets/IMG_7267.webp",
            "label": "Aphrodite Torso Doll"
        }
    ]
},
};

function showShareToast(message) {
  let toast = document.getElementById('ttv-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'ttv-toast';
    toast.style.cssText = 'position:fixed;bottom:28px;left:50%;transform:translateX(-50%) translateY(20px);background:rgba(18,18,22,0.96);color:#fff;padding:12px 24px;border-radius:999px;font-size:13px;font-weight:600;box-shadow:0 12px 36px rgba(0,0,0,0.45);border:1px solid rgba(255,255,255,0.15);z-index:999999;opacity:0;transition:all 0.3s cubic-bezier(0.16,1,0.3,1);pointer-events:none;display:flex;align-items:center;flex-wrap:nowrap;gap:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#e11d48" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg><span class="share-toast-text"></span>`;
  toast.querySelector('.share-toast-text').textContent = message;
  toast.style.opacity = '1';
  toast.style.transform = 'translateX(-50%) translateY(0)';
  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(-50%) translateY(20px)';
  }, 3200);
}

function openQuickviewForProduct(prodKey, card = null) {
  const actualKey = (prodKey === 'product-rose') ? 'rose-blossom' : prodKey;
  const prod = PRODUCT_DATABASE[actualKey] || PRODUCT_DATABASE[prodKey];
  const qvNotFoundState = document.getElementById('qv-not-found-state');
  const qvContentInner = document.getElementById('qv-content-inner');

  if (!prod) {
    if (quickviewModal) {
      if (qvNotFoundState) {
        qvNotFoundState.removeAttribute('hidden');
        qvNotFoundState.style.display = 'block';
      }
      if (qvContentInner) qvContentInner.style.display = 'none';
      quickviewModal.removeAttribute('hidden');
      quickviewModal.style.display = 'flex';
    }
    return;
  }

  if (!quickviewModal) return;

  if (qvNotFoundState) {
    qvNotFoundState.setAttribute('hidden', '');
    qvNotFoundState.style.display = 'none';
  }
  if (qvContentInner) qvContentInner.style.display = 'grid';

  currentQvProduct = Object.assign({}, prod);
  const qvBtnWishlist = document.getElementById('qv-btn-wishlist');
  if (qvBtnWishlist && prod && prod.id) {
    const qvProdId = prod.id || actualKey;
    const isSaved = wishlistIds.has(qvProdId);
    qvBtnWishlist.dataset.wishlistId = qvProdId;
    qvBtnWishlist.classList.toggle('is-saved', isSaved);
    qvBtnWishlist.setAttribute('aria-pressed', String(isSaved));
    qvBtnWishlist.title = isSaved ? 'Remove from saved' : 'Save for later';
  }
  if (typeof window.recordRecentlyViewedProduct === 'function' && prod && (prod.id || actualKey)) {
    window.recordRecentlyViewedProduct({
      id: prod.id || actualKey,
      title: prod.title || '',
      price: Number(prod.price) || 0,
      priceStr: prod.priceStr || (Number(prod.price) > 0 ? `₦${Number(prod.price).toLocaleString()}` : ''),
      img: prod.img || '/assets/product-rose.webp'
    });
  }
  const qvBtnViewPage = document.getElementById('qv-btn-view-page');
  if (qvBtnViewPage && prod && prod.id) qvBtnViewPage.href = `/products/${encodeURIComponent(prod.id)}`;
  const qvBtnWaShare = document.getElementById('qv-btn-wa-share');
  if (qvBtnWaShare && prod && prod.id) {
    const shareOrigin = window.location.origin || 'https://thetoysvirago.shop';
    const shareUrl = `${shareOrigin}/products/${encodeURIComponent(prod.id)}`;
    qvBtnWaShare.href = buildWhatsAppShareUrl(prod.title || 'this piece', shareUrl);
  }
  if (!card) {
    card = document.querySelector(`.product-card[data-product="${prodKey}"]`) ||
           document.querySelector(`.product-card[data-product="${actualKey}"]`) ||
           document.querySelector(`.btn-quick-view[data-product="${prodKey}"]`)?.closest('.product-card');
  }
  currentQvProduct.sourceCard = card;

  // Reset media display
  if (qvVideo) {
    qvVideo.pause();
    qvVideo.style.display = 'none';
  }
  if (qvImg) {
    qvImg.style.display = 'block';
    qvImg.src = prod.img;
  }

  // Check card's currently selected variant
  const cardActiveColor = card?.querySelector('.color-dot.active')?.dataset.color;
  const cardActiveSizePill = card?.querySelector('.size-pill.active');
  const cardActiveSize = cardActiveSizePill?.dataset.size || cardActiveSizePill?.textContent.trim();
  currentQvProduct.cardActiveColor = cardActiveColor;
  currentQvProduct.cardActiveSize = cardActiveSize;

  // Populate media thumbnails (every uploaded image and video) + chevron-free swipe & no-download tap-to-zoom + drag-to-inspect
  const qvImgWrap = document.querySelector('#quickview-modal .qv-img-wrap');
  let qvSwipeMedia = [];
  let qvSwipeIndex = 0;

  const QV_ZOOM_SCALE = 2.2;
  const applyQvTransform = (zoomed, px, py) => {
    const imgEl = document.getElementById('qv-img');
    if (!qvImgWrap || !imgEl) return;
    qvImgWrap._qvZoomState = { zoomed: Boolean(zoomed), panX: Number(px) || 0, panY: Number(py) || 0 };
    qvImgWrap.classList.toggle('is-zoomed', Boolean(zoomed));
    if (!zoomed) {
      qvImgWrap.classList.remove('is-panning');
      imgEl.style.transform = '';
    } else {
      imgEl.style.transform = `translate3d(${qvImgWrap._qvZoomState.panX}px, ${qvImgWrap._qvZoomState.panY}px, 0) scale(${QV_ZOOM_SCALE})`;
    }
  };
  const clampQvPan = (px, py) => {
    if (!qvImgWrap) return { x: 0, y: 0 };
    const rect = qvImgWrap.getBoundingClientRect();
    const maxX = Math.max(0, (rect.width * (QV_ZOOM_SCALE - 1)) / 2);
    const maxY = Math.max(0, (rect.height * (QV_ZOOM_SCALE - 1)) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, px)),
      y: Math.max(-maxY, Math.min(maxY, py))
    };
  };
  const resetQvZoom = () => applyQvTransform(false, 0, 0);
  resetQvZoom();

  const qvSlideDots = document.getElementById('qv-slide-dots');

  const activateQuickviewMedia = (targetIdx) => {
    if (!qvSwipeMedia.length) return;
    const len = qvSwipeMedia.length;
    qvSwipeIndex = ((targetIdx % len) + len) % len;
    const item = qvSwipeMedia[qvSwipeIndex];
    if (!item) return;
    resetQvZoom();

    if (qvSlideDots) {
      qvSlideDots.querySelectorAll('.qv-slide-dot').forEach((d, i) => {
        const isAct = i === qvSwipeIndex;
        d.classList.toggle('active', isAct);
        d.setAttribute('aria-current', isAct ? 'true' : 'false');
      });
    }

    if (qvThumbs) {
      const allThumbs = qvThumbs.querySelectorAll('.qv-thumb');
      allThumbs.forEach((t, i) => {
        const isAct = i === qvSwipeIndex;
        t.classList.toggle('active', isAct);
        if (isAct && typeof t.scrollIntoView === 'function') {
          try { t.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' }); } catch (_) {}
        }
      });
    }

    if (item.type === 'video') {
      if (qvImg) qvImg.style.display = 'none';
      if (qvVideo) {
        qvVideo.style.display = 'block';
        qvVideo.muted = true;
        qvVideo.setAttribute('muted', '');
        qvVideo.setAttribute('playsinline', '');
        const source = document.getElementById('qv-video-src');
        if (source) source.src = item.src;
        qvVideo.src = item.src;
        qvVideo.load();
        const p = qvVideo.play();
        if (p !== undefined) {
          p.catch(err => console.log('Video autoplay deferred:', err));
        }
      }
    } else {
      if (qvVideo) {
        qvVideo.pause();
        qvVideo.style.display = 'none';
      }
      if (qvImg) {
        qvImg.style.display = 'block';
        qvImg.src = item.src;
      }
    }
  };

  if (qvImgWrap) {
    qvImgWrap._qvStepMedia = (delta) => {
      if (qvSwipeMedia.length > 1) activateQuickviewMedia(qvSwipeIndex + delta);
    };
    if (!qvImgWrap.dataset.swipeWired) {
      qvImgWrap.dataset.swipeWired = 'true';
      let sx = 0;
      let sy = 0;
      let startPanX = 0;
      let startPanY = 0;
      let trackingTouch = false;
      let didPanTouch = false;
      let suppressNextClick = false;

      qvImgWrap.addEventListener('touchstart', (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        if (e.target && e.target.closest && e.target.closest('button, video')) return;
        const st = qvImgWrap._qvZoomState || { zoomed: false, panX: 0, panY: 0 };
        sx = e.touches[0].clientX;
        sy = e.touches[0].clientY;
        startPanX = st.panX;
        startPanY = st.panY;
        trackingTouch = true;
        didPanTouch = false;
        if (st.zoomed) qvImgWrap.classList.add('is-panning');
      }, { passive: true });

      qvImgWrap.addEventListener('touchmove', (e) => {
        if (!trackingTouch || !e.touches || e.touches.length !== 1) return;
        const st = qvImgWrap._qvZoomState || { zoomed: false, panX: 0, panY: 0 };
        if (!st.zoomed) return;
        const dx = e.touches[0].clientX - sx;
        const dy = e.touches[0].clientY - sy;
        if (Math.hypot(dx, dy) > 6) didPanTouch = true;
        if (e.cancelable) e.preventDefault();
        const clamped = clampQvPan(startPanX + dx, startPanY + dy);
        applyQvTransform(true, clamped.x, clamped.y);
      }, { passive: false });

      qvImgWrap.addEventListener('touchend', (e) => {
        if (!trackingTouch || !e.changedTouches || !e.changedTouches.length) return;
        trackingTouch = false;
        qvImgWrap.classList.remove('is-panning');
        const st = qvImgWrap._qvZoomState || { zoomed: false, panX: 0, panY: 0 };
        if (st.zoomed) {
          if (didPanTouch) suppressNextClick = true;
          return;
        }
        const dx = e.changedTouches[0].clientX - sx;
        const dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) >= 36 && Math.abs(dx) > Math.abs(dy) * 1.15) {
          suppressNextClick = true;
          if (typeof qvImgWrap._qvStepMedia === 'function') {
            qvImgWrap._qvStepMedia(dx < 0 ? 1 : -1);
          }
        }
      }, { passive: true });

      // Desktop mouse drag: pan when zoomed, swipe between photos when unzoomed (zero chevrons)
      let mdx = 0;
      let mdy = 0;
      let mStartPanX = 0;
      let mStartPanY = 0;
      let mouseTracking = false;
      let didPanMouse = false;

      qvImgWrap.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        if (e.target && e.target.closest && e.target.closest('button, video')) return;
        const st = qvImgWrap._qvZoomState || { zoomed: false, panX: 0, panY: 0 };
        mdx = e.clientX;
        mdy = e.clientY;
        mStartPanX = st.panX;
        mStartPanY = st.panY;
        mouseTracking = true;
        didPanMouse = false;
        if (st.zoomed) {
          e.preventDefault();
          qvImgWrap.classList.add('is-panning');
        }
      });

      window.addEventListener('mousemove', (e) => {
        if (!mouseTracking) return;
        const st = qvImgWrap._qvZoomState || { zoomed: false, panX: 0, panY: 0 };
        if (!st.zoomed) return;
        const dx = e.clientX - mdx;
        const dy = e.clientY - mdy;
        if (Math.hypot(dx, dy) > 6) didPanMouse = true;
        const clamped = clampQvPan(mStartPanX + dx, mStartPanY + dy);
        applyQvTransform(true, clamped.x, clamped.y);
      });

      window.addEventListener('mouseup', (e) => {
        if (!mouseTracking) return;
        mouseTracking = false;
        qvImgWrap.classList.remove('is-panning');
        const st = qvImgWrap._qvZoomState || { zoomed: false, panX: 0, panY: 0 };
        if (st.zoomed) {
          if (didPanMouse) suppressNextClick = true;
          return;
        }
        const dx = e.clientX - mdx;
        const dy = e.clientY - mdy;
        if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          suppressNextClick = true;
          if (typeof qvImgWrap._qvStepMedia === 'function') {
            qvImgWrap._qvStepMedia(dx < 0 ? 1 : -1);
          }
        }
      });

      // No-download tap-to-zoom toggle directly on Quick Look photo (centers on tapped area; drag to inspect)
      qvImgWrap.addEventListener('click', (e) => {
        if (e.target && e.target.closest && e.target.closest('button, video')) return;
        if (suppressNextClick) {
          suppressNextClick = false;
          return;
        }
        const imgEl = document.getElementById('qv-img');
        if (!imgEl || imgEl.style.display === 'none') return;
        const st = qvImgWrap._qvZoomState || { zoomed: false, panX: 0, panY: 0 };
        if (!st.zoomed) {
          const rect = qvImgWrap.getBoundingClientRect();
          const relX = rect.width ? (rect.left + rect.width / 2 - e.clientX) * (QV_ZOOM_SCALE - 1) : 0;
          const relY = rect.height ? (rect.top + rect.height / 2 - e.clientY) * (QV_ZOOM_SCALE - 1) : 0;
          const clamped = clampQvPan(relX, relY);
          applyQvTransform(true, clamped.x, clamped.y);
        } else {
          resetQvZoom();
        }
      });
      qvImgWrap.addEventListener('contextmenu', (e) => { e.preventDefault(); return false; });
      qvImgWrap.addEventListener('dragstart', (e) => { e.preventDefault(); return false; });
    }
  }

  const populateQuickviewMedia = (mediaProd) => {
    if (!qvThumbs) return;
    qvThumbs.innerHTML = '';
    if (qvSlideDots) qvSlideDots.innerHTML = '';
    const mediaList = Array.isArray(mediaProd.media) ? mediaProd.media : [];
    qvSwipeMedia = mediaList;
    qvSwipeIndex = 0;
    if (mediaList.length > 1) {
      qvThumbs.removeAttribute('hidden');
      qvThumbs.style.display = 'flex';
      if (qvSlideDots) {
        qvSlideDots.removeAttribute('hidden');
        qvSlideDots.style.display = 'flex';
      }
      mediaList.forEach((item, idx) => {
        const thumbBtn = document.createElement('button');
        thumbBtn.className = `qv-thumb ${idx === 0 ? 'active' : ''}`;
        thumbBtn.type = 'button';
        thumbBtn.setAttribute('aria-label', item.label || `Media ${idx + 1}`);

        if (item.type === 'video') {
          thumbBtn.innerHTML = `
            <img src="${thumbImageUrl(item.thumb || mediaProd.img || prod.img)}" alt="${item.label}" />
            <span class="qv-thumb-video-icon">▶</span>
          `;
        } else {
          thumbBtn.innerHTML = `<img src="${thumbImageUrl(item.src)}" alt="${item.label}" />`;
        }

        thumbBtn.addEventListener('click', () => {
          activateQuickviewMedia(idx);
        });

        qvThumbs.appendChild(thumbBtn);

        if (qvSlideDots) {
          const dotBtn = document.createElement('button');
          dotBtn.type = 'button';
          dotBtn.className = `qv-slide-dot ${idx === 0 ? 'active' : ''}`;
          dotBtn.setAttribute('aria-label', `Photo ${idx + 1} of ${mediaList.length}`);
          dotBtn.setAttribute('aria-current', idx === 0 ? 'true' : 'false');
          dotBtn.addEventListener('click', () => activateQuickviewMedia(idx));
          qvSlideDots.appendChild(dotBtn);
        }
      });
    } else {
      qvThumbs.setAttribute('hidden', '');
      qvThumbs.style.display = 'none';
      if (qvSlideDots) {
        qvSlideDots.setAttribute('hidden', '');
        qvSlideDots.style.display = 'none';
      }
    }
  };

  populateQuickviewMedia(prod);

  // Supabase products sync with a single lightweight image for speed. Pull the
  // gallery metadata (labels/types only, never the heavy data URLs) and render
  // every uploaded image and video through the optimised /product-image route.
  if (prod.isRemote && prod.id) {
    getSupabaseProductGallery(prod.id).then((gallery) => {
      if (!gallery || !currentQvProduct || currentQvProduct.id !== prod.id) return;
      const version = gallery.updatedAt || prod.updatedAt || '';
      const meta = Array.isArray(gallery.mediaMeta) ? gallery.mediaMeta : [];
      const media = meta.length
        ? meta.map((entry) => ({
            type: entry.type || 'image',
            label: entry.label || '',
            src: supabaseMediaUrl(prod.id, entry.index, version)
          }))
        : [{ type: 'image', src: supabaseMediaUrl(prod.id, 0, version), label: prod.title }];
      if (media.length === 0) return;
      currentQvProduct.media = media;
      populateQuickviewMedia({ ...prod, media });
    }).catch((err) => {
      console.info('[Supabase] Quickview gallery notice:', err && err.message);
    });
  }

  if (qvBtnAdd) {
    const qvInStock = prod.inStock !== false && prod.in_stock !== false && (!card || card.dataset.inStock !== 'false');
    qvBtnAdd.disabled = !qvInStock;
    qvBtnAdd.classList.toggle('btn-unavailable', !qvInStock);
    qvBtnAdd.textContent = qvInStock ? 'Add to Cart' : 'Unavailable';
    qvBtnAdd.style.opacity = qvInStock ? '' : '0.6';
    qvBtnAdd.style.cursor = qvInStock ? '' : 'not-allowed';
    qvBtnAdd.style.pointerEvents = qvInStock ? '' : 'none';
    const qvRestockWrap = document.getElementById('qv-restock-wrap');
    const qvRestockRow = document.getElementById('qv-restock-form-row');
    const qvRestockMsg = document.getElementById('qv-restock-msg');
    const qvRestockInput = document.getElementById('qv-restock-email');
    const qvActions = document.querySelector('#quickview-modal .qv-actions');
    const qvVarWrap = document.getElementById('qv-variants-wrap');
    const qvDelivStd = document.getElementById('qv-deliv-standard');
    const qvDelivAbj = document.getElementById('qv-deliv-abuja');
    if (qvRestockWrap) {
      if (!qvInStock) {
        qvRestockWrap.removeAttribute('hidden');
        qvRestockWrap.style.display = 'block';
        const qvRestockTitle = qvRestockWrap.querySelector('.restock-inline-title');
        if (qvRestockTitle) qvRestockTitle.style.display = '';
        if (qvRestockRow) qvRestockRow.style.display = 'flex';
        if (qvRestockMsg) qvRestockMsg.style.display = 'none';
        const qvRestockName = document.getElementById('qv-restock-name');
        if (qvRestockName) qvRestockName.value = '';
        if (qvRestockInput) qvRestockInput.value = '';
        if (qvActions) qvActions.style.display = 'none';
        if (qvDesc) qvDesc.style.display = 'none';
        if (qvSpecs) qvSpecs.style.display = 'none';
        if (qvVarWrap) qvVarWrap.style.display = 'none';
        if (qvDelivStd) qvDelivStd.style.display = 'none';
        if (qvDelivAbj) qvDelivAbj.style.display = 'none';
      } else {
        qvRestockWrap.setAttribute('hidden', '');
        qvRestockWrap.style.display = 'none';
        if (qvActions) qvActions.style.display = '';
        if (qvDesc) qvDesc.style.display = '';
        if (qvSpecs) qvSpecs.style.display = '';
      }
    }
  }
  if (qvBadge) {
    const qvInStockNow = prod.inStock !== false && prod.in_stock !== false && (!card || card.dataset.inStock !== 'false');
    const cleanQvBadge = normalizeValueBadge(prod.badge, qvInStockNow);
    qvBadge.textContent = cleanQvBadge;
    qvBadge.style.display = cleanQvBadge ? 'inline-block' : 'none';
  }
  if (qvTitle) qvTitle.textContent = prod.title;
  if (qvPrice) {
    const cardPriceTxt = card?.querySelector('.product-price')?.textContent?.trim() || '';
    const effectivePriceStr = (prod.priceStr && prod.priceStr.trim() !== '₦')
      ? prod.priceStr
      : (cardPriceTxt && cardPriceTxt !== '₦' ? cardPriceTxt : '');
    const origP = Number(prod.originalPrice || prod.original_price) || 0;
    const curP = Number(prod.price) || 0;
    if (origP > curP && curP > 0 && effectivePriceStr) {
      qvPrice.innerHTML = `<span>${effectivePriceStr}</span><span style="text-decoration:line-through;opacity:0.5;font-size:15px;margin-left:10px;font-weight:500;">₦${origP.toLocaleString()}</span>`;
      qvPrice.style.display = 'block';
    } else {
      qvPrice.textContent = effectivePriceStr;
      qvPrice.style.display = effectivePriceStr ? 'block' : 'none';
    }
  }
  if (qvDesc) qvDesc.textContent = prod.desc;
  if (qvMaterial) qvMaterial.textContent = prod.material || '';
  if (qvAcoustics) qvAcoustics.textContent = prod.acoustics || '';

  // Alternate color notice: only show for TOYS with multiple variant colors; never on lingerie or single-color pieces
  const qvDelivColorNote = document.getElementById('qv-deliv-color-note');
  if (qvDelivColorNote) {
    const isLingerie = (prod.category || '').toLowerCase().includes('lingerie') ||
                       (prodKey || '').toLowerCase().includes('lingerie') ||
                       (card?.dataset?.category || '').toLowerCase().includes('lingerie');
    const isToy = (prod.category || '').toLowerCase() === 'toys' || 
                  (!isLingerie && (prod.category || '').toLowerCase() !== 'lubes' && (prod.category || '').toLowerCase() !== 'games' && (prod.category || '').toLowerCase() !== 'bdsm');

    const cardDots = card ? card.querySelectorAll('.color-dot') : [];
    const hasColorDots = cardDots.length > 1;
    const hasColorVariants = Array.isArray(prod.variants) && prod.variants.length > 1 && 
      prod.variants.some(v => v.color || (v.name && !['s', 'm', 'l', 'xl', 'xxl', '2xl', '3xl', 'free size', 'one size'].includes(v.name.toLowerCase().trim())));

    const hasMultipleColors = hasColorDots || hasColorVariants;

    qvDelivColorNote.style.display = (!isLingerie && isToy && hasMultipleColors) ? 'block' : 'none';
  }

  // Show Abuja vs standard delivery card depending on product region
  const qvDelivStandard = document.getElementById('qv-deliv-standard');
  const qvDelivAbuja = document.getElementById('qv-deliv-abuja');
  if (qvDelivStandard && qvDelivAbuja) {
    const isAbujaExclusive = Boolean(
      prod.region === 'abuja' ||
      prod.isAbuja === true ||
      prod.is_abuja === true ||
      /abuja/i.test(prod.badge || '') ||
      (card && (card.dataset.region === 'abuja' || (card.dataset.keywords || '').toLowerCase().includes('abuja exclusive')))
    );
    const qvIsOut = qvBtnAdd && qvBtnAdd.disabled;
    qvDelivStandard.style.display = qvIsOut ? 'none' : (isAbujaExclusive ? 'none' : 'block');
    qvDelivAbuja.style.display = qvIsOut ? 'none' : (isAbujaExclusive ? 'block' : 'none');
  }

  // Populate Category-Specific Specs (normalized & deduplicated)
  if (qvSpecs) {
    qvSpecs.innerHTML = '';
    if (Array.isArray(prod.specs)) {
      const seenLabels = new Set();
      const seenValues = new Set();
      prod.specs.forEach((raw) => {
        if (!raw) return;
        let label = '';
        let value = '';
        if (typeof raw === 'string') {
          const idx = raw.indexOf(':');
          if (idx !== -1 && idx <= 40) {
            label = raw.slice(0, idx).trim();
            value = raw.slice(idx + 1).trim();
          } else {
            label = 'Feature';
            value = raw.trim();
          }
        } else {
          label = String(raw.label || '').trim().replace(/:+$/, '').trim();
          value = String(raw.value || '').trim();
          if (!label && value.includes(':')) {
            const idx = value.indexOf(':');
            if (idx > 0 && idx <= 40) {
              label = value.slice(0, idx).trim();
              value = value.slice(idx + 1).trim();
            }
          }
        }
        if (label) {
          const lowLbl = label.toLowerCase();
          while (true) {
            const cIdx = value.indexOf(':');
            if (cIdx === -1 || value.slice(0, cIdx).trim().toLowerCase() !== lowLbl) break;
            value = value.slice(cIdx + 1).trim();
          }
        }
        if (!value) return;
        const normLabel = label.toLowerCase();
        const normVal = value.toLowerCase();
        if ((normLabel && seenLabels.has(normLabel)) || seenValues.has(normVal)) return;
        if (normLabel) seenLabels.add(normLabel);
        seenValues.add(normVal);

        const row = document.createElement('div');
        row.className = 'spec-row';
        const lblSpan = document.createElement('span');
        lblSpan.textContent = label || 'Feature';
        const valSpan = document.createElement('span');
        valSpan.textContent = value;
        row.appendChild(lblSpan);
        row.appendChild(valSpan);
        qvSpecs.appendChild(row);
      });
    }
  }
  // Populate Variants if available
  const qvVariantsWrap = document.getElementById('qv-variants-wrap');
  const qvVariants = document.getElementById('qv-variants');
  const qvVariantsLabel = document.getElementById('qv-variants-label');
  if (qvVariantsWrap && qvVariants) {
    qvVariants.innerHTML = '';

    const isLingerie = (prod.category || '').toLowerCase().includes('lingerie') ||
                       (prodKey || '').toLowerCase().includes('lingerie') ||
                       (card?.dataset?.category || '').toLowerCase().includes('lingerie');
    const hasSizes = (Array.isArray(prod.sizes) && prod.sizes.length > 0) ||
                     (card && card.querySelectorAll('.size-pill').length > 0);

    if (qvVariantsLabel) {
      if (isLingerie || hasSizes) {
        qvVariantsLabel.textContent = 'Select Size';
      } else if (card && card.querySelectorAll('.color-dot').length > 0) {
        qvVariantsLabel.textContent = 'Select Color';
      } else {
        qvVariantsLabel.textContent = 'Select Option';
      }
    }

    const qvSizeGuide = document.getElementById('qv-size-guide');
    if (qvSizeGuide) {
      const showGuide = Boolean(isLingerie || (Array.isArray(prod.sizes) && prod.sizes.some(s => /^(xs|s|m|l|xl|xxl|2xl)$/i.test(String(s).trim()))));
      qvSizeGuide.open = false;
      qvSizeGuide.hidden = !showGuide;
      qvSizeGuide.style.display = showGuide ? 'block' : 'none';
    }

    let variantsList = prod.variants;
    if (!variantsList || variantsList.length === 0) {
      const cardPills = card ? Array.from(card.querySelectorAll('.size-pill')) : [];
      const cardDots = card ? Array.from(card.querySelectorAll('.color-dot')) : [];
      if (cardPills.length > 0) {
        variantsList = cardPills.map(p => ({
          name: (p.dataset.size || p.textContent).trim(),
          price: p.dataset.price ? parseInt(p.dataset.price, 10) : prod.price,
          priceStr: p.dataset.pricestr || prod.priceStr,
          img: p.dataset.img || prod.img
        }));
      } else if (cardDots.length > 0) {
        variantsList = cardDots.map(d => ({
          name: d.dataset.color || '',
          price: prod.price,
          priceStr: prod.priceStr,
          img: d.dataset.img || prod.img
        }));
      }
    }

    if (variantsList && variantsList.length > 0 && !(qvBtnAdd && qvBtnAdd.disabled)) {
      qvVariantsWrap.style.display = 'block';

      let selectedIdx = -1;
      if (cardActiveSize) {
        selectedIdx = variantsList.findIndex(v => v.name.toLowerCase().includes(cardActiveSize.toLowerCase()));
      }
      if (selectedIdx === -1 && cardActiveColor) {
        selectedIdx = variantsList.findIndex(v => v.name.toLowerCase().includes(cardActiveColor.toLowerCase()));
      }
      if (selectedIdx === -1 && prod.id !== 'sleek-bullet-7inch') {
        selectedIdx = 0;
      }

      if (selectedIdx >= 0) {
        const def = variantsList[selectedIdx];
        const defaultPriceStr = def.priceStr || prod.priceStr || (Number(def.price) > 0 ? '₦' + Number(def.price).toLocaleString() : '');
        currentQvProduct.selectedVariant = def.name;
        currentQvProduct.selectedPrice = def.price;
        currentQvProduct.selectedImg = def.img;
        if (qvPrice) qvPrice.textContent = defaultPriceStr;
      } else {
        delete currentQvProduct.selectedVariant;
        delete currentQvProduct.selectedPrice;
        delete currentQvProduct.selectedImg;
      }

      variantsList.forEach((v, idx) => {
        const vBtn = document.createElement('button');
        vBtn.className = `size-pill ${idx === selectedIdx ? 'active' : ''}`;
        vBtn.type = 'button';
        vBtn.style.borderRadius = '8px';
        const isSizeName = /^(s|m|l|xl|xxl|2xl|3xl|one\s*size|free\s*size)$/i.test(String(v.name || '').trim());
        const hasColor = Boolean(v.color) || !isSizeName;
        if (hasColor) {
          const hex = resolveColorHex(v.color, v.name);
          const borderStyle = isLightColor(hex) ? 'border: 1px solid #cbd5e1;' : 'border: 1px solid rgba(0,0,0,0.15);';
          vBtn.innerHTML = `<span style="width: 10px; height: 10px; border-radius: 50%; background: ${hex}; display: inline-block; vertical-align: middle; margin-right: 6px; ${borderStyle}"></span><span>${v.name}</span>`;
        } else {
          vBtn.textContent = v.name;
        }
        vBtn.dataset.price = v.price;
        vBtn.dataset.pricestr = v.priceStr || prod.priceStr || '';

        const explicitVariantImg = (v.img && !/^data:/i.test(String(v.img))) ? String(v.img) : '';
        let variantImage = explicitVariantImg;
        if (!variantImage && prod.isRemote && prod.id) {
          const imgIdx = Number.isInteger(v.imgIndex) ? v.imgIndex : idx;
          variantImage = supabaseMediaUrl(prod.id, imgIdx, prod.updatedAt || '');
        }
        if (!variantImage) {
          const imageList = (currentQvProduct.media || []).filter(m => m.type !== 'video').map(m => m.src);
          variantImage = resolveVariantImage(v, imageList, idx);
        }
        if (variantImage) vBtn.dataset.img = variantImage;

        vBtn.addEventListener('click', () => {
          qvVariants.querySelectorAll('.size-pill').forEach(b => b.classList.remove('active'));
          vBtn.classList.add('active');

          currentQvProduct.selectedVariant = v.name;
          currentQvProduct.selectedPrice = v.price;
          currentQvProduct.selectedImg = variantImage || v.img;

          if (qvPrice) qvPrice.textContent = v.priceStr || prod.priceStr || (Number(v.price) > 0 ? '₦' + Number(v.price).toLocaleString() : '');

          if (variantImage && qvImg) {
            if (qvVideo) qvVideo.style.display = 'none';
            qvImg.style.display = 'block';
            qvImg.src = variantImage;

            if (qvThumbs) {
              qvThumbs.querySelectorAll('.qv-thumb').forEach(t => {
                const tImg = t.querySelector('img');
                const tSrc = tImg && tImg.getAttribute('src');
                const matches = tSrc === variantImage || (tSrc && thumbImageUrl(variantImage) === tSrc);
                if (matches) {
                  qvThumbs.querySelectorAll('.qv-thumb').forEach(tb => tb.classList.remove('active'));
                  t.classList.add('active');
                }
              });
            }
          }

          // Sync back to card
          if (currentQvProduct.sourceCard) {
            const sCard = currentQvProduct.sourceCard;
            const vLow = v.name.toLowerCase();

            const matchPill = Array.from(sCard.querySelectorAll('.size-pill')).find(p => {
              const pTxt = (p.dataset.size || p.textContent).trim().toLowerCase();
              return pTxt === vLow || vLow.includes(pTxt);
            });
            if (matchPill) matchPill.click();

            const matchDot = Array.from(sCard.querySelectorAll('.color-dot')).find(d => {
              const dColor = (d.dataset.color || '').toLowerCase();
              return dColor && (dColor === vLow || vLow.includes(dColor));
            });
            if (matchDot) matchDot.click();
          }
        });

        qvVariants.appendChild(vBtn);
      });
    } else {
      qvVariantsWrap.style.display = 'none';
      delete currentQvProduct.selectedVariant;
      delete currentQvProduct.selectedPrice;
      delete currentQvProduct.selectedImg;
    }
  }

  // Update browser URL query parameter seamlessly
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('product', prodKey);
    history.replaceState({ product: prodKey }, '', url.toString());
  } catch (e) {}

  quickviewModal.removeAttribute('hidden');
  quickviewModal.style.display = 'flex';
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('.btn-quick-view');
  if (!btn) return;
  e.preventDefault();
  e.stopPropagation();
  const prodKey = btn.dataset.product;
  const card = btn.closest('.product-card, .gift-pick-card, .bundle-card');
  openQuickviewForProduct(prodKey, card);
});

const btnQvRestock = document.getElementById('btn-qv-restock');
if (btnQvRestock) {
  btnQvRestock.addEventListener('click', async () => {
    if (!currentQvProduct) return;
    const nameInput = document.getElementById('qv-restock-name');
    const emailInput = document.getElementById('qv-restock-email');
    const row = document.getElementById('qv-restock-form-row');
    const msg = document.getElementById('qv-restock-msg');
    const name = (nameInput?.value || '').trim();
    const email = (emailInput?.value || '').trim();
    btnQvRestock.disabled = true;
    btnQvRestock.textContent = 'Saving...';
    const res = await submitRestockRequest(currentQvProduct.id, currentQvProduct.title, email, name);
    btnQvRestock.disabled = false;
    btnQvRestock.textContent = 'Notify Me';
    if (res.success) {
      const titleEl = document.querySelector('#qv-restock-wrap .restock-inline-title');
      if (titleEl) titleEl.style.display = 'none';
      if (row) row.style.display = 'none';
      if (msg) {
        msg.style.color = '#0f766e';
        msg.textContent = "We'll email you the moment it's back.";
        msg.style.display = 'block';
      }
      showToast('Restock alert saved!');
    } else {
      if (res.duplicate && msg) {
        msg.style.color = '#9f1239';
        msg.textContent = res.reason;
        msg.style.display = 'block';
      }
      showToast(res.reason || 'Please enter a valid email address.');
    }
  });
}

function closeQuickviewModal() {
  if (qvVideo) {
    qvVideo.pause();
  }
  if (quickviewModal) {
    quickviewModal.setAttribute('hidden', '');
    quickviewModal.style.display = 'none';
  }
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('product') || url.searchParams.has('p')) {
      url.searchParams.delete('product');
      url.searchParams.delete('p');
      history.replaceState({}, '', url.pathname + (url.search ? url.search : ''));
    }
  } catch (e) {}
}

const qvBtnClose = document.getElementById('qv-btn-close');
if (btnCloseModal) {
  btnCloseModal.addEventListener('click', closeQuickviewModal);
}
if (qvBtnClose) {
  qvBtnClose.addEventListener('click', closeQuickviewModal);
}

document.querySelectorAll('#quickview-modal .btn-close-modal, #quickview-modal #qv-btn-close').forEach((btn) => {
  btn.addEventListener('click', closeQuickviewModal);
});

// DM Share link button
const btnQvShare = document.getElementById('qv-btn-share');
if (btnQvShare) {
  btnQvShare.addEventListener('click', async (e) => {
    e.preventDefault();
    if (!currentQvProduct) return;
    const origin = window.location.origin || 'https://thetoysvirago.shop';
    const shareUrl = `${origin}/products/${encodeURIComponent(currentQvProduct.id)}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const temp = document.createElement('input');
        temp.value = shareUrl;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      showShareToast('Link copied to clipboard!');
    } catch (err) {
      showToast('Unable to copy link automatically');
    }
  });
}

// Deep link auto open on page load
if (typeof window !== 'undefined') {
  const handleDeepLink = () => {
    const urlParams = new URLSearchParams(window.location.search);
    let deepProduct = urlParams.get('product') || urlParams.get('p');
    if (!deepProduct && window.location.pathname) {
      const match = window.location.pathname.match(/\/products\/([^/?#]+)/i);
      if (match && match[1]) {
        deepProduct = decodeURIComponent(match[1].replace(/\.html$/, ''));
      }
    }
    if (deepProduct) {
      // Admin-uploaded products arrive from Supabase asynchronously, so retry
      // briefly until the product is registered before opening the quickview.
      const tryOpenDeepProduct = (attempt = 0) => {
        const card = document.querySelector(`.product-card[data-id="${deepProduct}"], .product-card[data-product="${deepProduct}"]`) ||
                     document.querySelector(`.btn-quick-view[data-product="${deepProduct}"]`)?.closest('.product-card');
        if (PRODUCT_DATABASE[deepProduct]) {
          if (card) {
            card.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
          openQuickviewForProduct(deepProduct, card);
          return;
        }
        if (attempt < 20) {
          setTimeout(() => tryOpenDeepProduct(attempt + 1), 300);
        } else {
          openQuickviewForProduct(deepProduct, card);
        }
      };
      setTimeout(() => tryOpenDeepProduct(0), 350);
    } else if (false) {
      setTimeout(() => {
        const card = document.querySelector(`.product-card[data-product="${deepProduct}"]`) ||
                     document.querySelector(`.btn-quick-view[data-product="${deepProduct}"]`)?.closest('.product-card');
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        openQuickviewForProduct(deepProduct, card);
      }, 350);
    }

    const deepOrder = urlParams.get('order');
    if (deepOrder) {
      setTimeout(() => {
        let matchedOrder = null;
        try {
          const localOrders = JSON.parse(localStorage.getItem('ttv_local_orders') || '[]');
          matchedOrder = localOrders.find(o => o.reference === deepOrder);
          if (!matchedOrder) {
            const last = JSON.parse(localStorage.getItem('ttv_last_order') || 'null');
            if (last && last.reference === deepOrder) matchedOrder = last;
          }
        } catch (e) {}

        const showOrderReceipt = (ord) => {
          if (!ord) return;
          const itemsList = (ord.items || []).map(i => `${i.qty || 1}x ${i.title}`).join(', ');
          const waText = encodeURIComponent(
            `Hello TheToysVirago Concierge,\n\nInquiring on my confirmed order ${ord.reference}.\n• Items: ${itemsList}\n• Total Amount: ₦${Number(ord.total_amount || 0).toLocaleString()}\n• Delivery: ${ord.address || ''}`
          );
          const waUrl = `https://wa.me/${STORE_WHATSAPP}?text=${waText}`;
          displayOrderSuccess(ord, waUrl);
          if (checkoutModal) {
            checkoutModal.removeAttribute('hidden');
            checkoutModal.style.display = 'flex';
          }
        };

        if (matchedOrder) {
          showOrderReceipt(matchedOrder);
        } else {
          getSupabaseOrders().then(orders => {
            const remoteFound = (orders || []).find(o => o.reference === deepOrder);
            if (remoteFound) showOrderReceipt(remoteFound);
          }).catch(() => {});
        }
      }, 400);
    }
  };

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', handleDeepLink);
  } else {
    handleDeepLink();
  }
}

if (quickviewModal) {
  quickviewModal.addEventListener('click', (e) => {
    if (e.target === quickviewModal) {
      closeQuickviewModal();
    }
  });
}

if (qvBtnAdd) {
  qvBtnAdd.addEventListener('click', () => {
    if (currentQvProduct) {
      const variantName = currentQvProduct.selectedVariant;
      const price = currentQvProduct.selectedPrice !== undefined ? currentQvProduct.selectedPrice : currentQvProduct.price;
      const img = currentQvProduct.selectedImg || currentQvProduct.img;
      const baseTitle = currentQvProduct.title.replace(/\s*\([^)]*\)$/, '').trim();

      const isLingerie = (currentQvProduct.category || '').toLowerCase().includes('lingerie') ||
                         (currentQvProduct.id || '').toLowerCase().includes('lingerie');
      const hasSizes = (Array.isArray(currentQvProduct.sizes) && currentQvProduct.sizes.length > 0) ||
                       ['S', 'M', 'L', 'XL', 'XXL', 'One Size', 'Free Size'].includes(variantName);

      let finish = variantName || 'Standard';
      let size = '';
      let color = '';
      if (finish === 'Sucker' || finish === 'Licker') {
        finish = `${finish} Variant`;
      } else if (['S', 'M', 'L', 'XL', 'XXL'].includes(finish)) {
        size = finish;
        finish = `Size ${finish}`;
      } else if (isLingerie || hasSizes) {
        size = finish;
      }

      const title = (finish && finish !== 'Standard')
        ? `${baseTitle} (${finish})`
        : baseTitle;

      const cartKey = `${currentQvProduct.id}__${finish.replace(/\s+/g, '_')}`;

      addToCart({
        id: currentQvProduct.id,
        cartId: cartKey,
        title: title,
        price: price,
        img: img,
        finish: finish,
        size: size,
        color: color,
        category: currentQvProduct.category || (isLingerie ? 'lingerie' : 'toys')
      });
      closeQuickviewModal();
    }
  });
}


// ================= 7. DISCREET CART & DRAWER SYSTEM =================
function readStoredCartList() {
  try {
    const parsed = JSON.parse(localStorage.getItem('rouge_noir_cart') || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

let cart = readStoredCartList();
let discountPercent = 0;

function syncCartFromStorage() {
  cart = readStoredCartList();
  return cart;
}

const cartDrawerOverlay = document.getElementById('cart-drawer-overlay');
if (cartDrawerOverlay) cartDrawerOverlay.style.display = 'none';
const btnCartDropdown = document.getElementById('btn-cart-dropdown');
const btnCloseCart = document.getElementById('btn-close-cart');
const cartCounter = document.getElementById('cart-counter');
const drawerItemsList = document.getElementById('drawer-items');
const drawerItemsCount = document.getElementById('drawer-items-count');
const drawerFooter = document.getElementById('drawer-footer');
const cartSubtotal = document.getElementById('cart-subtotal');
const cartDiscountRow = document.getElementById('cart-discount-row');
const cartDiscount = document.getElementById('cart-discount');
const cartTotal = document.getElementById('cart-total');
const cartTotalPeek = document.getElementById('cart-total-peek');
const meterFill = document.getElementById('meter-fill');
const shippingMeterText = document.getElementById('shipping-meter-text');

const promoInput = document.getElementById('promo-input');
const btnApplyPromo = document.getElementById('btn-apply-promo');
const promoFeedback = document.getElementById('promo-feedback');

const FREE_SHIPPING_THRESHOLD = 50000;

function saveCart() {
  localStorage.setItem('rouge_noir_cart', JSON.stringify(cart));
  renderCart();
}

function addToCart(product) {
  syncCartFromStorage();
  const finish = product.finish || 'Standard';
  const cartKey = product.cartId || `${product.id}__${finish.replace(/\s+/g, '_')}`;
  const existing = cart.find((item) => getCartItemKey(item) === cartKey);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: cartKey,
      cartId: cartKey,
      baseId: product.id,
      title: product.title,
      price: product.price,
      img: product.img,
      finish: finish,
      size: product.size || '',
      color: product.color || '',
      category: product.category || '',
      qty: 1
    });
  }
  saveCart();
  showToast('Added to cart');
  openCartDrawer();
}

let lastRemovedCartEntry = null;
let cartUndoTimer = null;

function hideCartUndoBar() {
  const bar = document.getElementById('cart-undo-bar');
  if (bar) {
    bar.setAttribute('hidden', '');
    bar.style.display = 'none';
  }
  clearTimeout(cartUndoTimer);
  cartUndoTimer = null;
  lastRemovedCartEntry = null;
  clearPersistedRemovedCartEntry(window.sessionStorage);
}

function showCartUndoBar(removedItem, removedIndex) {
  const entry = createRemovedCartEntry(removedItem, removedIndex);
  if (!entry) return;
  lastRemovedCartEntry = entry;
  persistRemovedCartEntry(window.sessionStorage, entry);
  const bar = document.getElementById('cart-undo-bar');
  const txt = document.getElementById('cart-undo-text');
  if (!bar) return;
  if (txt) txt.textContent = `Removed ${entry.item.title || 'item'}`;
  bar.removeAttribute('hidden');
  bar.style.display = 'flex';
  clearTimeout(cartUndoTimer);
  cartUndoTimer = setTimeout(hideCartUndoBar, CART_UNDO_TTL_MS);
}

function undoLastRemovedCartItem(e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  const entry = resolveRemovedCartEntry(lastRemovedCartEntry, window.sessionStorage);
  if (!entry || !entry.item) {
    hideCartUndoBar();
    return false;
  }
  syncCartFromStorage();
  const { cart: nextCart, restored } = restoreRemovedCartItem(cart, entry);
  if (!restored) return false;
  cart = nextCart;
  hideCartUndoBar();
  saveCart();
  if (typeof showToast === 'function') {
    showToast('Item restored to bag');
  }
  return true;
}

// Resilient document-level delegation so Undo always works on desktop and mobile
document.addEventListener('click', (e) => {
  const undoBtn = e.target && e.target.closest ? e.target.closest('#btn-cart-undo') : null;
  if (!undoBtn) return;
  undoLastRemovedCartItem(e);
});

function updateItemQty(id, delta) {
  syncCartFromStorage();
  const key = String(id || '');
  const idx = cart.findIndex((i) => getCartItemKey(i) === key);
  if (idx >= 0) {
    const item = cart[idx];
    const nextQty = Number(item.qty || 1) + Number(delta || 0);
    if (nextQty <= 0) {
      const snapshot = { ...item, qty: Math.max(1, Number(item.qty || 1)) };
      cart.splice(idx, 1);
      saveCart();
      showCartUndoBar(snapshot, idx);
      return;
    }
    item.qty = nextQty;
    saveCart();
  }
}

function removeItem(id) {
  syncCartFromStorage();
  const key = String(id || '');
  const idx = cart.findIndex((i) => getCartItemKey(i) === key);
  if (idx < 0) return;
  const snapshot = { ...cart[idx] };
  cart.splice(idx, 1);
  saveCart();
  showCartUndoBar(snapshot, idx);
}

function openCartDrawer() {
  syncCartFromStorage();
  renderCart();
  document.body.classList.add('cart-open');
  document.documentElement.classList.add('cart-open');
  const mainHeader = document.getElementById('main-header');
  if (mainHeader) mainHeader.classList.add('nav-collapsed');
  collapseNavDropdown();
  if (cartDrawerOverlay) {
    cartDrawerOverlay.removeAttribute('hidden');
    cartDrawerOverlay.style.display = 'flex';
  }
  const bagPill = document.getElementById('btn-header-bag');
  if (bagPill) bagPill.classList.add('active');
  updateBodyScrollLock();
}

window.addEventListener('pageshow', () => {
  syncCartFromStorage();
  renderCart();
});
window.addEventListener('storage', (e) => {
  if (e && e.key && e.key !== 'rouge_noir_cart') return;
  syncCartFromStorage();
  renderCart();
});

function closeCartDrawer() {
  document.body.classList.remove('cart-open');
  document.documentElement.classList.remove('cart-open');
  const mainHeader = document.getElementById('main-header');
  if (mainHeader) mainHeader.classList.remove('nav-collapsed');
  if (cartDrawerOverlay) {
    cartDrawerOverlay.setAttribute('hidden', '');
    cartDrawerOverlay.style.display = 'none';
  }
  const bagPill = document.getElementById('btn-header-bag');
  if (bagPill) bagPill.classList.remove('active');
  updateBodyScrollLock();
}

window.closeCartDrawer = closeCartDrawer;

const btnCartNav = document.getElementById('btn-cart-nav');
if (btnCartNav) {
  btnCartNav.addEventListener('click', (e) => {
    e.stopPropagation();
    collapseNavDropdown();
    openCartDrawer();
  });
}

if (btnCartDropdown) btnCartDropdown.addEventListener('click', (e) => {
  e.stopPropagation();
  collapseNavDropdown();
  openCartDrawer();
});
const btnHeaderBag = document.getElementById('btn-header-bag');
if (btnHeaderBag) btnHeaderBag.addEventListener('click', openCartDrawer);
if (btnCloseCart) btnCloseCart.addEventListener('click', closeCartDrawer);
if (cartDrawerOverlay) {
  cartDrawerOverlay.addEventListener('click', (e) => {
    if (e.target === cartDrawerOverlay) closeCartDrawer();
  });
}
initCartDrawerSwipeDismiss(
  document.getElementById('cart-drawer'),
  document.getElementById('drawer-drag-zone') || document.querySelector('#cart-drawer .drawer-header'),
  closeCartDrawer
);

if (new URLSearchParams(window.location.search).get('cart') === 'open') {
  setTimeout(openCartDrawer, 250);
}

// Collapsible Cart Details Toggle
const btnToggleCartDetails = document.getElementById('btn-toggle-cart-details');
const cartCollapsibleDetails = document.getElementById('cart-collapsible-details');

if (btnToggleCartDetails && cartCollapsibleDetails) {
  btnToggleCartDetails.addEventListener('click', () => {
    const isExpanded = btnToggleCartDetails.getAttribute('aria-expanded') === 'true';
    if (isExpanded) {
      btnToggleCartDetails.setAttribute('aria-expanded', 'false');
      cartCollapsibleDetails.classList.remove('is-expanded');
      const hint = btnToggleCartDetails.querySelector('.collapse-toggle-hint');
      if (hint) hint.textContent = 'Tap to view';
    } else {
      btnToggleCartDetails.setAttribute('aria-expanded', 'true');
      cartCollapsibleDetails.classList.add('is-expanded');
      const hint = btnToggleCartDetails.querySelector('.collapse-toggle-hint');
      if (hint) hint.textContent = 'Tap to hide';
      setTimeout(() => {
        if (drawerFooter) {
          drawerFooter.scrollTo({ top: drawerFooter.scrollHeight, behavior: 'smooth' });
        }
      }, 100);
    }
  });
}

// Discreet Gift Note Toggle & Input Handling
const btnToggleGiftNote = document.getElementById('btn-toggle-gift-note');
const giftNoteInputWrap = document.getElementById('cart-gift-note-input-wrap');
const giftNoteTextarea = document.getElementById('cart-gift-note-text');
const giftNoteToggleTxt = document.getElementById('gift-note-toggle-txt');
const giftNoteChars = document.getElementById('gift-note-chars');

if (btnToggleGiftNote && giftNoteInputWrap) {
  const savedNote = localStorage.getItem('ttv_gift_note') || '';
  if (savedNote && giftNoteTextarea) {
    giftNoteTextarea.value = savedNote;
    giftNoteInputWrap.style.display = 'block';
    if (giftNoteToggleTxt) giftNoteToggleTxt.textContent = '✓ Added';
    if (giftNoteChars) giftNoteChars.textContent = `${savedNote.length} / 250`;
    btnToggleGiftNote.setAttribute('aria-expanded', 'true');
  }

  btnToggleGiftNote.addEventListener('click', (e) => {
    e.preventDefault();
    const isHidden = giftNoteInputWrap.style.display === 'none' || !giftNoteInputWrap.style.display;
    if (isHidden) {
      giftNoteInputWrap.style.display = 'block';
      btnToggleGiftNote.setAttribute('aria-expanded', 'true');
      if (giftNoteTextarea) giftNoteTextarea.focus();
      if (giftNoteToggleTxt) giftNoteToggleTxt.textContent = giftNoteTextarea?.value ? '✓ Added' : '– Close';
    } else {
      giftNoteInputWrap.style.display = 'none';
      btnToggleGiftNote.setAttribute('aria-expanded', 'false');
      if (giftNoteToggleTxt) giftNoteToggleTxt.textContent = giftNoteTextarea?.value ? '✓ Added' : '+ Add';
    }
  });

  if (giftNoteTextarea) {
    giftNoteTextarea.addEventListener('input', () => {
      const val = giftNoteTextarea.value;
      localStorage.setItem('ttv_gift_note', val);
      if (giftNoteChars) giftNoteChars.textContent = `${val.length} / 250`;
      if (giftNoteToggleTxt) giftNoteToggleTxt.textContent = val.trim() ? '✓ Added' : '+ Add';
    });
  }
}

function getCardVariantInfo(card, btn) {
  const id = btn.dataset.id;
  const rawBaseTitle = (btn.dataset.baseTitle || btn.dataset.title || '').replace(/\s*\([^)]*\)$/, '').trim();
  const defaultPrice = parseFloat(btn.dataset.price) || 0;
  const defaultImg = btn.dataset.img || '';

  const activeColorDot = card?.querySelector('.color-dot.active');
  const activeSizePill = card?.querySelector('.size-pill.active');
  const activeColor = activeColorDot?.dataset.color || '';
  const activeSize = activeSizePill?.dataset.size || activeSizePill?.textContent.trim() || '';
  const category = card?.dataset.category || btn.dataset.category || '';

  let finish = '';
  if (activeColor && activeSize) {
    finish = `${activeSize} · ${activeColor}`;
  } else if (activeSize) {
    finish = activeSize;
  } else if (activeColor) {
    finish = activeColor;
  }

  // Determine exact price from active pill if available, otherwise from button dataset
  let price = defaultPrice;
  if (activeSizePill?.dataset.price) {
    price = parseFloat(activeSizePill.dataset.price);
  } else if (btn.dataset.price) {
    price = parseFloat(btn.dataset.price);
  }

  // Determine exact image from active pill or dot if available
  let img = defaultImg;
  if (activeSizePill?.dataset.img) {
    img = activeSizePill.dataset.img;
  } else if (activeColorDot?.dataset.img) {
    img = activeColorDot.dataset.img;
  } else if (btn.dataset.img) {
    img = btn.dataset.img;
  }

  const title = finish ? `${rawBaseTitle} (${finish})` : rawBaseTitle;
  const cartKey = finish ? `${id}__${finish.replace(/\s+/g, '_')}` : id;

  return { id, cartId: cartKey, title, price, img, finish, size: activeSize, color: activeColor, category };
}

function openOptionOrSizePicker(itemData, optionsList, { heading = 'Select Your Size', subtitle = 'Choose your size for', isSize = true } = {}) {
  const existing = document.getElementById('ttv-size-picker-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'ttv-size-picker-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(10,10,12,0.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;z-index:2147483640;';
  overlay.innerHTML = `
    <div style="background:#ffffff;color:#0c0c0e;border-radius:12px;max-width:380px;width:100%;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,0.35);">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <h4 style="margin:0;font-size:15px;font-weight:700;color:#0c0c0e;">${heading}</h4>
        <button type="button" class="ttv-size-close" style="background:#f1f5f9;color:#0c0c0e;border:none;border-radius:8px !important;padding:4px 10px;font-weight:700;cursor:pointer;">×</button>
      </div>
      <p style="margin:0 0 14px;font-size:12.5px;color:#475569;">${subtitle} <strong>${String(itemData.title || 'this item').replace(/</g, '&lt;')}</strong>:</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:8px;">
        ${optionsList.map((opt) => {
          const label = typeof opt === 'string' ? opt : opt.label;
          const optPrice = typeof opt === 'object' && opt.price ? Number(opt.price) : 0;
          const priceAttr = optPrice > 0 ? `data-price="${optPrice}"` : '';
          const imgAttr = typeof opt === 'object' && opt.img ? `data-img="${String(opt.img).replace(/"/g, '&quot;')}"` : '';
          const priceSub = optPrice > 0 ? `<div style="font-size:10.5px;font-weight:600;color:#fda4af;margin-top:2px;">₦${optPrice.toLocaleString()}</div>` : '';
          return `<button type="button" class="ttv-size-pick-btn" data-option="${String(label).replace(/"/g, '&quot;')}" ${priceAttr} ${imgAttr} style="background:#121214;color:#ffffff;border:none;border-radius:8px !important;padding:10px 12px;font-size:12.5px;font-weight:700;cursor:pointer;text-align:center;">${String(label).replace(/</g, '&lt;')}${priceSub}</button>`;
        }).join('')}
      </div>
    </div>
  `;

  const closePicker = () => overlay.remove();
  overlay.querySelector('.ttv-size-close')?.addEventListener('click', closePicker);
  overlay.addEventListener('click', (ev) => {
    if (ev.target === overlay) closePicker();
  });
  overlay.querySelectorAll('.ttv-size-pick-btn').forEach((szBtn) => {
    szBtn.addEventListener('click', () => {
      const chosen = szBtn.getAttribute('data-option') || 'M';
      const chosenPrice = Number(szBtn.getAttribute('data-price') || 0);
      const chosenImg = szBtn.getAttribute('data-img') || '';
      const labelText = isSize && !/^size\s+/i.test(chosen) ? `Size ${chosen}` : chosen;
      const nextItem = {
        ...itemData,
        price: chosenPrice > 0 ? chosenPrice : itemData.price,
        priceStr: chosenPrice > 0 ? `₦${chosenPrice.toLocaleString()}` : itemData.priceStr,
        img: chosenImg || itemData.img,
        finish: itemData.finish ? `${itemData.finish} · ${labelText}` : labelText
      };
      closePicker();
      addToCart(nextItem);
    });
  });
  document.body.appendChild(overlay);
}

function isUniversalOneSizeLabel(value) {
  return /^(one\s*size|free\s*size|os|osfa)$/i.test(String(value || '').trim());
}

function isOneSizeOnlyList(list) {
  if (!Array.isArray(list) || list.length === 0) return false;
  const labels = list
    .map((entry) => (typeof entry === 'string' ? entry : (entry?.name || entry?.label || '')))
    .map((s) => String(s || '').trim())
    .filter(Boolean);
  return labels.length > 0 && labels.every(isUniversalOneSizeLabel);
}

function isOneSizeOnlyProduct(card, btn, itemData) {
  if (card?.dataset?.oneSize === 'true') return true;
  const rawSizes = card?.dataset?.sizes || btn?.dataset?.sizes || '';
  if (rawSizes) {
    const parts = rawSizes.split(',').map((s) => s.trim()).filter(Boolean);
    if (isOneSizeOnlyList(parts)) return true;
  }
  const prodRec = (typeof PRODUCT_DATABASE !== 'undefined' && itemData?.id)
    ? PRODUCT_DATABASE[itemData.id]
    : null;
  if (prodRec) {
    if (isOneSizeOnlyList(prodRec.sizes)) return true;
    if (isOneSizeOnlyList(prodRec.variants)) return true;
  }
  return false;
}

function handleCardAddToCart(card, btn) {
  const itemData = getCardVariantInfo(card, btn);
  const sizePills = card ? Array.from(card.querySelectorAll('.size-pill')) : [];
  const hasActivePill = sizePills.some(p => p.classList.contains('active'));
  const oneSizeOnly = isOneSizeOnlyProduct(card, btn, itemData);

  if (sizePills.length > 0 && !hasActivePill) {
    const isVariantRow = Boolean(card.querySelector('.variant-options-row'));
    const optionsList = sizePills.map((p) => ({
      label: (p.dataset.size || p.textContent || '').trim(),
      price: Number(p.dataset.price || 0) || 0,
      img: p.dataset.img || ''
    })).filter(o => o.label);

    if (optionsList.length > 0 && !(optionsList.length === 1 && isUniversalOneSizeLabel(optionsList[0].label))) {
      openOptionOrSizePicker(itemData, optionsList, {
        heading: isVariantRow ? 'Choose an Option' : 'Select Your Size',
        subtitle: isVariantRow ? 'Select a variant for' : 'Choose your size for',
        isSize: !isVariantRow
      });
      return;
    }
  }

  const isLingerieWithoutPills = Boolean(
    !oneSizeOnly &&
    card &&
    !hasActivePill &&
    sizePills.length === 0 &&
    (
      card.dataset.category === 'lingerie' ||
      (card.classList.contains('bundle-card') && /seduct|lingerie|couple|midnight/i.test(`${itemData.title || ''} ${card.textContent || ''}`))
    ) &&
    !String(itemData.finish || '').toLowerCase().includes('size')
  );

  if (isLingerieWithoutPills) {
    const rawSizes = card?.dataset?.sizes || btn?.dataset?.sizes || '';
    const fallbackSizes = rawSizes ? rawSizes.split(',').map(s => s.trim()).filter(Boolean) : ['S', 'M', 'L', 'XL'];
    openOptionOrSizePicker(itemData, fallbackSizes, {
      heading: 'Select Your Size',
      subtitle: 'Choose your size for',
      isSize: true
    });
    return;
  }

  addToCart(itemData);
}

// Add to Cart from collection & gift buttons (Robust document-level delegation)
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.btn-add-cart');
  if (!btn) return;
  e.preventDefault();
  e.stopPropagation();
  const card = btn.closest('.product-card, .gift-pick-card, .bundle-card');
  handleCardAddToCart(card, btn);
});

// Render Cart
function renderCart() {
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  document.querySelectorAll('#cart-counter, #header-cart-counter, .cart-counter, #mobile-cart-badge').forEach(el => {
    el.textContent = totalItems;
  });
  document.querySelectorAll('#mobile-cart-badge').forEach(el => {
    el.style.display = totalItems > 0 ? 'inline-flex' : 'none';
  });
  if (drawerItemsCount) drawerItemsCount.textContent = `(${totalItems} item${totalItems === 1 ? '' : 's'})`;

  if (!drawerItemsList) return;

  if (cart.length === 0) {
    if (drawerFooter) drawerFooter.style.display = 'none';
    const upsellEmpty = document.getElementById('cart-lube-upsell');
    if (upsellEmpty) { upsellEmpty.hidden = true; upsellEmpty.style.display = 'none'; }
    try { sessionStorage.removeItem('ttv_cart_upsell_dismissed'); } catch (_) {}
    drawerItemsList.innerHTML = `
      <div class="empty-cart-state">
        <div class="empty-glow-orbit">
          <div class="empty-icon-halo">
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M7 12C5.2 15 5.2 21 7 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.4" />
              <path d="M10 9C7.8 13 7.8 23 10 27" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.85" />
              <path d="M26 9C28.2 13 28.2 23 26 27" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.85" />
              <path d="M29 12C30.8 15 30.8 21 29 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.4" />
              <path d="M18 4.5C15.5 4.5 13.5 6.8 13.5 10V23C13.5 26.5 15.5 29.5 18 29.5C20.5 29.5 22.5 26.5 22.5 23V10C22.5 6.8 20.5 4.5 18 4.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
              <path d="M14.5 11C16.5 9.5 19.5 9.5 21.5 11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.6" />
              <circle cx="18" cy="19.5" r="1.8" fill="currentColor" />
              <line x1="15.5" y1="25.5" x2="20.5" y2="25.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.6" />
            </svg>
          </div>
        </div>

        <h3 class="empty-state-title">Nothing to buzz about.</h3>
        <p class="empty-state-sub">Let's give your cart some good vibrations.</p>

        <a href="/products.html" class="btn btn-black btn-lg empty-shop-cta" onclick="window.closeCartDrawer();">
          <span>Find Your Buzz &rarr;</span>
        </a>
        ${renderEmptyCartPicksHtml()}
      </div>
    `;
    if (meterFill) meterFill.style.width = '0%';
    if (shippingMeterText) shippingMeterText.textContent = `Add ₦${FREE_SHIPPING_THRESHOLD.toLocaleString()} for FREE Express Discreet Delivery`;
    if (cartSubtotal) cartSubtotal.textContent = '₦0';
    if (cartTotal) cartTotal.textContent = '₦0';
    if (cartTotalPeek) cartTotalPeek.textContent = '₦0';
    if (cartDiscountRow) cartDiscountRow.hidden = true;
    return;
  }

  if (drawerFooter) drawerFooter.style.display = 'block';

  // Populate Items (safe data attributes prevent quotes like 6" from breaking controls)
  const escCartAttr = (v) => String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const lookupCartCatalogProduct = (baseId) => {
    if (typeof PRODUCT_DATABASE !== 'undefined' && PRODUCT_DATABASE[baseId]) {
      return PRODUCT_DATABASE[baseId];
    }
    try {
      const localList = JSON.parse(localStorage.getItem('ttv_custom_products') || '[]');
      if (Array.isArray(localList)) {
        return localList.find((p) => p && p.id === baseId) || null;
      }
    } catch (_) {}
    return null;
  };

  drawerItemsList.innerHTML = cart.map((item) => {
    const key = escCartAttr(getCartItemKey(item));
    const varInfo = getCartItemVariantOptions(item, lookupCartCatalogProduct);
    const variantSwitcherHtml = (varInfo && varInfo.options.length > 1)
      ? `<div class="cart-item-variant-switcher" role="group" aria-label="${varInfo.isSize ? 'Change size' : 'Change option'}">
          ${varInfo.options.map((opt, oIdx) => {
            const isAct = opt.label === varInfo.activeLabel;
            return `<button type="button" class="cart-variant-chip${isAct ? ' is-active' : ''}" data-cart-action="switch-variant" data-cart-id="${key}" data-variant-idx="${oIdx}" aria-pressed="${isAct}">${escCartAttr(opt.label)}</button>`;
          }).join('')}
        </div>`
      : '';
    return `
    <div class="cart-item">
      <img src="${escCartAttr(item.img || '')}" alt="${escCartAttr(item.title || '')}" class="cart-item-img" />
      <div class="cart-item-details">
        <h4 class="cart-item-name">${escCartAttr(item.title || '')}</h4>
        <div class="cart-item-meta-row">
          <div class="cart-item-price">₦${(Number(item.price || 0) * Number(item.qty || 1)).toLocaleString()}</div>
          ${variantSwitcherHtml}
        </div>
        <div class="cart-item-ctrls">
          <div class="qty-stepper">
            <button type="button" class="qty-btn" data-cart-action="dec" data-cart-id="${key}" aria-label="Decrease quantity">-</button>
            <span class="qty-val">${Number(item.qty || 1)}</span>
            <button type="button" class="qty-btn" data-cart-action="inc" data-cart-id="${key}" aria-label="Increase quantity">+</button>
          </div>
          <button type="button" class="btn-remove-item" data-cart-action="remove" data-cart-id="${key}">Remove</button>
        </div>
      </div>
    </div>
  `;
  }).join('');

  // Calculations
  const rawSubtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const discountAmount = rawSubtotal * (discountPercent / 100);
  const finalTotal = Math.max(0, rawSubtotal - discountAmount);

  if (cartSubtotal) cartSubtotal.textContent = `₦${rawSubtotal.toLocaleString()}`;

  if (discountPercent > 0 && cartDiscountRow && cartDiscount) {
    cartDiscountRow.hidden = false;
    cartDiscount.textContent = `-₦${discountAmount.toLocaleString()}`;
  } else if (cartDiscountRow) {
    cartDiscountRow.hidden = true;
  }

  if (cartTotal) cartTotal.textContent = `₦${finalTotal.toLocaleString()}`;
  if (cartTotalPeek) cartTotalPeek.textContent = `₦${finalTotal.toLocaleString()}`;

  // Free shipping meter
  const progress = Math.min(100, (rawSubtotal / FREE_SHIPPING_THRESHOLD) * 100);
  if (meterFill) meterFill.style.width = `${progress}%`;

  if (shippingMeterText) {
    if (rawSubtotal >= FREE_SHIPPING_THRESHOLD) {
      shippingMeterText.innerHTML = `✓ You have unlocked <strong>FREE Express Discreet Shipping</strong>`;
    } else {
      const remaining = (FREE_SHIPPING_THRESHOLD - rawSubtotal).toLocaleString();
      shippingMeterText.innerHTML = `Add <strong>₦${remaining}</strong> for FREE Express Discreet Delivery`;
    }
  }

  // Smart Contextual Cart Pairings (scrolls below products, dismissable for the session)
  const upsellContainer = document.getElementById('cart-lube-upsell');
  if (upsellContainer) {
    let upsellDismissed = false;
    try { upsellDismissed = sessionStorage.getItem('ttv_cart_upsell_dismissed') === '1'; } catch (_) {}
    const rec = upsellDismissed ? null : getCartPairingRecommendation(cart, typeof PRODUCT_DATABASE !== 'undefined' ? PRODUCT_DATABASE : null);
    if (!rec || !Array.isArray(rec.items) || rec.items.length === 0) {
      upsellContainer.hidden = true;
      upsellContainer.style.display = 'none';
      upsellContainer.innerHTML = '';
      upsellContainer.dataset.groupId = '';
      upsellContainer.dataset.expanded = 'false';
    } else {
      const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const wasExpanded = upsellContainer.dataset.expanded === 'true';
      upsellContainer.dataset.groupId = rec.groupId;

      const renderRowHtml = (item, idx) => `
        <div class="cart-upsell-row">
          <img src="${esc(item.img)}" alt="${esc(item.displayTitle)}" class="cart-upsell-img" loading="lazy" />
          <div class="cart-upsell-info">
            <div class="cart-upsell-title">${rec.collapsible ? esc(item.displayTitle) : `Pair with ${esc(item.displayTitle)}`}</div>
            <div class="cart-upsell-price">₦${Number(item.price || 0).toLocaleString()} · ${esc(item.subtitle)}</div>
          </div>
          <button type="button" class="btn btn-black cart-upsell-btn" data-upsell-idx="${idx}" style="border-radius: 8px !important;">+ Add</button>
        </div>
      `;

      const browseLinkHtml = rec.browseHref
        ? `<a href="${esc(rec.browseHref)}" class="cart-upsell-browse">${esc(rec.browseLabel || 'Browse more')} &rarr;</a>`
        : '';
      const dismissBtnHtml = `<button type="button" class="btn-dismiss-upsell" aria-label="Dismiss suggestions" title="Hide suggestions">✕</button>`;

      if (rec.collapsible) {
        upsellContainer.dataset.expanded = wasExpanded ? 'true' : 'false';
        upsellContainer.innerHTML = `
          <div class="cart-upsell-group${wasExpanded ? ' is-open' : ''}">
            <div class="cart-upsell-head-row">
              <button type="button" class="cart-upsell-toggle" aria-expanded="${wasExpanded ? 'true' : 'false'}">
                <div class="cart-upsell-toggle-text">
                  <div class="cart-upsell-summary">${esc(rec.summaryTitle)}<span class="cart-upsell-count"> (${rec.items.length})</span></div>
                </div>
                <svg class="cart-upsell-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
              </button>
              ${dismissBtnHtml}
            </div>
            <div class="cart-upsell-panel"${wasExpanded ? '' : ' hidden'}>
              ${rec.items.map(renderRowHtml).join('')}
              ${browseLinkHtml}
            </div>
          </div>
        `;
        const toggleBtn = upsellContainer.querySelector('.cart-upsell-toggle');
        const panelEl = upsellContainer.querySelector('.cart-upsell-panel');
        const groupEl = upsellContainer.querySelector('.cart-upsell-group');
        if (toggleBtn && panelEl && groupEl) {
          toggleBtn.addEventListener('click', () => {
            const nextOpen = panelEl.hasAttribute('hidden');
            if (nextOpen) panelEl.removeAttribute('hidden');
            else panelEl.setAttribute('hidden', '');
            groupEl.classList.toggle('is-open', nextOpen);
            toggleBtn.setAttribute('aria-expanded', String(nextOpen));
            upsellContainer.dataset.expanded = String(nextOpen);
          });
        }
      } else {
        upsellContainer.dataset.expanded = 'false';
        upsellContainer.innerHTML = `
          <div class="cart-upsell-single">
            <div class="cart-upsell-top-bar"><span>Pairs well with this</span>${dismissBtnHtml}</div>
            ${renderRowHtml(rec.items[0], 0)}
            ${browseLinkHtml}
          </div>
        `;
      }

      const dismissBtn = upsellContainer.querySelector('.btn-dismiss-upsell');
      if (dismissBtn) {
        dismissBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          try { sessionStorage.setItem('ttv_cart_upsell_dismissed', '1'); } catch (_) {}
          upsellContainer.hidden = true;
          upsellContainer.style.display = 'none';
          upsellContainer.innerHTML = '';
        });
      }

      upsellContainer.querySelectorAll('.cart-upsell-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.upsellIdx);
          const chosen = rec.items[idx];
          if (!chosen) return;
          addToCart({
            id: chosen.id,
            cartId: chosen.cartId,
            title: chosen.title,
            price: chosen.price,
            img: chosen.img,
            finish: chosen.finish || '',
            category: chosen.category || 'toys'
          });
        });
      });

      upsellContainer.hidden = false;
      upsellContainer.style.display = 'block';
    }
  }
}

// Delegated handler for cart item controls (handles IDs containing quotes like 6" cleanly)
if (drawerItemsList) {
  drawerItemsList.addEventListener('click', (e) => {
    const pickBtn = e.target && e.target.closest ? e.target.closest('[data-empty-pick-idx]') : null;
    if (pickBtn) {
      e.preventDefault();
      e.stopPropagation();
      const idx = Number(pickBtn.dataset.emptyPickIdx);
      const chosen = EMPTY_CART_BESTSELLERS[idx];
      if (!chosen) return;
      addToCart({
        id: chosen.baseId || chosen.id,
        cartId: chosen.cartId,
        title: chosen.title,
        price: chosen.price,
        img: chosen.img,
        finish: chosen.finish || '',
        category: chosen.category || 'toys'
      });
      return;
    }

    const btn = e.target && e.target.closest ? e.target.closest('[data-cart-action]') : null;
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    const action = btn.dataset.cartAction;
    const id = btn.dataset.cartId || '';
    if (!id) return;
    if (action === 'remove') removeItem(id);
    else if (action === 'dec') updateItemQty(id, -1);
    else if (action === 'inc') updateItemQty(id, 1);
    else if (action === 'switch-variant') {
      const targetItem = cart.find((it) => getCartItemKey(it) === id);
      if (!targetItem) return;
      const lookupProd = (baseId) => {
        if (typeof PRODUCT_DATABASE !== 'undefined' && PRODUCT_DATABASE[baseId]) return PRODUCT_DATABASE[baseId];
        try {
          const localList = JSON.parse(localStorage.getItem('ttv_custom_products') || '[]');
          if (Array.isArray(localList)) return localList.find((p) => p && p.id === baseId) || null;
        } catch (_) {}
        return null;
      };
      const varInfo = getCartItemVariantOptions(targetItem, lookupProd);
      const optIdx = Number(btn.dataset.variantIdx);
      const chosenOpt = varInfo && varInfo.options ? varInfo.options[optIdx] : null;
      if (!chosenOpt) return;
      const switched = switchCartItemVariant(cart, id, chosenOpt, varInfo.isSize);
      if (switched.changed) {
        cart = switched.cart;
        saveCart();
        renderCart();
        showToast(`Updated to ${chosenOpt.label}`);
      }
    }
  });
}

// Global window helpers kept for backwards compatibility
window.cartUpdateQty = updateItemQty;
window.cartRemove = removeItem;
window.cartUndoRemove = undoLastRemovedCartItem;

// Promo Code (Disabled until active codes are created)
if (btnApplyPromo && promoInput) {
  promoInput.disabled = true;
  btnApplyPromo.disabled = true;
  btnApplyPromo.addEventListener('click', (e) => {
    e.preventDefault();
  });
}


// ================= 8. GUEST CHECKOUT & PAYMENT INTEGRATION (HOUSE OF NINA ARCHITECTURE) =================
// Online gateway credentials saved for future activation (e.g. Paystack / Gateway toggle)
const BUDPAY_PUBLIC_KEY = import.meta.env.VITE_BUDPAY_PUBLIC_KEY || '';
const STORE_BANK_NAME = import.meta.env.VITE_BANK_NAME || 'Moniepoint MFB';
const STORE_BANK_ACC = import.meta.env.VITE_BANK_ACCOUNT_NUMBER || '4585343326';
const STORE_BANK_OWNER = import.meta.env.VITE_BANK_ACCOUNT_NAME || 'Thetoysvirago';
const STORE_WHATSAPP = import.meta.env.VITE_STORE_WHATSAPP || '2348036514814';

const checkoutModal = document.getElementById('checkout-modal');
if (checkoutModal) checkoutModal.style.display = 'none';

const btnCheckout = document.getElementById('btn-checkout');
const btnCloseCheckout = document.getElementById('btn-close-checkout');
const checkoutForm = document.getElementById('checkout-form');
const checkoutSuccess = document.getElementById('checkout-success');
const coSubtotal = document.getElementById('co-subtotal');
const coTotal = document.getElementById('co-total');
const btnDoneOrder = document.getElementById('btn-done-order');
const btnSubmitOrder = document.getElementById('btn-submit-order');

const btnCopyBankAcc = document.getElementById('btn-copy-bank-acc');
const coActiveOrderRef = document.getElementById('co-active-order-ref');
const coNarrationHint = document.getElementById('co-narration-hint');
const btnCopyActiveRef = document.getElementById('btn-copy-active-ref');
const btnCopySuccessRef = document.getElementById('btn-copy-success-ref');
const coErrorState = document.getElementById('co-error-state');
const coErrorTitle = document.getElementById('co-error-title');
const coErrorMsg = document.getElementById('co-error-msg');
const btnCoErrorRetry = document.getElementById('btn-co-error-retry');

function showCheckoutError(title, msg) {
  if (!coErrorState) return;
  if (coErrorTitle) coErrorTitle.textContent = title || 'Hiccup detected';
  if (coErrorMsg) coErrorMsg.textContent = msg || 'Network connection dropped. Your bag is safe.';
  coErrorState.removeAttribute('hidden');
  coErrorState.style.display = 'flex';
}

function clearCheckoutError() {
  if (!coErrorState) return;
  coErrorState.setAttribute('hidden', '');
  coErrorState.style.display = 'none';
}

if (btnCoErrorRetry) {
  btnCoErrorRetry.addEventListener('click', () => {
    clearCheckoutError();
    if (btnSubmitOrder) btnSubmitOrder.click();
  });
}

// House of Nina Saved Address Elements
const addressChipsRow = document.getElementById('address-chips-row');
const selectedAddressCard = document.getElementById('selected-address-card');
const addressInputSection = document.getElementById('address-input-section');
const btnEditActiveAddress = document.getElementById('btn-edit-active-address');
const cardAddrName = document.getElementById('card-addr-name');
const cardAddrLabel = document.getElementById('card-addr-label');
const cardAddrText = document.getElementById('card-addr-text');
const cardAddrContact = document.getElementById('card-addr-contact');
const chkSaveAddress = document.getElementById('co-save-address-chk');

// Form inputs
const inputFirstName = document.getElementById('co-firstname');
const inputLastName = document.getElementById('co-lastname');
const inputEmail = document.getElementById('co-email');
const inputPhone = document.getElementById('co-phone');
const extraPhonesList = document.getElementById('co-extra-phones-list');
const btnAddExtraPhone = document.getElementById('btn-add-extra-phone');
const inputAddress = document.getElementById('co-address');

const MAX_EXTRA_CHECKOUT_PHONES = 2;

function getExtraPhoneInputs() {
  if (!extraPhonesList) return [];
  return Array.from(extraPhonesList.querySelectorAll('.co-extra-phone-input'));
}

function updateAddExtraPhoneVisibility() {
  if (!btnAddExtraPhone) return;
  const count = getExtraPhoneInputs().length;
  btnAddExtraPhone.style.display = count >= MAX_EXTRA_CHECKOUT_PHONES ? 'none' : 'inline-flex';
}

function addExtraPhoneInput(initialValue = '', shouldFocus = false) {
  if (!extraPhonesList) return null;
  if (getExtraPhoneInputs().length >= MAX_EXTRA_CHECKOUT_PHONES) return null;

  const row = document.createElement('div');
  row.className = 'co-extra-phone-row';
  row.innerHTML = `
    <input type="tel" class="input-field co-extra-phone-input" placeholder="Backup phone number (e.g. 0809 123 4567)" autocomplete="tel" />
    <button type="button" class="co-remove-phone-btn" aria-label="Remove backup phone number" title="Remove">&times;</button>
  `;
  const input = row.querySelector('.co-extra-phone-input');
  const removeBtn = row.querySelector('.co-remove-phone-btn');
  if (input) {
    input.value = String(initialValue || '').trim();
    input.addEventListener('input', () => {
      if (typeof saveCheckoutDraft === 'function') saveCheckoutDraft();
    });
  }
  if (removeBtn) {
    removeBtn.addEventListener('click', () => {
      row.remove();
      updateAddExtraPhoneVisibility();
      if (typeof saveCheckoutDraft === 'function') saveCheckoutDraft();
    });
  }
  extraPhonesList.appendChild(row);
  updateAddExtraPhoneVisibility();
  if (shouldFocus && input) input.focus();
  return input;
}

function setExtraPhoneValues(values = []) {
  if (!extraPhonesList) return;
  extraPhonesList.innerHTML = '';
  const list = Array.isArray(values)
    ? values.map((v) => String(v || '').trim()).filter(Boolean).slice(0, MAX_EXTRA_CHECKOUT_PHONES)
    : [];
  list.forEach((v) => addExtraPhoneInput(v, false));
  updateAddExtraPhoneVisibility();
}

function splitStoredPhones(rawPhone, storedExtras = []) {
  const parts = String(rawPhone || '')
    .split(/\s*(?:\/|,|;)\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  const primary = parts[0] || '';
  const combinedExtras = [
    ...parts.slice(1),
    ...(Array.isArray(storedExtras) ? storedExtras.map((p) => String(p || '').trim()).filter(Boolean) : [])
  ];
  const seen = new Set(primary ? [primary.replace(/\D+/g, '')] : []);
  const extras = [];
  for (const num of combinedExtras) {
    const key = num.replace(/\D+/g, '') || num;
    if (!seen.has(key)) {
      seen.add(key);
      extras.push(num);
    }
  }
  return { primary, extras: extras.slice(0, MAX_EXTRA_CHECKOUT_PHONES) };
}

function getCheckoutPhonesSummary() {
  const primaryPhone = (inputPhone?.value || '').trim();
  const extraInputs = getExtraPhoneInputs();
  const seen = new Set(primaryPhone ? [primaryPhone.replace(/\D+/g, '')] : []);
  const extraPhones = [];
  for (const el of extraInputs) {
    const val = (el.value || '').trim();
    if (!val) continue;
    const key = val.replace(/\D+/g, '') || val;
    if (!seen.has(key)) {
      seen.add(key);
      extraPhones.push(val);
    }
  }
  const allPhones = [primaryPhone, ...extraPhones].filter(Boolean);
  return {
    primaryPhone,
    extraPhones,
    allPhones,
    combinedPhone: allPhones.join(' / ')
  };
}

if (btnAddExtraPhone) {
  btnAddExtraPhone.addEventListener('click', () => {
    addExtraPhoneInput('', true);
  });
}
const inputCity = document.getElementById('co-city');
const inputNotes = document.getElementById('co-notes');

// Generate unique order reference for every single checkout session & order
function generateUniqueOrderRef() {
  const timeSlice = Date.now().toString().slice(-5);
  const rand = Math.floor(100 + Math.random() * 900);
  return `TTV-${timeSlice}${rand}`;
}

let currentCheckoutRef = generateUniqueOrderRef();

// Default initial saved address (starts empty for genuine customer entry)
const DEFAULT_SAVED_ADDRESSES = [];

function getSavedAddresses() {
  try {
    const raw = localStorage.getItem('ttv_saved_addresses');
    if (!raw) return DEFAULT_SAVED_ADDRESSES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_SAVED_ADDRESSES;
    const cleaned = parsed.filter(addr => {
      if (!addr || !addr.address) return false;
      return !addr.address.toLowerCase().includes('bourdillon');
    });
    cleaned.forEach(addr => {
      if (addr.phone && addr.phone.includes('800 000')) addr.phone = '+234 803 651 4814';
      if (!addr.email) addr.email = 'client@thetoysvirago.shop';
    });
    return cleaned;
  } catch (e) {
    return DEFAULT_SAVED_ADDRESSES;
  }
}

let savedAddresses = getSavedAddresses();
let selectedAddressId = savedAddresses[0]?.id || 'new';
let isEditingAddress = savedAddresses.length === 0;
let activeSaveLabel = 'Home';

// DELIVERY_ZONES and autoDetectDeliveryZoneFromAddress are imported from ./modules/zones.js
let currentDeliveryZoneId = null;
let currentDeliveryMethod = 'park'; // 'park' (fixed fee) or 'doorstep'
let isFreeDeliveryPromoActive = false; // Evaluated dynamically for first 5 launch orders
let hasCheckedFreeDelivery = false;
let userManuallySelectedZone = false;
let selectedPaymentMethod = 'bank'; // 'bank' or 'online'

// Check first 5 orders launch perk (discreetly without exposing order count to customer)
async function refreshLaunchFreeDeliveryEligibility() {
  try {
    const ordersRes = await getSupabaseOrders();
    const all = ordersRes?.data || [];
    const launchOrders = all.filter(o => {
      const d = new Date(o.created_at || Date.now());
      return d >= new Date('2026-10-31T00:00:00Z');
    });
    // First 5 orders receive 100% free delivery
    isFreeDeliveryPromoActive = launchOrders.length < 5;
  } catch (e) {
    isFreeDeliveryPromoActive = false;
  }
  hasCheckedFreeDelivery = true;
  updateCheckoutTotalsDisplay();
}

// Free delivery applies to qualifying pleasure products priced from ₦25,000 (including The Rose Sucker).
// Starter bundles alone do not qualify for free delivery;
// but if a bundle or order has a qualifying product priced >= ₦25,000, it qualifies!
function hasQualifyingFreeDeliveryProduct() {
  if (cart.length === 0) return false;
  // Must contain at least one non-bundle product priced >= ₦25,000 (e.g. The Rose Sucker at ₦25,000)
  return cart.some(item => {
    const id = (item.id || item.cartId || item.baseId || '').toLowerCase();
    const title = (item.title || '').toLowerCase();
    const isBundle = id.startsWith('bundle-') || title.includes('starter kit') || title.includes('seduction set') || title.includes('bundle');
    const isRose = id.includes('rose') || title.includes('rose');
    const unitPrice = parseFloat(item.price) || 0;
    return (!isBundle && unitPrice >= 25000) || isRose;
  });
}

function getCalculatedDeliveryFee() {
  if (!currentDeliveryZoneId || !DELIVERY_ZONES[currentDeliveryZoneId]) return 0;
  const zone = DELIVERY_ZONES[currentDeliveryZoneId];
  // Free delivery only applies if promo is active AND order contains a product over ₦25,000
  if (isFreeDeliveryPromoActive && hasQualifyingFreeDeliveryProduct()) return 0;
  if (zone.type === 'lagos') {
    return zone.fee;
  } else if (currentDeliveryMethod === 'office' && zone.officeAvailable !== false && Number(zone.officeFee) > 0) {
    return zone.officeFee;
  } else if (currentDeliveryMethod === 'doorstep') {
    return zone.doorstepFee;
  } else {
    return zone.parkFee;
  }
}

// Helper to calculate current cart totals (including dynamic delivery fee)
function getCheckoutCartTotals() {
  const rawSubtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const discountAmount = rawSubtotal * (discountPercent / 100);
  const deliveryFee = getCalculatedDeliveryFee();
  const finalTotal = Math.max(0, rawSubtotal - discountAmount) + deliveryFee;
  return { rawSubtotal, discountAmount, deliveryFee, finalTotal };
}

// Update Checkout Summary & Total Display
function updateCheckoutTotalsDisplay() {
  const { rawSubtotal, deliveryFee, finalTotal } = getCheckoutCartTotals();
  const zone = currentDeliveryZoneId ? DELIVERY_ZONES[currentDeliveryZoneId] : null;

  if (coSubtotal) coSubtotal.textContent = `₦${rawSubtotal.toLocaleString()}`;

  const coDeliveryFeeEl = document.getElementById('co-delivery-fee');
  const coFreeBanner = document.getElementById('co-free-delivery-banner');
  const coExpressNote = document.getElementById('co-express-quote-note');
  const coInterstateOptions = document.getElementById('co-interstate-options');
  const parkFeeLabel = document.getElementById('park-fee-label');
  const doorstepFeeLabel = document.getElementById('doorstep-fee-label');
  const badge = document.getElementById('co-zone-auto-badge');

  const isEligibleForFree = isFreeDeliveryPromoActive && hasQualifyingFreeDeliveryProduct();
  const isExpressTbd = Boolean(zone && zone.type === 'express' && (zone.priceTbd || Number(zone.fee) <= 0));
  if (coExpressNote) coExpressNote.style.display = isExpressTbd ? 'block' : 'none';

  if (!zone) {
    if (coDeliveryFeeEl) coDeliveryFeeEl.textContent = 'Calculated after address';
    if (coFreeBanner) coFreeBanner.style.display = 'none';
    if (coInterstateOptions) coInterstateOptions.style.display = 'none';
    if (badge && !userManuallySelectedZone) badge.style.display = 'none';
  } else if (isExpressTbd) {
    if (coDeliveryFeeEl) coDeliveryFeeEl.textContent = 'Communicated via WhatsApp';
    if (coFreeBanner) coFreeBanner.style.display = 'none';
  } else if (isEligibleForFree) {
    if (coDeliveryFeeEl) coDeliveryFeeEl.innerHTML = `<span class="green-txt">Free</span>`;
    if (coFreeBanner) coFreeBanner.style.display = 'block';
  } else {
    if (coDeliveryFeeEl) coDeliveryFeeEl.textContent = `₦${deliveryFee.toLocaleString()}`;
    if (coFreeBanner) coFreeBanner.style.display = 'none';
  }

  // Handle Interstate UI (Park Pickup vs Office Pickup vs Doorstep)
  if (zone && zone.type === 'interstate') {
    const canOffice = zone.officeAvailable !== false && Number(zone.officeFee) > 0;
    if (!canOffice && currentDeliveryMethod === 'office') {
      currentDeliveryMethod = 'park';
    }
    if (coInterstateOptions) {
      coInterstateOptions.style.display = 'grid';
      coInterstateOptions.style.gridTemplateColumns = '1fr';
    }
    const officeFeeLabel = document.getElementById('office-fee-label');
    if (parkFeeLabel && Number(zone.parkFee) > 0) parkFeeLabel.textContent = `from ₦${zone.parkFee.toLocaleString()}`;
    if (officeFeeLabel && canOffice) officeFeeLabel.textContent = `from ₦${zone.officeFee.toLocaleString()}`;
    if (doorstepFeeLabel) doorstepFeeLabel.textContent = `from ₦${zone.doorstepFee.toLocaleString()}`;

    const optPark = document.getElementById('opt-park-delivery');
    const optOffice = document.getElementById('opt-office-delivery');
    const optDoor = document.getElementById('opt-doorstep-delivery');
    if (optPark) optPark.style.display = Number(zone.parkFee) > 0 ? 'flex' : 'none';
    if (optOffice) optOffice.style.display = canOffice ? 'flex' : 'none';
    if (optPark) optPark.classList.toggle('active', currentDeliveryMethod === 'park');
    if (optOffice) optOffice.classList.toggle('active', canOffice && currentDeliveryMethod === 'office');
    if (optDoor) optDoor.classList.toggle('active', currentDeliveryMethod === 'doorstep');
  } else {
    if (coInterstateOptions) coInterstateOptions.style.display = 'none';
  }

  if (coTotal) coTotal.textContent = `₦${finalTotal.toLocaleString()}`;
  updateCheckoutAbujaGuardrail();
  renderCheckoutItemsPreview();
  updateCheckoutSubmitButton();
}

const ABUJA_EXCLUSIVE_ITEM_IDS = new Set([
  'twist-nipple-suckers', 'silicone-bone-gag', 'fantasy-tentacle-dildo',
  'naughty-wooden-blocks', 'kailin-fruitastic-lube', 'interchangeable-vault-4in1',
  'two-fingers-thrusting-vibe', 'neon-pink-remote-dildo', 'strap-on-harness-briefs',
  'siren-app', 'fragrant-massage-oil', 'boss-man-tonic', 'rhino-choco-vip',
  'hygiene-anal-douche', 'triple-threat-remote-rabbit', 'jump-o-curved-vibe'
]);

function isAbujaExclusiveCartItem(item) {
  const rawId = String(item?.baseId || item?.id || '').split('__')[0].toLowerCase();
  if (ABUJA_EXCLUSIVE_ITEM_IDS.has(rawId)) return true;
  if (item?.region === 'abuja' || item?.isAbuja === true || item?.is_abuja === true) return true;
  const dbEntry = (typeof PRODUCT_DATABASE !== 'undefined' && PRODUCT_DATABASE[rawId]) || null;
  if (dbEntry && (dbEntry.region === 'abuja' || dbEntry.isAbuja === true || /abuja/i.test(dbEntry.badge || ''))) return true;
  return /abuja/i.test(`${item?.badge || ''} ${item?.title || ''}`);
}

function updateCheckoutAbujaGuardrail() {
  const box = document.getElementById('co-abuja-guardrail');
  if (!box) return;
  const abujaItems = cart.filter(isAbujaExclusiveCartItem);
  if (abujaItems.length === 0) {
    box.setAttribute('hidden', '');
    box.style.display = 'none';
    box.innerHTML = '';
    return;
  }
  const hasNonAbujaItems = cart.some((item) => !isAbujaExclusiveCartItem(item));
  const isAbujaZone = currentDeliveryZoneId === 'abuja_central' || currentDeliveryZoneId === 'abuja_outer';
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const names = abujaItems.map((i) => esc((i.title || '').replace(/\s*\([^)]*\)$/, '').trim())).filter(Boolean);
  const labelNames = names.slice(0, 2).join(', ') + (names.length > 2 ? ` +${names.length - 2} more` : '');

  box.classList.remove('is-info', 'is-warn');
  if (hasNonAbujaItems) {
    box.classList.add('is-warn');
    box.innerHTML = `<strong>Abuja + Lagos items in your bag:</strong> ${labelNames} dispatch from Abuja while your other items ship from Lagos. They may arrive in separate parcels or require combined shipping confirmation on WhatsApp.`;
  } else if (currentDeliveryZoneId && !isAbujaZone) {
    box.classList.add('is-warn');
    box.innerHTML = `<strong>Abuja Exclusive notice:</strong> ${labelNames} ship exclusively from Abuja. For delivery outside Abuja, please confirm inter-city shipping with us on WhatsApp before payment.`;
  } else {
    box.classList.add('is-info');
    box.innerHTML = `<strong>Abuja Exclusive dispatch:</strong> ${labelNames} ship directly within Abuja (same or next business day).`;
  }
  box.removeAttribute('hidden');
  box.style.display = 'block';
}

// Handle Auto-detection on typing address or city
function onAddressOrCityInput() {
  if (userManuallySelectedZone) return;
  const addrVal = inputAddress?.value || '';
  const cityVal = inputCity?.value || '';
  const detected = autoDetectDeliveryZoneFromAddress(addrVal, cityVal);
  if (detected) {
    if (detected !== currentDeliveryZoneId) {
      currentDeliveryZoneId = detected;
      const selectEl = document.getElementById('co-delivery-zone-select');
      if (selectEl) selectEl.value = detected;
      const badge = document.getElementById('co-zone-auto-badge');
      if (badge) {
        badge.style.display = 'inline-block';
        badge.textContent = '📍 Auto-detected';
      }
      const zone = DELIVERY_ZONES[currentDeliveryZoneId];
      if (zone && zone.type === 'interstate') {
        currentDeliveryMethod = 'park';
      }
      updateCheckoutTotalsDisplay();
    }
  } else if (!currentDeliveryZoneId) {
    const badge = document.getElementById('co-zone-auto-badge');
    if (badge) badge.style.display = 'none';
    const selectEl = document.getElementById('co-delivery-zone-select');
    if (selectEl && selectEl.value !== '') selectEl.value = '';
    updateCheckoutTotalsDisplay();
  }
}

// Wire Delivery Zone UI Listeners
let deliveryZoneSelectInst = null;

function syncCustomShippingZonesToCheckout(zones = []) {
  const list = Array.isArray(zones) ? zones : [];
  registerCustomDeliveryZones(list);
  try { localStorage.setItem('ttv_custom_shipping_zones', JSON.stringify(list)); } catch (_) {}

  const selectEl = document.getElementById('co-delivery-zone-select');
  if (!selectEl) return;
  selectEl.querySelectorAll('option[data-custom-zone="true"]').forEach(el => el.remove());

  const lagosGroup = selectEl.querySelector('optgroup[label="Lagos"]');
  const interstateGroup = selectEl.querySelector('optgroup[label="Interstate"]');
  const expressGroup = selectEl.querySelector('optgroup[label="Express Delivery"]');

  list.forEach((zone) => {
    if (!zone || !zone.id || !zone.name) return;
    const opt = document.createElement('option');
    opt.value = zone.id;
    opt.dataset.customZone = 'true';
    const fee = Math.max(0, Number(zone.fee) || 0);
    if (zone.type === 'express') {
      opt.dataset.type = 'express';
      opt.dataset.fee = String(fee);
      if (fee > 0) {
        opt.textContent = `⚡ ${zone.name} - ₦${fee.toLocaleString()}`;
      } else {
        opt.dataset.tbd = 'true';
        opt.textContent = `⚡ ${zone.name} - Price will be communicated via WhatsApp`;
      }
      if (expressGroup) expressGroup.appendChild(opt);
      else selectEl.appendChild(opt);
    } else if (zone.type === 'interstate') {
      const door = Math.max(fee, Number(zone.doorstepFee) || fee);
      opt.dataset.type = 'interstate';
      opt.dataset.park = String(fee);
      opt.dataset.door = String(door);
      opt.textContent = `${zone.name} - from ₦${fee.toLocaleString()}`;
      if (interstateGroup) interstateGroup.appendChild(opt);
      else selectEl.appendChild(opt);
    } else {
      opt.dataset.type = 'lagos';
      opt.dataset.fee = String(fee);
      opt.textContent = `${zone.name} - ₦${fee.toLocaleString()}`;
      if (lagosGroup) lagosGroup.appendChild(opt);
      else selectEl.appendChild(opt);
    }
    const expressFee = Math.max(0, Number(zone.expressFee) || 0);
    if (zone.type !== 'express' && expressFee > 0) {
      const expOpt = document.createElement('option');
      expOpt.value = `${zone.id}_express`;
      expOpt.dataset.customZone = 'true';
      expOpt.dataset.type = 'express';
      expOpt.dataset.fee = String(expressFee);
      expOpt.textContent = `⚡ ${zone.name} (Express) - ₦${expressFee.toLocaleString()}`;
      if (expressGroup) expressGroup.appendChild(expOpt);
      else selectEl.appendChild(expOpt);
    }
  });

  if (deliveryZoneSelectInst) {
    deliveryZoneSelectInst.rebuildOptions();
    deliveryZoneSelectInst.syncUI();
  }
}

function setupDeliveryZoneListeners() {
  document.querySelectorAll('select:not([size])').forEach((el) => {
    const inst = enhanceCustomSelect(el);
    if (el.id === 'co-delivery-zone-select' && inst) {
      deliveryZoneSelectInst = inst;
    }
  });
  try {
    const cachedZones = JSON.parse(localStorage.getItem('ttv_custom_shipping_zones') || '[]');
    if (Array.isArray(cachedZones) && cachedZones.length > 0) {
      syncCustomShippingZonesToCheckout(cachedZones);
    }
  } catch (_) {}
  getCustomShippingZones()
    .then((cloudZones) => {
      if (Array.isArray(cloudZones)) {
        syncCustomShippingZonesToCheckout(cloudZones);
      }
    })
    .catch(() => {});
  const selectEl = document.getElementById('co-delivery-zone-select');
  if (selectEl) {
    selectEl.addEventListener('change', (e) => {
      currentDeliveryZoneId = e.target.value;
      userManuallySelectedZone = true;
      const badge = document.getElementById('co-zone-auto-badge');
      if (badge) {
        badge.style.display = 'inline-block';
        badge.textContent = 'Selected';
      }
      const zone = DELIVERY_ZONES[currentDeliveryZoneId];
      if (zone && zone.type === 'interstate') {
        currentDeliveryMethod = 'park';
      }
      updateCheckoutTotalsDisplay();
    });
  }

  const optPark = document.getElementById('opt-park-delivery');
  const optOffice = document.getElementById('opt-office-delivery');
  const optDoor = document.getElementById('opt-doorstep-delivery');

  if (optPark) {
    optPark.addEventListener('click', () => {
      currentDeliveryMethod = 'park';
      updateCheckoutTotalsDisplay();
    });
  }
  if (optOffice) {
    optOffice.addEventListener('click', () => {
      currentDeliveryMethod = 'office';
      updateCheckoutTotalsDisplay();
    });
  }
  if (optDoor) {
    optDoor.addEventListener('click', () => {
      currentDeliveryMethod = 'doorstep';
      updateCheckoutTotalsDisplay();
    });
  }

  if (inputAddress) {
    inputAddress.addEventListener('input', onAddressOrCityInput);
  }
  if (inputCity) {
    inputCity.addEventListener('input', onAddressOrCityInput);
  }
}

// Render and toggle Checkout Items Preview Accordion
function renderCheckoutItemsPreview() {
  const titleEl = document.getElementById('co-items-toggle-title');
  const dropdown = document.getElementById('co-items-dropdown');
  if (!dropdown || !titleEl) return;

  const totalItemsCount = cart.reduce((acc, it) => acc + (it.qty || 1), 0);
  titleEl.textContent = `Review Items in Bag (${totalItemsCount})`;

  if (cart.length === 0) {
    dropdown.innerHTML = '<div style="font-size: 11px; color: var(--ink-3); text-align: center; padding: 6px;">Your bag is empty</div>';
    return;
  }

  dropdown.innerHTML = cart.map(item => {
    const rawVariant = (item.size || item.finish || item.variant || '').trim();
    let metaLabel = '';
    if (rawVariant && rawVariant.toLowerCase() !== 'standard') {
      const cleanVal = rawVariant.replace(/^Size\s+/i, '').trim();
      const isLingerie = (item.category || '').toLowerCase().includes('lingerie') ||
                         (item.title || '').toLowerCase().includes('lingerie') ||
                         (item.title || '').toLowerCase().includes('teddy') ||
                         (item.title || '').toLowerCase().includes('chemise') ||
                         (item.title || '').toLowerCase().includes('bodysuit') ||
                         (item.title || '').toLowerCase().includes('corset') ||
                         (item.title || '').toLowerCase().includes('pasties') ||
                         (item.title || '').toLowerCase().includes('robe') ||
                         (item.title || '').toLowerCase().includes('set');
      const isSize = isLingerie || /^(s|m|l|xl|xxl|2xl|3xl|4xl|xs|one\s*size|free\s*size|small|medium|large)$/i.test(cleanVal) || /^size\s+/i.test(rawVariant);
      metaLabel = isSize ? `Size: ${cleanVal}` : (item.color ? `Color: ${item.color}` : `Option: ${cleanVal}`);
    }

    return `
      <div class="co-preview-item">
        <img src="${item.img || '/assets/category-toys.webp'}" alt="${item.title || 'Item'}" class="co-preview-thumb" />
        <div class="co-preview-info">
          <div class="co-preview-title">${item.title || 'Product'}</div>
          <div class="co-preview-meta">
            ${metaLabel ? `<span>${metaLabel}</span> · ` : ''}Qty: ${item.qty || 1}
          </div>
        </div>
        <div class="co-preview-price">₦${(Number(item.price || 0) * Number(item.qty || 1)).toLocaleString()}</div>
      </div>
    `;
  }).join('');
}

const btnToggleCoItems = document.getElementById('btn-toggle-co-items');
const coItemsDropdown = document.getElementById('co-items-dropdown');
if (btnToggleCoItems && coItemsDropdown) {
  btnToggleCoItems.addEventListener('click', () => {
    const isExpanded = btnToggleCoItems.getAttribute('aria-expanded') === 'true';
    btnToggleCoItems.setAttribute('aria-expanded', !isExpanded);
    coItemsDropdown.style.display = isExpanded ? 'none' : 'flex';
  });
}

// Update Submit Button CTA text cleanly
function updateCheckoutSubmitButton() {
  if (!btnSubmitOrder) return;
  const { finalTotal } = getCheckoutCartTotals();
  const formatted = `₦${finalTotal.toLocaleString()}`;
  btnSubmitOrder.innerHTML = `<span>Place Order (${formatted})</span>`;
}

// Update the visible Order Reference in the bank box
function refreshActiveOrderRef() {
  currentCheckoutRef = generateUniqueOrderRef();
  if (coActiveOrderRef) coActiveOrderRef.textContent = currentCheckoutRef;
  if (coNarrationHint) coNarrationHint.textContent = currentCheckoutRef;
}

// Render House of Nina Address Chips & Selected Card
function renderAddressBook() {
  if (!addressChipsRow) return;
  addressChipsRow.innerHTML = '';

  savedAddresses.forEach((addr) => {
    const isSelected = selectedAddressId === addr.id && !isEditingAddress;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `addr-chip ${isSelected ? 'active' : ''}`;
    btn.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>
      <span>${addr.label}</span>
      ${isSelected ? '<span class="chip-check">✓</span>' : ''}
    `;
    btn.addEventListener('click', () => {
      selectedAddressId = addr.id;
      isEditingAddress = false;
      syncFormWithAddress(addr);
      renderAddressBook();
    });
    addressChipsRow.appendChild(btn);
  });

  // "+ Add Address" Chip
  const isAddingNew = selectedAddressId === 'new';
  const addBtn = document.createElement('button');
  addBtn.type = 'button';
  addBtn.className = `addr-chip chip-add ${isAddingNew ? 'active' : ''}`;
  addBtn.innerHTML = '<span>+ Add Address</span>';
  addBtn.addEventListener('click', () => {
    selectedAddressId = 'new';
    isEditingAddress = true;
    clearAddressInputs();
    renderAddressBook();
  });
  addressChipsRow.appendChild(addBtn);

  // Update card or inputs visibility
  const currentAddr = savedAddresses.find(a => a.id === selectedAddressId);
  if (currentAddr && !isEditingAddress) {
    if (selectedAddressCard) selectedAddressCard.style.display = 'flex';
    if (addressInputSection) addressInputSection.style.display = 'none';

    if (cardAddrName) cardAddrName.textContent = `${currentAddr.firstName} ${currentAddr.lastName}`;
    if (cardAddrLabel) cardAddrLabel.textContent = currentAddr.label;
    if (cardAddrText) cardAddrText.textContent = `${currentAddr.address}, ${currentAddr.city}${currentAddr.notes ? ' (' + currentAddr.notes + ')' : ''}`;
    const addrPhones = splitStoredPhones(currentAddr.phone, currentAddr.extraPhones);
    const displayPhones = [addrPhones.primary, ...addrPhones.extras].filter(Boolean).join(' / ');
    if (cardAddrContact) cardAddrContact.textContent = `Tel: ${displayPhones}${currentAddr.email ? ' · ' + currentAddr.email : ''}`;
  } else {
    if (selectedAddressCard) selectedAddressCard.style.display = 'none';
    if (addressInputSection) addressInputSection.style.display = 'flex';
  }
}

function syncFormWithAddress(addr) {
  if (inputFirstName) inputFirstName.value = addr.firstName || '';
  if (inputLastName) inputLastName.value = addr.lastName || '';
  if (inputEmail) inputEmail.value = addr.email || '';
  const addrPhones = splitStoredPhones(addr.phone, addr.extraPhones);
  if (inputPhone) inputPhone.value = addrPhones.primary || '';
  setExtraPhoneValues(addrPhones.extras);
  if (inputAddress) inputAddress.value = addr.address || '';
  if (inputCity) inputCity.value = addr.city || '';
  if (inputNotes) inputNotes.value = addr.notes || '';
  activeSaveLabel = addr.label || 'Home';
  updateLabelPills(activeSaveLabel);

  if (!userManuallySelectedZone) {
    const detected = autoDetectDeliveryZoneFromAddress(addr.address, addr.city);
    if (detected) {
      currentDeliveryZoneId = detected;
      const selectEl = document.getElementById('co-delivery-zone-select');
      if (selectEl) selectEl.value = detected;
      const badge = document.getElementById('co-zone-auto-badge');
      if (badge) {
        badge.style.display = 'inline-block';
        badge.textContent = '📍 Auto-detected';
      }
      const zone = DELIVERY_ZONES[currentDeliveryZoneId];
      if (zone && zone.type === 'interstate') {
        currentDeliveryMethod = 'park';
      }
    }
  }
  updateCheckoutTotalsDisplay();
}

function clearAddressInputs() {
  if (inputFirstName) inputFirstName.value = '';
  if (inputLastName) inputLastName.value = '';
  if (inputEmail) inputEmail.value = '';
  if (inputPhone) inputPhone.value = '';
  setExtraPhoneValues([]);
  if (inputAddress) inputAddress.value = '';
  if (inputCity) inputCity.value = '';
  if (inputNotes) inputNotes.value = '';
  activeSaveLabel = 'Home';
  updateLabelPills('Home');
  userManuallySelectedZone = false;
  currentDeliveryZoneId = null;
  const selectEl = document.getElementById('co-delivery-zone-select');
  if (selectEl) selectEl.value = '';
  const badge = document.getElementById('co-zone-auto-badge');
  if (badge) badge.style.display = 'none';
  updateCheckoutTotalsDisplay();
}

function updateLabelPills(label) {
  document.querySelectorAll('.label-pill-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.label === label);
  });
}

// Edit active address button listener
if (btnEditActiveAddress) {
  btnEditActiveAddress.addEventListener('click', () => {
    isEditingAddress = true;
    const currentAddr = savedAddresses.find(a => a.id === selectedAddressId);
    if (currentAddr) syncFormWithAddress(currentAddr);
    renderAddressBook();
    if (inputAddress) inputAddress.focus();
  });
}

// Save as label chips listeners (Home, Work, Gift)
document.addEventListener('click', (e) => {
  const pill = e.target.closest('.label-pill-btn');
  if (pill) {
    activeSaveLabel = pill.dataset.label;
    updateLabelPills(activeSaveLabel);
  }
});

// Checkout draft autosave in sessionStorage
function saveCheckoutDraft() {
  try {
    const draft = {
      firstName: inputFirstName?.value || '',
      lastName: inputLastName?.value || '',
      email: inputEmail?.value || '',
      phone: inputPhone?.value || '',
      extraPhones: getExtraPhoneInputs().map((el) => (el.value || '').trim()).filter(Boolean),
      address: inputAddress?.value || '',
      city: inputCity?.value || '',
      notes: inputNotes?.value || ''
    };
    sessionStorage.setItem('ttv_checkout_draft', JSON.stringify(draft));
  } catch (e) {}
}

function restoreCheckoutDraft() {
  try {
    const raw = sessionStorage.getItem('ttv_checkout_draft');
    if (!raw) return;
    const draft = JSON.parse(raw);
    if (inputFirstName && !inputFirstName.value) inputFirstName.value = draft.firstName || '';
    if (inputLastName && !inputLastName.value) inputLastName.value = draft.lastName || '';
    if (inputEmail && !inputEmail.value) inputEmail.value = draft.email || '';
    if (inputPhone && !inputPhone.value) inputPhone.value = draft.phone || '';
    if (Array.isArray(draft.extraPhones) && draft.extraPhones.length > 0 && getExtraPhoneInputs().length === 0) {
      setExtraPhoneValues(draft.extraPhones);
    }
    if (inputAddress && !inputAddress.value) inputAddress.value = draft.address || '';
    if (inputCity && !inputCity.value) {
      inputCity.value = draft.city || '';
    }
    if (inputNotes && !inputNotes.value) inputNotes.value = draft.notes || '';
  } catch (e) {}
}

[inputFirstName, inputLastName, inputEmail, inputPhone, inputAddress, inputCity, inputNotes].forEach(el => {
  if (el) el.addEventListener('input', saveCheckoutDraft);
});

// Copy Bank Account Number listener
if (btnCopyBankAcc) {
  btnCopyBankAcc.addEventListener('click', async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(STORE_BANK_ACC);
      } else {
        const temp = document.createElement('input');
        temp.value = STORE_BANK_ACC;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      btnCopyBankAcc.textContent = 'Copied!';
      showToast(`Account number copied: ${STORE_BANK_ACC} (Moniepoint MFB)`);
      setTimeout(() => { btnCopyBankAcc.textContent = 'Copy'; }, 2500);
    } catch (err) {
      showToast(`Account number: ${STORE_BANK_ACC}`);
    }
  });
}

// Copy Active Order Reference listener (before payment)
if (btnCopyActiveRef) {
  btnCopyActiveRef.addEventListener('click', async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(currentCheckoutRef);
      } else {
        const temp = document.createElement('input');
        temp.value = currentCheckoutRef;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      btnCopyActiveRef.textContent = 'Copied!';
      showToast(`Order Reference copied: ${currentCheckoutRef}`);
      setTimeout(() => { btnCopyActiveRef.textContent = 'Copy Ref'; }, 2500);
    } catch (err) {
      showToast(`Order Ref: ${currentCheckoutRef}`);
    }
  });
}

// Copy Order Reference listener on Success screen
if (btnCopySuccessRef) {
  btnCopySuccessRef.addEventListener('click', async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(currentCheckoutRef);
      } else {
        const temp = document.createElement('input');
        temp.value = currentCheckoutRef;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      btnCopySuccessRef.textContent = 'Copied!';
      showToast('Order ref copied');
      setTimeout(() => { btnCopySuccessRef.textContent = 'Copy Ref'; }, 2500);
    } catch (err) {
      showToast(`Order Ref: ${currentCheckoutRef}`);
    }
  });
}

// Copy Bank Account listener on Success screen
const btnCopySuccessAcc = document.getElementById('btn-copy-success-acc');
if (btnCopySuccessAcc) {
  btnCopySuccessAcc.addEventListener('click', async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(STORE_BANK_ACC);
      } else {
        const temp = document.createElement('input');
        temp.value = STORE_BANK_ACC;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      btnCopySuccessAcc.textContent = 'Copied!';
      showToast('Account copied');
      setTimeout(() => { btnCopySuccessAcc.textContent = 'Copy'; }, 2500);
    } catch (err) {
      showToast(`Account number: ${STORE_BANK_ACC}`);
    }
  });
}

// Helper: out-of-stock cards show ONLY the clean Notify Me action (no Unavailable button)
function ensureCardWaitlistLink(card, available) {
  if (!card) return;
  const body = card.querySelector('.product-body');
  if (!body) return;
  const addBtn = body.querySelector('.btn-add-cart');
  let linkBtn = body.querySelector('.btn-card-waitlist');
  if (available) {
    if (linkBtn) linkBtn.remove();
    if (addBtn) {
      addBtn.removeAttribute('hidden');
      addBtn.style.display = '';
      addBtn.disabled = false;
      addBtn.classList.remove('btn-unavailable');
      addBtn.style.opacity = '';
      addBtn.style.cursor = '';
      addBtn.style.pointerEvents = '';
    }
    return;
  }
  if (addBtn) {
    addBtn.setAttribute('hidden', '');
    addBtn.style.display = 'none';
  }
  if (!linkBtn) {
    linkBtn = document.createElement('button');
    linkBtn.type = 'button';
    linkBtn.className = 'btn-card-waitlist';
    linkBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg><span>Notify me<span class="waitlist-long-suffix"> when back in stock</span></span>';
    body.appendChild(linkBtn);
  }
  if (linkBtn.dataset.waitlistBound !== '1') {
    linkBtn.dataset.waitlistBound = '1';
    linkBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const prodId = card.dataset.id || card.querySelector('.btn-quick-view')?.dataset.product;
      if (prodId && typeof openQuickviewForProduct === 'function') {
        openQuickviewForProduct(prodId, card);
        setTimeout(() => {
          const restockName = document.getElementById('qv-restock-name');
          const restockWrap = document.getElementById('qv-restock-wrap');
          if (restockWrap) restockWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (restockName) restockName.focus();
        }, 180);
      }
    });
  }
}

document.querySelectorAll('.product-card').forEach((card) => {
  const isOut = card.dataset.inStock === 'false' || Boolean(card.querySelector('.btn-unavailable, .btn-card-waitlist'));
  if (isOut) ensureCardWaitlistLink(card, false);
});

// Populate Bank UI elements
const storeBankNameEl = document.getElementById('store-bank-name');
const storeBankAccEl = document.getElementById('store-bank-acc');
const storeBankOwnerEl = document.getElementById('store-bank-owner');
if (storeBankNameEl) storeBankNameEl.textContent = STORE_BANK_NAME;
if (storeBankAccEl) storeBankAccEl.textContent = STORE_BANK_ACC;
if (storeBankOwnerEl) storeBankOwnerEl.textContent = STORE_BANK_OWNER;

// 2-Phase Progressive Checkout Stepper
let currentCheckoutStep = 1;

function highlightInvalidCheckoutField(el) {
  if (!el) return;
  el.classList.add('co-input-invalid');
  el.addEventListener('input', () => el.classList.remove('co-input-invalid'), { once: true });
}

function isValidCheckoutPhone(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D+/g, '');
  if (digits.startsWith('0')) return digits.length === 11;
  if (digits.startsWith('234')) return digits.length === 13;
  return digits.length >= 10 && digits.length <= 15;
}

function validateCheckoutStep1() {
  const fields = [
    { el: inputFirstName, label: 'First Name' },
    { el: inputLastName, label: 'Last Name' },
    { el: inputEmail, label: 'Email address' },
    { el: inputPhone, label: 'Phone number' },
    { el: inputAddress, label: 'Street address' },
    { el: inputCity, label: 'City / Area' }
  ];
  for (const f of fields) {
    if (!f.el || !f.el.value.trim()) {
      // Ensure address inputs are visible if user had a collapsed saved card
      const addrSection = document.getElementById('address-input-section');
      const selectedCard = document.getElementById('selected-address-card');
      if (addrSection) addrSection.style.display = 'flex';
      if (selectedCard) selectedCard.style.display = 'none';
      highlightInvalidCheckoutField(f.el);
      showToast(`Please enter your ${f.label.toLowerCase()}.`);
      if (f.el) f.el.focus();
      return false;
    }
  }
  if (inputEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inputEmail.value.trim())) {
    highlightInvalidCheckoutField(inputEmail);
    showToast('Please enter a valid email address.');
    inputEmail.focus();
    return false;
  }
  if (!isValidCheckoutPhone(inputPhone?.value)) {
    const addrSection = document.getElementById('address-input-section');
    const selectedCard = document.getElementById('selected-address-card');
    if (addrSection) addrSection.style.display = 'flex';
    if (selectedCard) selectedCard.style.display = 'none';
    highlightInvalidCheckoutField(inputPhone);
    showToast('Please enter a complete phone number (e.g. 11 digits like 0803 123 4567).');
    if (inputPhone) inputPhone.focus();
    return false;
  }
  for (const extraEl of getExtraPhoneInputs()) {
    const val = (extraEl.value || '').trim();
    if (val && !isValidCheckoutPhone(val)) {
      const addrSection = document.getElementById('address-input-section');
      const selectedCard = document.getElementById('selected-address-card');
      if (addrSection) addrSection.style.display = 'flex';
      if (selectedCard) selectedCard.style.display = 'none';
      highlightInvalidCheckoutField(extraEl);
      showToast('Please enter a complete backup phone number (e.g. 11 digits like 0809 123 4567).');
      extraEl.focus();
      return false;
    }
  }
  if (!currentDeliveryZoneId || !DELIVERY_ZONES[currentDeliveryZoneId]) {
    showToast('Please select your delivery zone to continue.');
    const selectEl = document.getElementById('co-delivery-zone-select');
    if (selectEl) selectEl.focus();
    return false;
  }
  return true;
}

function updateCheckoutRecap() {
  const recapAddr = document.getElementById('co-recap-address');
  const recapZone = document.getElementById('co-recap-zone');
  const fullName = `${(inputFirstName?.value || '').trim()} ${(inputLastName?.value || '').trim()}`.trim();
  const street = (inputAddress?.value || '').trim();
  const city = (inputCity?.value || '').trim();
  const phones = getCheckoutPhonesSummary().combinedPhone;
  if (recapAddr) {
    recapAddr.textContent = [fullName, [street, city].filter(Boolean).join(', '), phones].filter(Boolean).join(' · ');
  }
  const zone = currentDeliveryZoneId ? DELIVERY_ZONES[currentDeliveryZoneId] : null;
  if (recapZone && zone) {
    const methodLabel = zone.type === 'lagos'
      ? 'Doorstep Dispatch'
      : (currentDeliveryMethod === 'park'
        ? 'Park / Terminal Pickup'
        : (currentDeliveryMethod === 'office' && zone.officeAvailable !== false ? 'Office Pickup' : 'Doorstep Courier'));
    const fee = getCalculatedDeliveryFee();
    const feeText = (isFreeDeliveryPromoActive && hasQualifyingFreeDeliveryProduct()) ? 'Free' : `₦${fee.toLocaleString()}`;
    recapZone.textContent = `${zone.shortName} · ${methodLabel} · ${feeText}`;
  }
}

function setCheckoutStep(step) {
  currentCheckoutStep = step === 2 ? 2 : 1;
  const step1El = document.getElementById('co-step-1');
  const step2El = document.getElementById('co-step-2');
  const ind1 = document.getElementById('co-step-ind-1');
  const ind2 = document.getElementById('co-step-ind-2');
  const titleEl = document.getElementById('co-modal-title');
  const stepperEl = document.getElementById('co-stepper');

  if (stepperEl) stepperEl.style.display = 'flex';
  if (titleEl) {
    titleEl.style.display = '';
    titleEl.textContent = currentCheckoutStep === 1 ? 'Almost there...' : 'Review & Pay';
  }

  if (step1El) {
    if (currentCheckoutStep === 1) {
      step1El.removeAttribute('hidden');
      step1El.style.display = 'flex';
    } else {
      step1El.setAttribute('hidden', '');
      step1El.style.display = 'none';
    }
  }
  if (step2El) {
    if (currentCheckoutStep === 2) {
      step2El.removeAttribute('hidden');
      step2El.style.display = 'flex';
      updateCheckoutRecap();
      updateCheckoutTotalsDisplay();
    } else {
      step2El.setAttribute('hidden', '');
      step2El.style.display = 'none';
    }
  }

  if (ind1) {
    ind1.classList.toggle('is-active', currentCheckoutStep === 1);
    ind1.classList.toggle('is-done', currentCheckoutStep === 2);
  }
  if (ind2) {
    ind2.classList.toggle('is-active', currentCheckoutStep === 2);
    ind2.classList.remove('is-done');
  }

  const coCard = document.querySelector('#checkout-modal .co-card');
  if (coCard) coCard.scrollTo({ top: 0, behavior: 'smooth' });
}

document.getElementById('btn-co-next-step')?.addEventListener('click', () => {
  if (validateCheckoutStep1()) {
    setCheckoutStep(2);
  }
});
document.getElementById('btn-co-prev-step')?.addEventListener('click', () => setCheckoutStep(1));
document.getElementById('btn-co-edit-delivery')?.addEventListener('click', () => setCheckoutStep(1));
document.getElementById('co-step-ind-1')?.addEventListener('click', () => setCheckoutStep(1));
document.getElementById('co-step-ind-2')?.addEventListener('click', () => {
  if (currentCheckoutStep === 1 && validateCheckoutStep1()) {
    setCheckoutStep(2);
  }
});

// Open Checkout Modal
if (btnCheckout) {
  btnCheckout.addEventListener('click', () => {
    if (cart.length === 0) {
      showToast('Your cart is currently empty.');
      return;
    }
    closeCartDrawer();

    // Refresh active Order Reference so EVERY checkout session gets a unique reference
    refreshActiveOrderRef();

    savedAddresses = getSavedAddresses();
    if (savedAddresses.length > 0) {
      if (!savedAddresses.find(a => a.id === selectedAddressId)) {
        selectedAddressId = savedAddresses[0]?.id || 'home';
      }
      const current = savedAddresses.find(a => a.id === selectedAddressId);
      if (current) syncFormWithAddress(current);
    } else {
      restoreCheckoutDraft();
    }

    renderAddressBook();

    // Auto-detect zone from current form values if user hasn't explicitly picked
    if (!userManuallySelectedZone) {
      const detected = autoDetectDeliveryZoneFromAddress(inputAddress?.value, inputCity?.value);
      if (detected) {
        currentDeliveryZoneId = detected;
        const selectEl = document.getElementById('co-delivery-zone-select');
        if (selectEl) selectEl.value = detected;
        const badge = document.getElementById('co-zone-auto-badge');
        if (badge) {
          badge.style.display = 'inline-block';
          badge.textContent = '📍 Auto-detected';
        }
        const zone = DELIVERY_ZONES[currentDeliveryZoneId];
        if (zone && zone.type === 'interstate') {
          currentDeliveryMethod = 'park';
        }
      } else {
        currentDeliveryZoneId = null;
        const selectEl = document.getElementById('co-delivery-zone-select');
        if (selectEl) selectEl.value = '';
        const badge = document.getElementById('co-zone-auto-badge');
        if (badge) badge.style.display = 'none';
      }
    }

    // Discreetly check if first 5 launch orders are eligible for free delivery
    refreshLaunchFreeDeliveryEligibility();
    updateCheckoutTotalsDisplay();

    if (checkoutModal) {
      checkoutModal.removeAttribute('hidden');
      checkoutModal.style.display = 'flex';
      if (checkoutForm) checkoutForm.hidden = false;
      if (checkoutSuccess) checkoutSuccess.hidden = true;
      setCheckoutStep(1);
    }
  });
}

if (new URLSearchParams(window.location.search).get('checkout') === 'open' && btnCheckout) {
  setTimeout(function () {
    if (cart.length > 0) btnCheckout.click();
  }, 350);
}

// Close Checkout Modal
if (btnCloseCheckout && checkoutModal) {
  btnCloseCheckout.addEventListener('click', () => {
    checkoutModal.setAttribute('hidden', '');
    checkoutModal.style.display = 'none';
  });
  checkoutModal.addEventListener('click', (e) => {
    if (e.target === checkoutModal) {
      checkoutModal.setAttribute('hidden', '');
      checkoutModal.style.display = 'none';
    }
  });
}

// Render Order Success UI
function displayOrderSuccess(orderPayload, waUrl) {
  if (checkoutForm) checkoutForm.hidden = true;
  const stepperEl = document.getElementById('co-stepper');
  const titleEl = document.getElementById('co-modal-title');
  if (stepperEl) stepperEl.style.display = 'none';
  if (titleEl) titleEl.style.display = 'none';
  if (checkoutSuccess) {
    checkoutSuccess.hidden = false;
    checkoutSuccess.removeAttribute('hidden');

    const refEl = document.getElementById('order-ref');
    const recipientEl = document.getElementById('co-success-recipient');
    const destEl = document.getElementById('co-success-destination');
    const amountDueEl = document.getElementById('co-success-amount-due');
    const accNumEl = document.getElementById('co-success-acc-num');
    const waBtn = document.getElementById('btn-wa-confirm-order');

    if (refEl) refEl.textContent = orderPayload.reference;
    const esc = (v) => String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    if (recipientEl) recipientEl.innerHTML = `<strong>Recipient:</strong> <span>${esc(orderPayload.customer_name)}</span>`;
    if (destEl) destEl.innerHTML = `<strong>Delivery Address:</strong> <span>${esc(orderPayload.address)}</span>`;
    if (amountDueEl) amountDueEl.textContent = `₦${Number(orderPayload.total_amount).toLocaleString()}`;
    if (accNumEl) accNumEl.textContent = STORE_BANK_ACC;

    if (waBtn) waBtn.href = waUrl;
    const policyAgreeReset = document.getElementById('co-policy-agree');
    const policyConsentBoxReset = document.getElementById('co-policy-consent');
    if (policyAgreeReset) policyAgreeReset.checked = false;
    if (policyConsentBoxReset) policyConsentBoxReset.classList.remove('is-missing');
    try { sessionStorage.removeItem('ttv_checkout_draft'); } catch (e) {}
  }
}

// Payment Method Tab Switching (Bank Transfer vs Paystack Online)
const tabPayBank = document.getElementById('tab-pay-bank');
const tabPayOnline = document.getElementById('tab-pay-online');
const payBoxBank = document.getElementById('pay-box-bank');
const payBoxOnline = document.getElementById('pay-box-online');

function updatePaymentMethodTabs() {
  selectedPaymentMethod = 'bank';
  if (tabPayBank) {
    tabPayBank.classList.add('active');
    tabPayBank.style.borderColor = 'var(--ink)';
    tabPayBank.style.background = 'var(--surface)';
    tabPayBank.style.color = 'var(--ink)';
  }
  if (payBoxBank) payBoxBank.style.display = 'block';
  if (payBoxOnline) payBoxOnline.style.display = 'none';

  if (tabPayOnline) {
    tabPayOnline.classList.remove('active');
    tabPayOnline.style.display = 'none';
  }
}

if (tabPayBank) {
  tabPayBank.addEventListener('click', () => {
    selectedPaymentMethod = 'bank';
    updatePaymentMethodTabs();
  });
}
if (tabPayOnline) {
  tabPayOnline.addEventListener('click', () => {
    selectedPaymentMethod = 'online';
    updatePaymentMethodTabs();
  });
}

// Form Submission Handler
if (checkoutForm) {
  checkoutForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (currentCheckoutStep === 1) {
      if (validateCheckoutStep1()) setCheckoutStep(2);
      return;
    }

    const firstName = (inputFirstName?.value || '').trim();
    const lastName = (inputLastName?.value || '').trim();
    const email = (inputEmail?.value || '').trim();
    const phoneSummary = getCheckoutPhonesSummary();
    const primaryPhone = phoneSummary.primaryPhone;
    const extraPhones = phoneSummary.extraPhones;
    const phone = phoneSummary.combinedPhone;
    const address = (inputAddress?.value || '').trim();
    const city = (inputCity?.value || '').trim();
    const notes = (inputNotes?.value || '').trim();

    if (!firstName || !lastName || !email || !primaryPhone || !address || !city) {
      showToast('Please fill in all required delivery details.');
      return;
    }

    if (!isValidCheckoutPhone(primaryPhone)) {
      setCheckoutStep(1);
      showToast('Please enter a complete phone number (e.g. 11 digits like 0803 123 4567).');
      if (inputPhone) inputPhone.focus();
      return;
    }

    for (const extraEl of getExtraPhoneInputs()) {
      const val = (extraEl.value || '').trim();
      if (val && !isValidCheckoutPhone(val)) {
        setCheckoutStep(1);
        highlightInvalidCheckoutField(extraEl);
        showToast('Please enter a complete backup phone number (e.g. 11 digits like 0809 123 4567).');
        extraEl.focus();
        return;
      }
    }

    if (!currentDeliveryZoneId || !DELIVERY_ZONES[currentDeliveryZoneId]) {
      showToast('Please select your delivery zone to continue.');
      const selectEl = document.getElementById('co-delivery-zone-select');
      if (selectEl) selectEl.focus();
      return;
    }

    const policyAgreeChk = document.getElementById('co-policy-agree');
    const policyConsentBox = document.getElementById('co-policy-consent');
    if (policyAgreeChk && !policyAgreeChk.checked) {
      if (policyConsentBox) {
        policyConsentBox.classList.add('is-missing');
        policyConsentBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      policyAgreeChk.focus();
      showToast('Please confirm you are 18+ and agree to the Store Policies.');
      return;
    }

    // Save or update address in saved addresses book (House of Nina style)
    if (chkSaveAddress && chkSaveAddress.checked) {
      try {
        const newAddr = {
          id: selectedAddressId === 'new' ? `addr_${Date.now()}` : selectedAddressId,
          label: activeSaveLabel || 'Home',
          firstName, lastName, email, phone: primaryPhone, extraPhones, address, city, notes
        };
        const existingIdx = savedAddresses.findIndex(a => a.id === newAddr.id);
        if (existingIdx >= 0) {
          savedAddresses[existingIdx] = newAddr;
        } else {
          savedAddresses.push(newAddr);
        }
        localStorage.setItem('ttv_saved_addresses', JSON.stringify(savedAddresses));
        selectedAddressId = newAddr.id;
        isEditingAddress = false;
      } catch (err) {}
    }

    const { rawSubtotal, deliveryFee, finalTotal } = getCheckoutCartTotals();
    const orderRef = currentCheckoutRef || generateUniqueOrderRef();
    const activeZone = DELIVERY_ZONES[currentDeliveryZoneId] || DELIVERY_ZONES.lagos_island_core;
    const effectiveDeliveryFee = isFreeDeliveryPromoActive ? 0 : deliveryFee;
    const deliveryMethodStr = activeZone.type === 'lagos' 
      ? 'Doorstep Dispatch' 
      : (currentDeliveryMethod === 'park'
        ? 'Park / Terminal Pickup'
        : (currentDeliveryMethod === 'office' && activeZone.officeAvailable !== false ? 'Office Pickup' : 'Doorstep Courier'));

    const orderPayload = {
      reference: orderRef,
      customer_name: `${firstName} ${lastName}`,
      customer_email: email,
      phone: phone,
      address: `${address}, ${city} [${activeZone.shortName} · ${deliveryMethodStr}]${notes ? ' · Note: ' + notes : ''}`,
      city: city,
      subtotal: rawSubtotal,
      delivery_fee: effectiveDeliveryFee,
      total_amount: finalTotal,
      amount: finalTotal,
      delivery_zone: activeZone.name,
      delivery_method: deliveryMethodStr,
      items: cart.map(item => ({
        id: item.id,
        title: item.title,
        price: item.price,
        qty: item.qty,
        finish: item.finish || '',
        img: item.img || item.image || ''
      })),
      payment_method: selectedPaymentMethod === 'online' ? 'paystack' : 'bank_transfer',
      gift_note: localStorage.getItem('ttv_gift_note') || ''
    };

    // Construct WhatsApp Redirect URL
    const itemsList = orderPayload.items.map(i => `${i.qty}x ${i.title}`).join(', ');
    const feeStr = isFreeDeliveryPromoActive ? 'FREE (Launch Special Applied)' : `₦${effectiveDeliveryFee.toLocaleString()}`;
    const storedGiftNote = (localStorage.getItem('ttv_gift_note') || '').trim();
    const giftNoteSnippet = storedGiftNote ? `\n• Gift Note: "${storedGiftNote}"` : '';
    const waText = encodeURIComponent(
      `Hello TheToysVirago Concierge,\n\nI just placed an order!\n• Order Ref: ${orderPayload.reference}\n• Items: ${itemsList}\n• Subtotal: ₦${rawSubtotal.toLocaleString()}\n• Delivery: ${feeStr} (${activeZone.shortName} · ${deliveryMethodStr})\n• Total Due: ₦${Number(orderPayload.total_amount).toLocaleString()}\n• Name: ${orderPayload.customer_name}\n• Phone: ${orderPayload.phone}\n• Delivery Address: ${orderPayload.address}\n• Payment: ${selectedPaymentMethod === 'online' ? 'Paid via Paystack' : `${STORE_BANK_NAME} (${STORE_BANK_ACC})`}${giftNoteSnippet}\n\nHere are my order details:`
    );
    const waUrl = `https://wa.me/${STORE_WHATSAPP}?text=${waText}`;

    // PAYSTACK ONLINE FLOW
    if (selectedPaymentMethod === 'online') {
      if (!isPaystackConfigured()) {
        showToast('Paystack live gateway is currently pending activation. Defaulting to direct bank transfer.');
        selectedPaymentMethod = 'bank';
        updatePaymentMethodTabs();
        return;
      }

      if (btnSubmitOrder) {
        btnSubmitOrder.innerHTML = '<span>Launching Paystack...</span>';
        btnSubmitOrder.disabled = true;
      }

      const opened = openPaystackInline({
        email: email,
        amountInNaira: finalTotal,
        reference: orderRef,
        customerName: `${firstName} ${lastName}`,
        phone: primaryPhone,
        address: address,
        onSuccess: async (payResponse) => {
          orderPayload.status = 'paid';
          orderPayload.paystack_reference = payResponse.reference || payResponse.trxref || '';
          
          try {
            await recordSupabaseOrder(orderPayload);
          } catch (err) {
            console.warn('Supabase order logging fallback:', err);
          }

          try {
            fetch('/api/send-confirmation', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                order: orderPayload,
                action: 'order_paid'
              }),
              keepalive: true
            }).catch(e => console.warn('Order email dispatch error:', e));
          } catch (e) {}

          localStorage.setItem('ttv_last_order', JSON.stringify(orderPayload));
          try {
            const existingLocal = JSON.parse(localStorage.getItem('ttv_local_orders') || '[]');
            existingLocal.unshift(orderPayload);
            localStorage.setItem('ttv_local_orders', JSON.stringify(existingLocal));
            localStorage.setItem('ttv_last_order_broadcast', JSON.stringify({
              order: orderPayload,
              timestamp: Date.now()
            }));
          } catch (e) {}

          displayOrderSuccess(orderPayload, waUrl);
          cart = [];
          discountPercent = 0;
          saveCart();
          showToast('Payment successful! Your order has been placed.');
        },
        onCancel: () => {
          if (btnSubmitOrder) {
            btnSubmitOrder.disabled = false;
            btnSubmitOrder.textContent = `Pay ₦${Number(finalTotal).toLocaleString()} with Paystack`;
          }
          showToast('Payment window cancelled.');
        }
      });

      if (!opened) {
        showToast('Could not launch Paystack popup. Please use direct bank transfer.');
        selectedPaymentMethod = 'bank';
        updatePaymentMethodTabs();
        if (btnSubmitOrder) {
          btnSubmitOrder.disabled = false;
          btnSubmitOrder.textContent = 'Place Order';
        }
      }
      return;
    }

    // DIRECT BANK TRANSFER FLOW
    if (btnSubmitOrder) {
      btnSubmitOrder.innerHTML = '<span>Placing Order...</span>';
      btnSubmitOrder.disabled = true;
    }

    // Save order in Supabase
    try {
      await recordSupabaseOrder(orderPayload);
    } catch (err) {
      console.warn('Supabase order logging fallback:', err);
    }

    // Immediately dispatch Order Alert email to Store Owner via Resend
    try {
      fetch('/api/send-confirmation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order: orderPayload,
          action: 'order_placed'
        }),
        keepalive: true
      }).catch(e => console.warn('Order alert dispatch error:', e));
    } catch (e) {}

    // Backup in LocalStorage and append to local orders cache
    localStorage.setItem('ttv_last_order', JSON.stringify(orderPayload));
    try {
      const existingLocal = JSON.parse(localStorage.getItem('ttv_local_orders') || '[]');
      existingLocal.unshift(orderPayload);
      localStorage.setItem('ttv_local_orders', JSON.stringify(existingLocal));
      localStorage.setItem('ttv_last_order_broadcast', JSON.stringify({
        order: orderPayload,
        timestamp: Date.now()
      }));
    } catch (e) {}

    displayOrderSuccess(orderPayload, waUrl);

    // Reset cart
    cart = [];
    discountPercent = 0;
    saveCart();
    if (btnSubmitOrder) {
      btnSubmitOrder.disabled = false;
      btnSubmitOrder.innerHTML = '<span>Place Order</span>';
    }
  });
}

if (btnDoneOrder && checkoutModal) {
  btnDoneOrder.addEventListener('click', () => {
    checkoutModal.setAttribute('hidden', '');
    checkoutModal.style.display = 'none';
  });
}
// ================= 9. TOAST NOTIFICATION UTILITY =================
let toastTimeout = null;
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');

function showToast(msg, type = null) {
  if (!toast || !toastMessage) return;
  const toastType = resolveToastType(msg, type);
  toast.classList.remove('toast--success', 'toast--warning', 'toast--error', 'toast--info');
  toast.classList.add(`toast--${toastType}`);
  const iconEl = toast.querySelector('.toast-icon');
  if (iconEl) iconEl.innerHTML = getToastIconSvg(toastType);

  toastMessage.textContent = msg;
  toast.hidden = false;

  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.hidden = true;
  }, 3200);
}

// Initial render
renderCart();


// ================= 10. CONFESSIONS SLIDESHOW LOGIC =================

// Default community whispers with distinct verified locations and jewel-toned dots
const DEFAULT_COMMUNITY_CONFESSIONS = [
  { text: "the battery life is insane... literally lasted the entire weekend", author: "Client · Maitama", dot: "gold", time: "34m ago" },
  { text: "my partner begged me to bring it to the bedroom tonight", author: "Client · Wuse II", dot: "rose", time: "3h ago" },
  { text: "the suction mode feels like witchcraft, no joke", author: "Client · Ikoyi", dot: "ruby", time: "4h ago" },
  { text: "first time ordering, customer care was so respectful & private", author: "Verified Buyer · Abuja", dot: "gold", time: "5h ago" },
  { text: "i gasped out loud the moment the pulse rhythm shifted", author: "Anonymous · 7h ago", dot: "emerald", time: "7h ago" },

  { text: "softest medical silicone i have ever touched. pure luxury", author: "Client · Port Harcourt", dot: "violet", time: "8h ago" },
  { text: "bought as a secret gift for myself, zero regrets at all", author: "Client · Ikeja GRA", dot: "rose", time: "10h ago" },
  { text: "the warm-up feature took it to an entirely different planet", author: "Client · Asokoro", dot: "ruby", time: "14h ago" },
  { text: "sent to my office in plain wrap. absolute discretion", author: "Client · Marina", dot: "gold", time: "18h ago" },
  { text: "never reaching for anything basic ever again", author: "Anonymous · 1d ago", dot: "emerald", time: "1d ago" },

  { text: "whisper quiet but powerful enough to make me see stars", author: "Client · Garki", dot: "violet", time: "1d ago" },
  { text: "15 minutes in and i had to hold back the scream", author: "Client · Banana Island", dot: "rose", time: "2d ago" }
];

const CONFESSIONS_STORAGE_KEY = 'thetoysvirago_community_confessions_v2';
const REMOVED_CONFESSIONS_TEXTS = [
  "three rounds back to back, my legs were actually shaking",
  "so quiet my flatmate had zero clue in the next room",
  "arrived discreet in an unbranded matte box. 10/10 privacy"
];
let confessionsCurrentSlide = 0;
let confessionsAutoTimer = null;

function escapeConfHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getStoredConfessions() {
  try {
    // Clear old storage key if present
    localStorage.removeItem('thetoysvirago_community_confessions');
    const raw = localStorage.getItem(CONFESSIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Filter out any removed confessions
        const filtered = parsed.filter(c => !REMOVED_CONFESSIONS_TEXTS.includes(c.text));
        if (filtered.length > 0) return filtered;
      }
    }
  } catch (e) {
    console.warn('Confessions localStorage read error:', e);
  }
  // Initialize default verified community confessions
  try {
    localStorage.setItem(CONFESSIONS_STORAGE_KEY, JSON.stringify(DEFAULT_COMMUNITY_CONFESSIONS));
  } catch (e) {}
  return [...DEFAULT_COMMUNITY_CONFESSIONS];
}

function saveConfession(text, isAnonymous = true, name = '', location = '') {
  const list = getStoredConfessions();
  const dots = ['ruby', 'gold', 'emerald', 'violet', 'rose'];
  const locations = ['Lekki', 'Maitama', 'Victoria Island', 'Wuse II', 'Ikoyi', 'Abuja', 'Ikeja GRA', 'Asokoro'];
  const fallbackLoc = locations[Math.floor(Math.random() * locations.length)];
  const randomDot = dots[Math.floor(Math.random() * dots.length)];

  const cleanLoc = (location || '').trim();
  const cleanName = (name || '').trim();

  let authorTag = 'Anonymous';
  if (isAnonymous) {
    authorTag = cleanLoc ? `Anonymous · ${cleanLoc}` : 'Anonymous · Just now';
  } else {
    if (cleanName && cleanLoc) {
      authorTag = `${cleanName} · ${cleanLoc}`;
    } else if (cleanName) {
      authorTag = cleanName;
    } else if (cleanLoc) {
      authorTag = `Client · ${cleanLoc}`;
    } else {
      authorTag = `Client · ${fallbackLoc}`;
    }
  }

  const newEntry = {
    id: Date.now(),
    text: text,
    author: authorTag,
    dot: randomDot,
    time: 'Just now',
    date: new Date().toISOString()
  };

  list.unshift(newEntry);
  try {
    localStorage.setItem(CONFESSIONS_STORAGE_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn('Confessions localStorage save error:', e);
  }

  // Sync confession remotely to Supabase database
  recordSupabaseConfession({
    text: text,
    author: authorTag,
    name: cleanName || null,
    location: cleanLoc || null,
    dot: randomDot,
    is_anonymous: isAnonymous,
    is_approved: true
  }).catch(err => {
    console.warn('[Supabase] Confession remote recording notice:', err);
  });

  confessionsCurrentSlide = 0;
  renderDynamicConfessionsSlides(true);
  return newEntry;
}

function renderDynamicConfessionsSlides(highlightFirst = false) {
  const tracks = document.querySelectorAll('#confessions-slides-track');
  const feed = document.getElementById('confessions-phone-feed');
  const confessions = getStoredConfessions();
  const CHUNK_SIZE = 5;
  const totalSlides = Math.max(1, Math.ceil(confessions.length / CHUNK_SIZE));

  if (confessionsCurrentSlide >= totalSlides) {
    confessionsCurrentSlide = 0;
  }

  // 1. Render Floating Pills Slides on all tracks (index and products)
  tracks.forEach(track => {
    track.innerHTML = '';

    for (let s = 0; s < totalSlides; s++) {
      const slideChunk = confessions.slice(s * CHUNK_SIZE, (s + 1) * CHUNK_SIZE);
      const slideEl = document.createElement('div');
      slideEl.className = `confession-slide ${s === confessionsCurrentSlide ? 'active' : ''}`;
      slideEl.setAttribute('data-slide-index', s);

      slideChunk.forEach((c, idx) => {
        const pillNum = idx + 1;
        const pillEl = document.createElement('div');
        const isNewHighlight = highlightFirst && s === 0 && idx === 0;
        pillEl.className = `confession-pill pill-pos-${pillNum} ${isNewHighlight ? 'is-new' : ''}`;
        
        const dotColor = c.dot || 'ruby';
        const authorText = c.author || 'Anonymous';
        
        pillEl.innerHTML = `
          <div class="pill-header">
            <span class="pill-dot dot-${dotColor}"></span>
            <span class="pill-author">[${escapeConfHtml(authorText)}]</span>
          </div>
          <div class="pill-text">"${escapeConfHtml(c.text)}"</div>
        `;
        slideEl.appendChild(pillEl);
      });

      track.appendChild(slideEl);
    }
  });

  // 2. Render Pagination Dots and Status Tags
  const dotsContainers = document.querySelectorAll('#confessions-dots-track');
  dotsContainers.forEach(container => {
    container.innerHTML = '';
    for (let s = 0; s < totalSlides; s++) {
      const dotBtn = document.createElement('button');
      dotBtn.type = 'button';
      dotBtn.className = `confession-dot-btn ${s === confessionsCurrentSlide ? 'active' : ''}`;
      dotBtn.setAttribute('aria-label', `Go to confessions slide ${s + 1}`);
      dotBtn.addEventListener('click', () => {
        goToConfessionsSlide(s);
        resetConfessionsAutoTimer();
      });
      container.appendChild(dotBtn);
    }
  });
}

function goToConfessionsSlide(targetIndex) {
  const confessions = getStoredConfessions();
  const CHUNK_SIZE = 5;
  const totalSlides = Math.max(1, Math.ceil(confessions.length / CHUNK_SIZE));

  confessionsCurrentSlide = (targetIndex + totalSlides) % totalSlides;

  // Toggle active class on all slide elements
  document.querySelectorAll('.confession-slide').forEach(slide => {
    const sIdx = parseInt(slide.getAttribute('data-slide-index'), 10);
    if (sIdx === confessionsCurrentSlide) {
      slide.classList.add('active');
    } else {
      slide.classList.remove('active');
    }
  });

  // Update dots
  document.querySelectorAll('.confession-dot-btn').forEach((btn, idx) => {
    if (idx === confessionsCurrentSlide) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

function nextConfessionsSlide() {
  goToConfessionsSlide(confessionsCurrentSlide + 1);
}

function prevConfessionsSlide() {
  goToConfessionsSlide(confessionsCurrentSlide - 1);
}

function resetConfessionsAutoTimer() {
  if (confessionsAutoTimer) clearInterval(confessionsAutoTimer);
  confessionsAutoTimer = setInterval(nextConfessionsSlide, 2400);
}

function initConfessionsSlideshow() {
  const modal = document.getElementById('confession-modal');
  const btnOpen = document.getElementById('btn-open-confession');
  const btnPhoneQuick = document.getElementById('btn-phone-quick-confess');
  const btnPhoneQuickProd = document.getElementById('btn-phone-quick-confess-prod');
  const btnClose = document.getElementById('btn-close-confession');
  const form = document.getElementById('confession-form');

  // Initial render of dynamic slides
  renderDynamicConfessionsSlides();
  resetConfessionsAutoTimer();

  // Asynchronously load any remote approved confessions from Supabase
  getSupabaseConfessions().then(remoteList => {
    if (remoteList && remoteList.length > 0) {
      const stored = getStoredConfessions();
      const existingTexts = new Set(stored.map(c => c.text));
      let updated = false;

      remoteList.forEach(rc => {
        if (rc.text && !existingTexts.has(rc.text)) {
          stored.push({
            id: rc.id || Date.now(),
            text: rc.text,
            author: rc.author || 'Anonymous',
            dot: rc.dot || 'ruby',
            time: 'Recent'
          });
          existingTexts.add(rc.text);
          updated = true;
        }
      });

      if (updated) {
        try {
          localStorage.setItem(CONFESSIONS_STORAGE_KEY, JSON.stringify(stored));
        } catch (e) {}
        renderDynamicConfessionsSlides();
      }
    }
  }).catch(() => {});


  // Navigation Buttons (Next / Prev)
  document.querySelectorAll('#btn-confession-next').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      nextConfessionsSlide();
      resetConfessionsAutoTimer();
    });
  });

  document.querySelectorAll('#btn-confession-prev').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      prevConfessionsSlide();
      resetConfessionsAutoTimer();
    });
  });

  // Pause on hover / touch
  document.querySelectorAll('#cardboard-box-wrap, #confessions-slider-wrap').forEach(wrapper => {
    wrapper.addEventListener('mouseenter', () => {
      if (confessionsAutoTimer) clearInterval(confessionsAutoTimer);
    });
    wrapper.addEventListener('mouseleave', () => {
      resetConfessionsAutoTimer();
    });

    // Touch swipe support
    let touchStartX = 0;
    let touchEndX = 0;
    wrapper.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
      if (confessionsAutoTimer) clearInterval(confessionsAutoTimer);
    }, { passive: true });

    wrapper.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      const diff = touchEndX - touchStartX;
      if (Math.abs(diff) > 40) {
        if (diff < 0) {
          nextConfessionsSlide();
        } else {
          prevConfessionsSlide();
        }
      }
      resetConfessionsAutoTimer();
    }, { passive: true });
  });

  // Modal open triggers
  function openConfessionModal() {
    if (modal) {
      modal.removeAttribute('hidden');
      modal.style.display = 'flex';
    }
  }

  function closeConfessionModal() {
    if (modal) {
      modal.setAttribute('hidden', '');
      modal.style.display = 'none';
    }
  }

  if (btnOpen) btnOpen.addEventListener('click', openConfessionModal);
  if (btnPhoneQuick) btnPhoneQuick.addEventListener('click', openConfessionModal);
  if (btnPhoneQuickProd) btnPhoneQuickProd.addEventListener('click', openConfessionModal);
  if (btnClose) btnClose.addEventListener('click', closeConfessionModal);

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeConfessionModal();
    });
  }

  // Auto-scroll and open modal if navigated directly to #confessions or with review/confess query
  const checkDirectConfess = () => {
    if (window.location.hash === '#confessions' || window.location.search.includes('confess=') || window.location.search.includes('review=')) {
      setTimeout(() => {
        const confSec = document.getElementById('confessions') || document.getElementById('whispers');
        if (confSec) confSec.scrollIntoView({ behavior: 'smooth' });
        openConfessionModal();
      }, 500);
    }
  };
  checkDirectConfess();
  window.addEventListener('hashchange', checkDirectConfess);

  // Handle confession submission: Saves, prepends to Slide 0 & displays on phone + pills
  if (form) {
    const textInput = document.getElementById('conf-text');
    const countEl = document.getElementById('conf-char-count');
    if (textInput && countEl) {
      textInput.addEventListener('input', () => {
        countEl.textContent = `${textInput.value.length}/500`;
      });
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = textInput ? textInput.value.trim() : '';
      const isAnonInput = document.getElementById('conf-anon');
      const isAnon = isAnonInput ? isAnonInput.checked : true;
      const nameInput = document.getElementById('conf-name');
      const name = nameInput ? nameInput.value.trim() : '';
      const locInput = document.getElementById('conf-location');
      const location = locInput ? locInput.value.trim() : '';

      if (text) {
        saveConfession(text, isAnon, name, location);
      }

      closeConfessionModal();
      form.reset();
      if (isAnonInput) isAnonInput.checked = true;
      if (countEl) countEl.textContent = '0/500';

      if (typeof showToast === 'function') {
        showToast('Confession pinned! It is now live in the community whispers.');
      }
    });
  }

  // Smooth scroll and review prompt handler for email links (#confessions, #review)
  if (window.location.hash === '#confessions' || window.location.hash === '#review' || window.location.hash === '#whispers') {
    setTimeout(() => {
      const targetSec = document.getElementById('confessions') || document.getElementById('whispers');
      if (targetSec) {
        targetSec.scrollIntoView({ behavior: 'smooth' });
      }
      if (window.location.hash === '#review') {
        openConfessionModal();
      }
    }, 450);
  }
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', initConfessionsSlideshow);
} else {
  initConfessionsSlideshow();
}


// ================= 8. DYNAMIC CUSTOM PRODUCTS & LINGERIE CATALOG LOADER =================
function createStoreProductCard(prod, idx) {
  const card = document.createElement('article');
  card.className = 'product-card';
  card.dataset.category = prod.category || 'lingerie';
  card.dataset.id = prod.id;
  card.dataset.keywords = `${prod.title} ${prod.category} ${prod.badge || ''} ${prod.tagline || ''}`.trim();
  if (prod.isRemote === true) card.dataset.isRemote = 'true';
  const uploadedAt = prod.updatedAt || prod.updated_at || prod.createdAt || prod.created_at || '';
  const parsedUploadedAt = Date.parse(uploadedAt);
  if (Number.isFinite(parsedUploadedAt)) card.dataset.updatedAt = new Date(parsedUploadedAt).toISOString();

  const variants = Array.isArray(prod.variants) ? prod.variants : [];
  const hasVariants = variants.length > 0;
  const prodSizes = Array.isArray(prod.sizes) ? prod.sizes : [];
  const oneSizeOnlyCard = isOneSizeOnlyList(prodSizes) || (hasVariants && isOneSizeOnlyList(variants));
  if (oneSizeOnlyCard) card.dataset.oneSize = 'true';

  const isColorVariant = (v) => {
    if (!v || !v.name) return false;
    const name = String(v.name).trim();
    if (/\(.*\)|\bpack\b|\bpiece\b|\bsize\b|\bthrust|\brotat/i.test(name)) return false;
    return isRecognizedColorName(name);
  };

  const allVariantsAreColors = hasVariants && variants.every(isColorVariant);
  const variantPrices = variants.map(v => Number(v.price) || 0).filter(p => p > 0);
  const hasDiffVariantPrices = new Set(variantPrices).size > 1;

  const isOptionPills = !oneSizeOnlyCard && hasVariants && !allVariantsAreColors && variants.some(v => !isColorVariant(v) || hasDiffVariantPrices);

  const variantDotsHtml = (!oneSizeOnlyCard && !isOptionPills && hasVariants)
    ? `<div class="color-row" style="display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin: 8px 0 12px 0; max-width: 100%; box-sizing: border-box;">
        ${variants.map((v) => {
          const hex = resolveColorHex(v.color, v.name);
          const borderStyle = isLightColor(hex) ? 'border: 1px solid #cbd5e1;' : '';
          return `<button type="button" class="color-dot" data-color="${v.name}" data-img="${v.img || prod.img}" title="${v.name}" style="background: ${hex}; ${borderStyle} flex-shrink: 0;"></button>`;
        }).join('')}
        <span class="color-name" style="margin-left: 4px; font-size: 11px; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"></span>
      </div>`
    : '';

  const optionPillsHtml = isOptionPills
    ? `<div class="size-row variant-options-row" style="display: flex; gap: 6px; margin: 8px 0 12px 0; flex-wrap: wrap; max-width: 100%; box-sizing: border-box;">
        ${variants.map((v) => {
          const isCol = isColorVariant(v);
          const hasSpecificPrice = !isCol && Number(v.price) > 0;
          const vPrice = hasSpecificPrice ? Number(v.price) : prod.price;
          const vPriceStr = hasSpecificPrice ? (v.priceStr || ('₦' + vPrice.toLocaleString())) : '';
          const displayLabel = v.name;
          const priceAttrs = hasSpecificPrice ? `data-price="${vPrice}" data-pricestr="${vPriceStr}"` : '';
          return `<button type="button" class="size-pill" data-size="${v.name}" ${priceAttrs} ${v.img ? `data-img="${v.img}"` : ''} style="border-radius: 8px !important; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${displayLabel}</button>`;
        }).join('')}
      </div>`
    : '';

  const sizePillsHtml = (!oneSizeOnlyCard && !isOptionPills && prodSizes.length > 0)
    ? `<div class="size-row" style="display: flex; gap: 6px; margin: 8px 0 12px 0; flex-wrap: wrap; max-width: 100%; box-sizing: border-box;">
        ${prodSizes.map((s) => `<button type="button" class="size-pill" data-size="${s}" style="border-radius: 8px !important; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${s}</button>`).join('')}
      </div>`
    : '';

  const initialPrice = Number(prod.price) || 0;
  const initialPriceStr = prod.priceStr || ('₦' + initialPrice.toLocaleString());
  const initialTitle = prod.title;
  const isProdInStock = prod.inStock !== false && prod.in_stock !== false;
  const valueBadge = normalizeValueBadge(prod.badge, isProdInStock);
  const badgeHtml = valueBadge
    ? `<span class="product-badge ruby-badge${valueBadge === 'OUT OF STOCK' ? ' badge-out-of-stock' : ''}">${valueBadge}</span>`
    : '';

  card.innerHTML = `
    <div class="product-img-wrap">
      ${badgeHtml}
      <img src="${prod.img}" alt="${prod.title}" class="product-img" loading="lazy" decoding="async" />
      <div class="product-overlay">
        <button class="btn-quick-view" data-product="${prod.id}">Quick Look</button>
      </div>
    </div>
    <div class="product-body">
      <h3 class="product-name">${prod.title}</h3>
      <div class="product-top">
        <span class="product-price">${initialPriceStr}</span>${Number(prod.originalPrice || prod.original_price) > initialPrice && initialPrice > 0 ? `<span class="price-was-inline" style="text-decoration:line-through;opacity:0.55;font-size:13px;margin-left:8px;font-weight:500;">₦${Number(prod.originalPrice || prod.original_price).toLocaleString()}</span>` : ''}
      </div>
      ${optionPillsHtml}
      ${variantDotsHtml}
      ${sizePillsHtml}
      <button class="btn btn-black btn-block btn-add-cart"
        data-id="${prod.id}"
        data-title="${initialTitle}"
        data-base-title="${prod.title}"
        data-price="${initialPrice}"
        data-pricestr="${initialPriceStr}"
        data-img="${prod.img}">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
        Add to Cart
      </button>
    </div>
  `;

  // Wire quickview button
  const qvBtn = card.querySelector('.btn-quick-view');
  if (qvBtn) {
    qvBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openQuickviewForProduct(prod.id, card);
    });
  }

  // Apply stock state on dynamic card (hide Add to Cart completely and show ONLY Notify Me line)
  if (!isProdInStock) {
    card.dataset.inStock = 'false';
    ensureCardWaitlistLink(card, false);
  }
  attachWishlistHeartToCard(card);

  // Wire add to bag button
  const addBtn = card.querySelector('.btn-add-cart');
  if (addBtn) {
    addBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      handleCardAddToCart(card, addBtn);
    });
  }

  // Wire variant dots
  card.querySelectorAll('.color-dot').forEach(dot => {
    dot.addEventListener('click', (e) => {
      e.stopPropagation();
      card.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
      const colorName = card.querySelector('.color-name');
      if (colorName) colorName.textContent = dot.dataset.color;
      if (dot.dataset.img) {
        const cImg = card.querySelector('.product-img');
        if (cImg) cImg.src = dot.dataset.img;
        if (addBtn) addBtn.dataset.img = dot.dataset.img;
      }
      if (dot.dataset.price) {
        const newPrice = parseFloat(dot.dataset.price);
        const newPriceStr = dot.dataset.pricestr || ('₦' + newPrice.toLocaleString());
        const priceDisplay = card.querySelector('.product-price');
        if (priceDisplay) {
          priceDisplay.textContent = newPriceStr;
        }
        if (addBtn) {
          addBtn.dataset.price = newPrice;
          addBtn.dataset.pricestr = newPriceStr;
        }
      }
      if (addBtn) {
        addBtn.dataset.selectedColor = dot.dataset.color;
        const activeSizePill = card.querySelector('.size-pill.active');
        const activeSize = activeSizePill?.dataset.size || activeSizePill?.textContent.trim();
        const baseTitle = (addBtn.dataset.baseTitle || prod.title).replace(/\s*\([^)]*\)$/, '').trim();
        if (!addBtn.dataset.baseTitle) addBtn.dataset.baseTitle = baseTitle;
        if (activeSize) {
          addBtn.dataset.title = `${baseTitle} (${activeSize} ${dot.dataset.color})`;
        } else {
          addBtn.dataset.title = `${baseTitle} (${dot.dataset.color})`;
        }
      }
    });
  });

  // Wire size / option pills
  card.querySelectorAll('.size-pill').forEach(pill => {
    pill.addEventListener('click', (e) => {
      e.stopPropagation();
      card.querySelectorAll('.size-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');

      const chosenOption = pill.dataset.size || pill.textContent.trim();
      if (pill.dataset.img) {
        const cImg = card.querySelector('.product-img');
        if (cImg) cImg.src = pill.dataset.img;
        if (addBtn) addBtn.dataset.img = pill.dataset.img;
      }

      if (pill.dataset.price) {
        const newPrice = parseFloat(pill.dataset.price);
        const newPriceStr = pill.dataset.pricestr || ('₦' + newPrice.toLocaleString());
        const priceDisplay = card.querySelector('.product-price');
        if (priceDisplay) {
          priceDisplay.textContent = newPriceStr;
        }
        if (addBtn) {
          addBtn.dataset.price = newPrice;
          addBtn.dataset.pricestr = newPriceStr;
        }
      }

      if (addBtn) {
        addBtn.dataset.selectedSize = chosenOption;
        const baseTitle = (addBtn.dataset.baseTitle || prod.title).replace(/\s*\([^)]*\)$/, '').trim();
        if (!addBtn.dataset.baseTitle) addBtn.dataset.baseTitle = baseTitle;
        const activeColorDot = card.querySelector('.color-dot.active');
        const activeColor = activeColorDot?.dataset.color;
        if (activeColor && activeColor !== chosenOption) {
          addBtn.dataset.title = `${baseTitle} (${chosenOption} · ${activeColor})`;
        } else {
          addBtn.dataset.title = `${baseTitle} (${chosenOption})`;
        }
      }
    });
  });

  return card;
}

export function initCustomCatalogProducts() {
  const grid = document.getElementById('products-grid');
  const arrivalsGrid = document.getElementById('new-arrivals-grid');
  const arrivalsSection = document.getElementById('new-arrivals-section');
  if (arrivalsSection) {
    arrivalsSection.style.display = 'block';
  }
  if (arrivalsGrid) {
    arrivalsGrid.querySelectorAll('.ttv-skeleton-card').forEach(el => el.remove());
  }

  // Purged products completely removed from store
  const PURGED_PRODUCT_IDS = [
    'sweet-hammer-vibe', 'escapade-expert-dildo', 'dual-rose-stem-vibe', 'motorized-dual-cock-ring',
    'crystal-dual-dildo', 'crystal-glass-bubble-plugs', 'crystal-glass-plugs',
    'noir-chantilly-teddy', 'scarlet-silk-chemise', 'couples-card-vault',
    'heart-print-chemise-3267', 'teal-mini'
  ];

  // Abuja exclusives (held exclusively in Abuja section, NEVER in main Lagos grid)
  const HARDCODED_ABUJA_IDS = [
    'twist-nipple-suckers', 'silicone-bone-gag', 'fantasy-tentacle-dildo',
    'naughty-wooden-blocks', 'kailin-fruitastic-lube', 'interchangeable-vault-4in1',
    'two-fingers-thrusting-vibe', 'neon-pink-remote-dildo', 'strap-on-harness-briefs',
    'siren-app', 'fragrant-massage-oil', 'boss-man-tonic', 'rhino-choco-vip',
    'hygiene-anal-douche', 'triple-threat-remote-rabbit', 'jump-o-curved-vibe'
  ];

    // Immediate DOM cleanup of crystal-glass-plugs and crystal-dual-dildo everywhere on page
  document.querySelectorAll('.product-card[data-id="crystal-glass-plugs"], .product-card[data-id="crystal-glass-bubble-plugs"], .product-card[data-id="crystal-dual-dildo"]').forEach(el => el.remove());
  try {
    const rawLocal = localStorage.getItem('thetoysvirago_custom_products');
    if (rawLocal) {
      const arr = JSON.parse(rawLocal);
      if (Array.isArray(arr)) {
        localStorage.setItem('thetoysvirago_custom_products', JSON.stringify(arr.filter(x => x && x.id !== 'crystal-glass-plugs' && x.id !== 'crystal-glass-bubble-plugs' && x.id !== 'crystal-dual-dildo')));
      }
    }
  } catch (_) {}

  const purgedSelector = [...PURGED_PRODUCT_IDS, ...HARDCODED_ABUJA_IDS].map(id => `#products-grid .product-card[data-id="${id}"], #new-arrivals-grid .product-card[data-id="${id}"], .product-card[data-id="${id}"]:not(#abuja-carousel-track .product-card)`).join(', ');
  document.querySelectorAll(purgedSelector).forEach(el => el.remove());

  let customProds = [];
  try {
    const stored = localStorage.getItem('thetoysvirago_custom_products');
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        customProds = parsed.filter(p => p && !PURGED_PRODUCT_IDS.includes(p.id));
        if (customProds.length !== parsed.length) {
          localStorage.setItem('thetoysvirago_custom_products', JSON.stringify(customProds));
        }
      }
    }
  } catch (e) {
    console.warn('[Catalog] Error reading custom products:', e);
  }

  if (!customProds) { customProds = []; }

  function applyStockStateToDomCard(card, inStock, prod = null) {
    if (!card) return;
    const available = inStock !== false;
    card.dataset.inStock = available ? 'true' : 'false';
    let addBtn = card.querySelector('.btn-add-cart');
    if (available && !addBtn && prod) {
      const body = card.querySelector('.product-body');
      if (body) {
        addBtn = document.createElement('button');
        addBtn.className = 'btn btn-black btn-block btn-add-cart';
        addBtn.dataset.id = prod.id || card.dataset.id || '';
        addBtn.dataset.title = prod.title || card.querySelector('.product-name')?.textContent?.trim() || '';
        addBtn.dataset.baseTitle = addBtn.dataset.title;
        addBtn.dataset.price = String(Number(prod.price) || 0);
        addBtn.dataset.pricestr = prod.priceStr || `₦${Number(prod.price || 0).toLocaleString()}`;
        addBtn.dataset.img = prod.img || card.querySelector('.product-img')?.getAttribute('src') || '';
        addBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          handleCardAddToCart(card, addBtn);
        });
        body.appendChild(addBtn);
      }
    }
    if (addBtn && available) {
      addBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg><span>Add to Cart</span>';
    }
    const imgWrap = card.querySelector('.product-img-wrap');
    let badge = card.querySelector('.product-badge');
    const desiredBadge = normalizeValueBadge(badge?.dataset.origBadge || prod?.badge || badge?.textContent || '', available);
    if (desiredBadge && imgWrap) {
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'product-badge ruby-badge';
        imgWrap.insertBefore(badge, imgWrap.firstChild);
      }
      if (!badge.dataset.origBadge && available) badge.dataset.origBadge = desiredBadge;
      badge.textContent = desiredBadge;
      badge.classList.toggle('badge-out-of-stock', desiredBadge === 'OUT OF STOCK');
    } else if (badge) {
      badge.remove();
    }
    ensureCardWaitlistLink(card, available);
  }

  function syncLiveProductToStaticDomCard(card, prod) {
    if (!card || !prod) return;
    const available = prod.inStock !== false && prod.in_stock !== false;
    if (prod.isRemote === true) card.dataset.isRemote = 'true';
    const liveUploadedAt = prod.updatedAt || prod.updated_at || prod.createdAt || prod.created_at || '';
    const parsedLiveAt = Date.parse(liveUploadedAt);
    if (Number.isFinite(parsedLiveAt)) card.dataset.updatedAt = new Date(parsedLiveAt).toISOString();

    if (prod.category) {
      card.dataset.category = prod.category === 'lubes' ? 'wellness' : prod.category;
    }

    const nameEl = card.querySelector('.product-name');
    if (nameEl && prod.title) {
      const nameLink = nameEl.querySelector('a');
      if (nameLink) nameLink.textContent = prod.title;
      else nameEl.textContent = prod.title;
    }

    const imgEl = card.querySelector('.product-img');
    if (imgEl) {
      if (prod.img) imgEl.src = prod.img;
      if (prod.title) imgEl.alt = prod.title;
    }

    const basePrice = Number(prod.price) || 0;
    const origPrice = Number(prod.originalPrice || prod.original_price || 0);
    const variantPrices = Array.isArray(prod.variants)
      ? prod.variants.filter(v => v && v.hasCustomPrice && Number(v.price) > 0).map(v => Number(v.price))
      : [];
    const hasDiffVariantPrices = variantPrices.length > 1 && new Set(variantPrices).size > 1;
    const displayPriceStr = hasDiffVariantPrices
      ? `From ₦${Math.min(...variantPrices).toLocaleString()}`
      : (prod.priceStr || `₦${basePrice.toLocaleString()}`);

    const priceEl = card.querySelector('.product-price');
    if (priceEl && basePrice > 0) {
      if (origPrice > basePrice) {
        priceEl.innerHTML = `<span class="price-was" style="text-decoration:line-through;opacity:0.55;font-size:0.82em;margin-right:6px;">₦${origPrice.toLocaleString()}</span>${displayPriceStr}`;
      } else {
        priceEl.textContent = displayPriceStr;
      }
    }

    const badgeEl = card.querySelector('.product-badge');
    const cleanLiveBadge = normalizeValueBadge(prod.badge || badgeEl?.dataset.origBadge || '', available);
    if (cleanLiveBadge) {
      const imgWrap = card.querySelector('.product-img-wrap');
      if (badgeEl) {
        if (available) badgeEl.dataset.origBadge = cleanLiveBadge;
        badgeEl.textContent = cleanLiveBadge;
        badgeEl.classList.toggle('badge-out-of-stock', cleanLiveBadge === 'OUT OF STOCK');
      } else if (imgWrap) {
        const b = document.createElement('span');
        b.className = `product-badge ruby-badge${cleanLiveBadge === 'OUT OF STOCK' ? ' badge-out-of-stock' : ''}`;
        if (available) b.dataset.origBadge = cleanLiveBadge;
        b.textContent = cleanLiveBadge;
        imgWrap.insertBefore(b, imgWrap.firstChild);
      }
    } else if (badgeEl) {
      badgeEl.remove();
    }

    const addBtn = card.querySelector('.btn-add-cart');
    if (addBtn) {
      if (prod.title) {
        addBtn.dataset.baseTitle = prod.title;
        const activeSize = addBtn.dataset.selectedSize;
        const activeColor = addBtn.dataset.selectedColor;
        if (activeSize && activeColor && activeColor !== activeSize) {
          addBtn.dataset.title = `${prod.title} (${activeSize} · ${activeColor})`;
        } else if (activeSize) {
          addBtn.dataset.title = `${prod.title} (${activeSize})`;
        } else if (activeColor) {
          addBtn.dataset.title = `${prod.title} (${activeColor})`;
        } else {
          addBtn.dataset.title = prod.title;
        }
      }
      if (basePrice > 0) {
        addBtn.dataset.price = String(basePrice);
      }
      if (prod.img) {
        addBtn.dataset.img = prod.img;
      }
    }

    const variants = Array.isArray(prod.variants) ? prod.variants.filter(v => v && v.name) : [];
    const sizes = Array.isArray(prod.sizes) ? prod.sizes.filter(Boolean) : [];
    const bodyEl = card.querySelector('.product-body');
    if (bodyEl && (variants.length > 0 || sizes.length > 0)) {
      const isColorVar = (v) => {
        const name = String(v.name || '').trim();
        if (!name || /\(.*\)|\bpack\b|\bpiece\b|\bsize\b|\bthrust|\brotat/i.test(name)) return false;
        return isRecognizedColorName(name);
      };
      const allColors = variants.length > 0 && variants.every(isColorVar);
      const vPrices = variants.map(v => Number(v.price) || 0).filter(p => p > 0);
      const diffVPrices = new Set(vPrices).size > 1;
      const useOptionPills = variants.length > 0 && !allColors && variants.some(v => !isColorVar(v) || diffVPrices);

      // Remove existing swatch / pill rows before rendering live variants
      bodyEl.querySelectorAll('.color-row, .size-row').forEach(el => el.remove());

      const insertBeforeEl = addBtn || null;

      if (useOptionPills) {
        const pillRow = document.createElement('div');
        pillRow.className = 'color-row size-row variant-options-row';
        pillRow.innerHTML = variants.map((v) => {
          const isCol = isColorVar(v);
          const hasSpecificPrice = !isCol && Number(v.price) > 0;
          const vPrice = hasSpecificPrice ? Number(v.price) : basePrice;
          const vPriceStr = hasSpecificPrice ? (v.priceStr || `₦${vPrice.toLocaleString()}`) : '';
          const priceAttrs = hasSpecificPrice ? `data-price="${vPrice}" data-pricestr="${vPriceStr}"` : '';
          return `<button type="button" class="size-pill" data-size="${v.name}" ${priceAttrs} ${v.img ? `data-img="${v.img}"` : ''}>${v.name}</button>`;
        }).join('') + '<span class="color-name"></span>';
        bodyEl.insertBefore(pillRow, insertBeforeEl);
      } else if (variants.length > 0) {
        const colorRow = document.createElement('div');
        colorRow.className = 'color-row';
        colorRow.innerHTML = variants.map((v) => {
          const hex = resolveColorHex(v.color, v.name);
          const borderStyle = isLightColor(hex) ? 'border: 1px solid #cbd5e1;' : '';
          return `<button type="button" class="color-dot" data-color="${v.name}" ${v.img ? `data-img="${v.img}"` : ''} title="${v.name}" style="background:${hex}; ${borderStyle}"></button>`;
        }).join('') + '<span class="color-name"></span>';
        bodyEl.insertBefore(colorRow, insertBeforeEl);
      }

      if (!useOptionPills && sizes.length > 0) {
        const sizeRow = document.createElement('div');
        sizeRow.className = 'size-row';
        sizeRow.innerHTML = sizes.map((s) => `<button type="button" class="size-pill" data-size="${s}">${s}</button>`).join('');
        bodyEl.insertBefore(sizeRow, insertBeforeEl);
      }

      // Wire newly rendered color dots
      bodyEl.querySelectorAll('.color-dot').forEach((dot) => {
        dot.addEventListener('click', (e) => {
          e.stopPropagation();
          bodyEl.querySelectorAll('.color-dot').forEach(d => d.classList.remove('active'));
          dot.classList.add('active');
          const lbl = bodyEl.querySelector('.color-name');
          if (lbl) lbl.textContent = dot.dataset.color || '';
          if (dot.dataset.img && imgEl) {
            imgEl.src = dot.dataset.img;
            if (addBtn) addBtn.dataset.img = dot.dataset.img;
          }
          if (addBtn) {
            addBtn.dataset.selectedColor = dot.dataset.color || '';
            const baseT = (addBtn.dataset.baseTitle || prod.title || '').replace(/\s*\([^)]*\)$/, '').trim();
            const actSize = addBtn.dataset.selectedSize;
            addBtn.dataset.title = actSize ? `${baseT} (${actSize} · ${dot.dataset.color})` : `${baseT} (${dot.dataset.color})`;
          }
        });
      });

      // Wire newly rendered size / option pills
      bodyEl.querySelectorAll('.size-pill').forEach((pill) => {
        pill.addEventListener('click', (e) => {
          e.stopPropagation();
          bodyEl.querySelectorAll('.size-pill').forEach(p => p.classList.remove('active'));
          pill.classList.add('active');
          const chosen = pill.dataset.size || pill.textContent.trim();
          if (pill.dataset.img && imgEl) {
            imgEl.src = pill.dataset.img;
            if (addBtn) addBtn.dataset.img = pill.dataset.img;
          }
          if (pill.dataset.price) {
            const pVal = parseFloat(pill.dataset.price);
            const pStr = pill.dataset.pricestr || `₦${pVal.toLocaleString()}`;
            if (priceEl) priceEl.textContent = pStr;
            if (addBtn) {
              addBtn.dataset.price = String(pVal);
              addBtn.dataset.pricestr = pStr;
            }
          }
          if (addBtn) {
            addBtn.dataset.selectedSize = chosen;
            const baseT = (addBtn.dataset.baseTitle || prod.title || '').replace(/\s*\([^)]*\)$/, '').trim();
            const actCol = addBtn.dataset.selectedColor;
            addBtn.dataset.title = (actCol && actCol !== chosen) ? `${baseT} (${chosen} · ${actCol})` : `${baseT} (${chosen})`;
          }
        });
      });
    }

    applyStockStateToDomCard(card, available, prod);
  }

  function applyProducts(prods) {
    prods.forEach((prod) => {
      PRODUCT_DATABASE[prod.id] = {
        id: prod.id,
        isRemote: prod.isRemote === true,
        updatedAt: prod.updatedAt || prod.updated_at || prod.createdAt || prod.created_at || '',
        createdAt: prod.createdAt || prod.created_at || '',
        title: prod.title,
        badge: prod.badge || 'LUXE BOUDOIR',
        price: Number(prod.price) || 0,
        originalPrice: prod.originalPrice ? Number(prod.originalPrice) : (prod.original_price ? Number(prod.original_price) : null),
        priceStr: prod.priceStr || ('₦' + Number(prod.price).toLocaleString()),
        img: prod.img || '/assets/category-lingerie.webp',
        desc: prod.desc || prod.tagline || '',
        specs: prod.specs || [],
        variants: prod.variants || [],
        sizes: prod.sizes || [],
        material: prod.material || 'Luxe Body-Safe Materials',
        acoustics: prod.acoustics || 'Sensual Touch',
        freq: 0,
        pattern: prod.category || 'lingerie',
        inStock: prod.inStock !== false && prod.in_stock !== false,
        media: (prod.media && Array.isArray(prod.media) && prod.media.length > 0)
          ? prod.media
          : [{ type: 'image', src: prod.img, label: prod.title }]
      };

      // Sync live title, price, badge, image, and stock state onto any already-rendered static cards (e.g. Homepage Bestsellers)
      document.querySelectorAll(`.product-card[data-id="${prod.id}"]`).forEach(existingCard => {
        syncLiveProductToStaticDomCard(existingCard, prod);
      });

      GENERAL_PRODUCT_TERMS[prod.id] = `${prod.title} ${prod.category} ${prod.tagline || ''} ${prod.desc || ''} lingerie underwear boudoir lace bra panties corset`;
    });

    // Helper to determine if a product belongs to Abuja
    const isAbujaProduct = (p) => Boolean(
      p && (
        p.region === 'abuja' ||
        p.isAbuja === true ||
        p.is_abuja === true ||
        /abuja/i.test(p.badge || '') ||
        /abuja/i.test(p.tagline || '') ||
        HARDCODED_ABUJA_IDS.includes(p.id)
      )
    );

    // Strictly filter out purged items and Abuja exclusives from main Lagos grid
    const eligibleMain = prods.filter(p => p && !PURGED_PRODUCT_IDS.includes(p.id) && !isAbujaProduct(p));
    const abujaProds = prods.filter(p => p && isAbujaProduct(p) && !PURGED_PRODUCT_IDS.includes(p.id));

    const abujaTrack = document.getElementById('abuja-carousel-track');
    if (abujaTrack && abujaProds.length > 0) {
      abujaProds.forEach((prod, idx) => {
        // Ensure Abuja exclusives never remain in Lagos main grid or arrivals
        if (grid) grid.querySelectorAll(`.product-card[data-id="${prod.id}"]`).forEach(el => el.remove());
        if (arrivalsGrid) arrivalsGrid.querySelectorAll(`.product-card[data-id="${prod.id}"]`).forEach(el => el.remove());

        const existingAbuja = abujaTrack.querySelector(`.product-card[data-id="${prod.id}"]`);
        const freshCard = createStoreProductCard(prod, idx);
        freshCard.dataset.region = 'abuja';
        if (existingAbuja) {
          if (existingAbuja.dataset.origIdx) freshCard.dataset.origIdx = existingAbuja.dataset.origIdx;
          existingAbuja.replaceWith(freshCard);
        } else {
          abujaTrack.prepend(freshCard);
        }
      });
      const abujaSection = document.getElementById('abuja');
      if (abujaSection) abujaSection.style.display = 'block';
    }

    if (grid) {
      eligibleMain.forEach((prod, idx) => {
        if (abujaTrack) abujaTrack.querySelectorAll(`.product-card[data-id="${prod.id}"]`).forEach(el => el.remove());
        const existingCard = grid.querySelector(`.product-card[data-id="${prod.id}"]`);
        if (existingCard) {
          // Preserve original card image if Supabase lightweight sync has no local static override and replace with live truth
          const freshCard = createStoreProductCard(prod, idx);
          if (existingCard.dataset.origIdx) freshCard.dataset.origIdx = existingCard.dataset.origIdx;
          existingCard.replaceWith(freshCard);
        } else {
          const card = createStoreProductCard(prod, idx);
          grid.appendChild(card);
        }
      });
      if (typeof filterProducts === 'function') {
        filterProducts();
      }
      loadProductSoldActivity();
    }

    if (arrivalsGrid) {
      const bestsellerIds = new Set(
        Array.from(document.querySelectorAll('.bestsellers-grid .product-card[data-id]'))
          .map(el => el.dataset.id)
          .filter(Boolean)
      );
      const freshFiltered = eligibleMain
        .filter(p => p && !bestsellerIds.has(p.id) && p.id !== 'couples-card-vault' && !/boudoir card vault|talk, flirt/i.test(p.title || ''))
        .sort((a, b) => {
          const timeB = Date.parse(b.updatedAt || b.updated_at || b.createdAt || b.created_at || 0) || 0;
          const timeA = Date.parse(a.updatedAt || a.updated_at || a.createdAt || a.created_at || 0) || 0;
          return timeB - timeA;
        });
      if (freshFiltered.length > 0) {
        arrivalsGrid.innerHTML = '';
        const itemsToShow = freshFiltered.slice(0, 8);
        itemsToShow.forEach((prod, idx) => {
          const card = createStoreProductCard(prod, idx);
          arrivalsGrid.appendChild(card);
        });
      }
      if (arrivalsSection) {
        arrivalsSection.style.display = 'block';
      }
    }
  }

  // 1. Immediate local render
  if (customProds.length > 0) {
    applyProducts(customProds);
  }

  // 2. Background sync with Supabase without polluting main Lagos grid with purged or Abuja products
  // Use a lightweight column list (never bulk-select image/media data URLs) and serve product
  // images through the on-demand /product-image endpoint instead.
  const supabaseImageUrl = (id, version = '') => '/product-image/' + encodeURIComponent(id) + (version ? '?v=' + encodeURIComponent(version) : '');
  const catalogColumns = 'id, title, category, badge, tagline, price, original_price, description, specs, in_stock, variants, sizes, region, is_abuja, updated_at';
  getSupabaseProducts(catalogColumns)
    .then((remoteProds) => {
    if (remoteProds && Array.isArray(remoteProds) && remoteProds.length > 0) {
      const shippingRow = remoteProds.find(rp => rp && (rp.id === '__shipping_config__' || rp.badge === '__CONFIG__'));
      if (shippingRow && Array.isArray(shippingRow.variants)) {
        syncCustomShippingZonesToCheckout(shippingRow.variants);
      }
      const deletedRemoteIds = new Set(
        remoteProds
          .filter(rp => rp && (rp.badge === '__DELETED__' || rp.region === 'deleted'))
          .map(rp => rp.id)
      );
      if (deletedRemoteIds.size > 0) {
        deletedRemoteIds.forEach((delId) => {
          PURGED_PRODUCT_IDS.push(delId);
          document.querySelectorAll(`.product-card[data-id="${delId}"]`).forEach(el => el.remove());
        });
        customProds = customProds.filter(p => p && !deletedRemoteIds.has(p.id));
        try {
          localStorage.setItem('thetoysvirago_custom_products', JSON.stringify(customProds));
        } catch (_) {}
      }
      const cleanRemote = remoteProds.filter(rp => rp && rp.badge !== '__CONFIG__' && rp.id !== '__shipping_config__' && !PURGED_PRODUCT_IDS.includes(rp.id) && !deletedRemoteIds.has(rp.id));
      // Keep local products that are not in this lightweight read result (e.g. a just-uploaded
      // product pending cache/RLS visibility). Only explicit delete markers remove products.
      const localById = new Map(customProds.map(p => [p.id, p]));
      const isLocalHost = typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
      const mappedRemote = cleanRemote.map(rp => {
        const localPrev = localById.get(rp.id);
        const normalizedCategory = String(rp.category || 'toys').trim().toLowerCase();
        const isAbuja = Boolean(rp.region === 'abuja' || rp.isAbuja === true || rp.is_abuja === true || /abuja/i.test(rp.badge || '') || /abuja/i.test(rp.tagline || ''));
        const resolvedImg = (isLocalHost && localPrev?.img && localPrev.img.startsWith('data:'))
          ? localPrev.img
          : supabaseImageUrl(rp.id, rp.updated_at || '');
        const resolvedMedia = (isLocalHost && Array.isArray(localPrev?.media) && localPrev.media.length > 0)
          ? localPrev.media
          : [{ type: 'image', src: resolvedImg, label: rp.title }];
        return {
          id: rp.id,
          isRemote: true,
          updatedAt: rp.updated_at || '',
          title: rp.title,
          category: normalizedCategory,
          sku: normalizedCategory ? `${normalizedCategory.toUpperCase()} · ${rp.id.slice(0, 4)}` : 'VAULT · 01',
          badge: rp.badge || (isAbuja ? 'ABUJA EXCLUSIVE' : 'STORE DROP'),
          tagline: rp.tagline || '',
          region: isAbuja ? 'abuja' : (rp.region || 'all'),
          isAbuja: isAbuja,
          price: Number(rp.price) || 0,
          priceStr: '₦' + Number(rp.price).toLocaleString(),
          originalPrice: rp.original_price ? Number(rp.original_price) : null,
          img: resolvedImg,
          desc: rp.description || '',
          specs: Array.isArray(rp.specs) ? rp.specs.map(s => {
            let lbl = '';
            let val = '';
            if (s && typeof s === 'object') {
              lbl = String(s.label || 'Feature').trim().replace(/:+$/, '').trim();
              val = String(s.value || '').trim();
            } else {
              const str = String(s || '').trim();
              const colonIdx = str.indexOf(':');
              lbl = colonIdx !== -1 ? str.slice(0, colonIdx).trim().replace(/:+$/, '').trim() : 'Feature';
              val = colonIdx !== -1 ? str.slice(colonIdx + 1).trim() : str;
            }
            if (lbl) {
              const lowLbl = lbl.toLowerCase();
              while (true) {
                const cIdx = val.indexOf(':');
                if (cIdx === -1 || val.slice(0, cIdx).trim().toLowerCase() !== lowLbl) break;
                val = val.slice(cIdx + 1).trim();
              }
            }
            return { label: lbl || 'Feature', value: val };
          }).filter(x => x.value) : [],
          variants: Array.isArray(rp.variants) ? rp.variants.map(v => {
            const hasCustom = Boolean(v.hasCustomPrice || (typeof v.price === 'number' && v.price > 0 && v.price !== Number(rp.price)));
            return {
              name: v.name,
              price: hasCustom ? Number(v.price) : Number(rp.price),
              priceStr: hasCustom ? (v.priceStr || `₦${Number(v.price).toLocaleString()}`) : '',
              hasCustomPrice: hasCustom,
              color: v.color || '',
              img: v.img || ''
            };
          }) : [],
          sizes: Array.isArray(rp.sizes) ? rp.sizes : (normalizedCategory === 'lingerie' ? ['S', 'M', 'L'] : []),
          media: resolvedMedia,
          material: 'Body-Safe Luxury Materials',
          acoustics: 'Discreet Sensation',
          inStock: rp.in_stock !== false
        };
      });
      const remoteById = new Map(mappedRemote.map(p => [p.id, p]));
      const preservedLocal = customProds.filter(p => p && !remoteById.has(p.id) && !deletedRemoteIds.has(p.id) && !PURGED_PRODUCT_IDS.includes(p.id));
      customProds = [...mappedRemote, ...preservedLocal];
      customProds.sort((a, b) => (Date.parse(b.updatedAt || b.updated_at || b.createdAt || b.created_at || 0) || 0) - (Date.parse(a.updatedAt || a.updated_at || a.createdAt || a.created_at || 0) || 0));
      try {
        localStorage.setItem('thetoysvirago_custom_products', JSON.stringify(customProds));
      } catch (e) {}
      if (arrivalsGrid) {
        arrivalsGrid.querySelectorAll('.ttv-skeleton-card').forEach(el => el.remove());
      }
      applyProducts(customProds);
      if (typeof filterProducts === 'function') {
        filterProducts(false);
      }
      if (typeof window.renderSavedItemsPage === 'function') {
        window.renderSavedItemsPage();
      }
    }
  }).catch((e) => {
    if (arrivalsGrid) {
      arrivalsGrid.querySelectorAll('.ttv-skeleton-card').forEach(el => el.remove());
    }
    console.info('[Supabase] Live sync notice:', e.message);
  });

  if (arrivalsGrid && arrivalsGrid.children.length === 0) {
    arrivalsGrid.innerHTML = Array.from({ length: 4 }, () => `
      <div class="ttv-skeleton-card" aria-hidden="true">
        <div class="ttv-skeleton-box" style="width:100%;aspect-ratio:4/5;"></div>
        <div class="ttv-skeleton-box" style="width:72%;height:14px;"></div>
        <div class="ttv-skeleton-box" style="width:45%;height:12px;"></div>
        <div class="ttv-skeleton-box" style="width:100%;height:34px;"></div>
      </div>
    `).join('');
  }
}

if (typeof window !== 'undefined') {
  window.refreshProductsCatalog = initCustomCatalogProducts;
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initCustomCatalogProducts);
  } else {
    initCustomCatalogProducts();
  }
}


// ================= BULLETPROOF BACKGROUND SCROLL LOCK (PRESERVES SCROLL POSITION & LOCKS HTML/BODY) =================
let savedScrollY = 0;
let isScrollLocked = false;

function updateBodyScrollLock() {
  const modalOverlays = document.querySelectorAll(
    '.modal-overlay, .drawer-overlay, .admin-gate-overlay, .supabase-modal-overlay, #checkout-modal, #quick-view-modal, #confession-modal'
  );
  let isAnyModalOpen = document.body.classList.contains('cart-open') || document.documentElement.classList.contains('cart-open');
  modalOverlays.forEach((el) => {
    if (
      !el.hasAttribute('hidden') &&
      el.style.display !== 'none' &&
      window.getComputedStyle(el).display !== 'none'
    ) {
      isAnyModalOpen = true;
    }
  });

  if (isAnyModalOpen) {
    if (!isScrollLocked) {
      savedScrollY = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
      isScrollLocked = true;
      document.documentElement.classList.add('modal-open');
      document.body.classList.add('modal-open');
    }
  } else {
    if (isScrollLocked) {
      isScrollLocked = false;
      document.documentElement.classList.remove('modal-open');
      document.body.classList.remove('modal-open');
      window.scrollTo(0, savedScrollY);
    }
  }
}

// Global helper functions
window.lockBodyScroll = function() {
  if (!isScrollLocked) {
    savedScrollY = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    isScrollLocked = true;
    document.documentElement.classList.add('modal-open');
    document.body.classList.add('modal-open');
  }
};

window.unlockBodyScroll = function() {
  updateBodyScrollLock();
};

const scrollLockObserver = new MutationObserver(() => {
  updateBodyScrollLock();
});

function initScrollLockObservers() {
  const targets = document.querySelectorAll(
    '.modal-overlay, .drawer-overlay, .admin-gate-overlay, .supabase-modal-overlay'
  );
  targets.forEach((target) => {
    scrollLockObserver.observe(target, {
      attributes: true,
      attributeFilter: ['style', 'hidden', 'class']
    });

    // Prevent background touch scrolling when touching backdrop
    target.addEventListener('touchmove', (e) => {
      if (e.target === target) {
        e.preventDefault();
      }
    }, { passive: false });
  });

  updateBodyScrollLock();
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', initScrollLockObservers);
} else {
  initScrollLockObservers();
}

// ================= THREE-REEL VISUAL EXPERIENCE CONTROLLER =================
function initThreeReels() {
  const container = document.getElementById('three-reels');
  if (!container) return;

  const eagerImages = Array.from(container.querySelectorAll('img[loading="eager"]'));
  if (eagerImages.length === 0) {
    container.classList.add('reels-active');
    return;
  }

  let loadedCount = 0;
  const targetCount = eagerImages.length;

  const onImageReady = () => {
    loadedCount++;
    if (loadedCount >= targetCount) {
      container.classList.add('reels-active');
    }
  };

  eagerImages.forEach((img) => {
    if (img.complete && img.naturalHeight !== 0) {
      onImageReady();
    } else {
      img.addEventListener('load', onImageReady, { once: true });
      img.addEventListener('error', onImageReady, { once: true });
    }
  });

  // Smooth safety fallback after 1200ms
  setTimeout(() => {
    container.classList.add('reels-active');
  }, 1200);
}

// ================= STORE POLICIES MODAL CONTROLLER =================
function initPolicyModal() {
  const modal = document.getElementById('policy-modal');
  const btnClose = document.getElementById('btn-close-policy');
  const tabs = document.querySelectorAll('.policy-tab');
  const panels = document.querySelectorAll('.policy-panel');

  function openPolicy(tabKey = 'terms') {
    if (!modal) return;
    tabs.forEach(t => {
      const isActive = t.dataset.tab === tabKey;
      t.classList.toggle('active', isActive);
      t.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    panels.forEach(p => {
      p.classList.toggle('active', p.id === `policy-panel-${tabKey}`);
    });
    modal.removeAttribute('hidden');
    modal.style.display = 'flex';
  }

  function closePolicy() {
    if (!modal) return;
    modal.setAttribute('hidden', '');
    modal.style.display = 'none';
  }

  // Bind footer buttons & legal links
  document.querySelectorAll('.policy-trigger-btn, .policy-legal-link').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const tab = btn.dataset.policy || 'terms';
      openPolicy(tab);
    });
  });

  const coPolicyAgreeEl = document.getElementById('co-policy-agree');
  const coPolicyConsentEl = document.getElementById('co-policy-consent');
  if (coPolicyAgreeEl && coPolicyConsentEl) {
    coPolicyAgreeEl.addEventListener('change', () => {
      if (coPolicyAgreeEl.checked) coPolicyConsentEl.classList.remove('is-missing');
    });
  }

  if (btnClose) {
    btnClose.addEventListener('click', closePolicy);
  }

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closePolicy();
    });
  }

  // Tab click listeners
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      openPolicy(tab.dataset.tab);
    });
  });

  // Note: ESC key is handled centrally by the topmost-overlay handler in main.js

  // Check URL hash for direct links (e.g., #policy-shipping)
  const hash = (window.location.hash || '').toLowerCase();
  if (hash.includes('policy') || hash.includes('terms') || hash.includes('shipping') || hash.includes('return') || hash.includes('refund')) {
    let target = 'terms';
    if (hash.includes('shipping')) target = 'shipping';
    else if (hash.includes('return')) target = 'returns';
    else if (hash.includes('refund')) target = 'refunds';
    openPolicy(target);
  }
}

// ── DISCREET TOY FINDER MATCHER ──
const TOY_FINDER_CATALOG = [
  {
    id: 'product-rose',
    title: 'The Rose',
    sku: 'SUCTION · 01',
    price: 35000,
    priceStr: '₦35,000',
    img: '/assets/product-rose.webp',
    desc: 'Whisper-quiet air suction with velvety medical-grade silicone.',
    badge: 'AIR-PULSE',
    tags: ['solo-her', 'suction', 'quiet', 'beginner']
  },
  {
    id: 'sucking-rabbit',
    title: 'The Sucking Rabbit',
    sku: 'DUAL · 05',
    price: 35000,
    priceStr: '₦35,000',
    img: '/assets/sucking-rabbit.webp',
    desc: 'Dual air-pulse clitoral suction paired with deep ribbed G-spot stimulation.',
    badge: 'BESTSELLER',
    tags: ['solo-her', 'together', 'powerful', 'suction', 'seasoned']
  },
  {
    id: 'rabbit-cock-ring',
    title: 'The Apex Ring',
    sku: 'COUPLES · 02',
    price: 24000,
    priceStr: '₦24,000',
    img: '/assets/rabbit-cock-ring.webp',
    desc: 'Dual-stimulation vibrating ring engineered for sustained endurance and shared contact.',
    badge: 'STAMINA & BUZZ',
    tags: ['solo-him', 'together', 'powerful', 'beginner', 'seasoned']
  },
  {
    id: 'african-brute',
    title: 'African Brute Tonic',
    sku: 'WELLNESS · 02',
    price: 27000,
    priceStr: '₦27,000',
    img: '/assets/african-brute.webp',
    desc: 'Botanical stamina elixir formulated with 8 bio-active aphrodisiac extracts.',
    badge: 'HERBAL STAMINA',
    tags: ['solo-him', 'together', 'powerful', 'beginner', 'seasoned']
  },
  {
    id: 'rose-jump-egg-kit',
    title: 'Rose Jump Egg Duo',
    sku: 'REMOTE · 09',
    price: 32000,
    priceStr: '₦32,000',
    img: '/assets/rose-jump-egg-kit.webp',
    desc: 'Dual-speed discreet egg bullet with wireless remote control.',
    badge: 'REMOTE CONTROL',
    tags: ['solo-her', 'together', 'quiet', 'beginner']
  }
];

function initToyFinder() {
  const container = document.getElementById('toy-finder');
  const resultsContainer = document.getElementById('toy-finder-results');
  if (!container || !resultsContainer) return;

  const currentChoices = {
    recipient: 'solo-her',
    vibe: 'suction',
    level: 'beginner'
  };

  function renderFinderMatches() {
    resultsContainer.style.opacity = '0.4';

    const scored = TOY_FINDER_CATALOG.map((item) => {
      let score = 0;
      if (item.tags.includes(currentChoices.recipient)) score += 4;
      if (item.tags.includes(currentChoices.vibe)) score += 3;
      if (item.tags.includes(currentChoices.level)) score += 2;
      return { item, score };
    });

    scored.sort((a, b) => b.score - a.score);
    const topMatches = scored.slice(0, 3).map(s => s.item);

    setTimeout(() => {
      resultsContainer.innerHTML = topMatches.map(p => {
        const finderBadge = normalizeValueBadge(p.badge, true);
        return `
        <article class="product-card" data-category="toys" data-id="${p.id}" style="background: #121215; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; overflow: hidden; display: flex; flex-direction: column;">
          <div class="product-img-wrap" style="position: relative; aspect-ratio: 1/1; background: #08080a; overflow: hidden;">
            ${finderBadge ? `<span class="product-badge ruby-badge" style="position: absolute; top: 12px; left: 12px; z-index: 2; background: #9f1239; color: #fff; font-size: 10px; font-weight: 800; padding: 4px 8px; border-radius: 4px; letter-spacing: 0.05em;">${finderBadge}</span>` : ''}
            <img src="${p.img}" alt="${p.title}" class="product-img" loading="lazy" decoding="async" style="width: 100%; height: 100%; object-fit: cover;" />
            <div class="product-overlay" style="position: absolute; inset: 0; background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.2s ease;">
              <button class="btn-quick-view" data-product="${p.id}" style="border-radius: 8px !important; background: #ffffff; color: #0c0c0e; border: none; padding: 8px 16px; font-weight: 700; font-size: 12px; cursor: pointer;">Quick Look</button>
            </div>
          </div>
          <div class="product-body" style="padding: 16px; display: flex; flex-direction: column; flex-grow: 1;">
            <h3 class="product-name" style="font-size: 16px; font-weight: 700; color: #ffffff; margin: 0 0 4px;">${p.title}</h3>
            <div class="product-top" style="display: flex; justify-content: flex-start; align-items: center; margin-bottom: 8px;">
              <span class="product-price" style="font-weight: 800; font-size: 15px; color: #ffffff;">${p.priceStr}</span>
            </div>
            <p class="product-line" style="font-size: 12px; color: rgba(255,255,255,0.65); line-height: 1.45; margin: 0 0 16px; flex-grow: 1;">${p.desc}</p>
            <button class="btn btn-black btn-block btn-add-cart"
              style="border-radius: 8px !important; background: #ffffff !important; color: #0c0c0e !important; border: 1px solid rgba(255,255,255,0.2) !important; font-weight: 700; padding: 9px 14px; font-size: 12px; min-height: 38px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%;"
              data-id="${p.id}" data-title="${p.title}"
              data-price="${p.price}" data-pricestr="${p.priceStr}" data-img="${p.img}">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 5v14M5 12h14"/></svg>
              Add to Cart
            </button>
          </div>
        </article>
      `; }).join('');

      resultsContainer.style.opacity = '1';

      resultsContainer.querySelectorAll('.product-img-wrap').forEach(wrap => {
        const overlay = wrap.querySelector('.product-overlay');
        if (overlay) {
          wrap.addEventListener('mouseenter', () => overlay.style.opacity = '1');
          wrap.addEventListener('mouseleave', () => overlay.style.opacity = '0');
        }
      });
    }, 120);
  }

  container.querySelectorAll('.finder-chip').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const parentGroup = btn.closest('.finder-options');
      if (!parentGroup) return;
      const groupName = parentGroup.dataset.group;
      const val = btn.dataset.val;

      parentGroup.querySelectorAll('.finder-chip').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      currentChoices[groupName] = val;
      renderFinderMatches();
    });
  });

  renderFinderMatches();
}

// ── GIFT SECTION TOYS SHUFFLER ──
const GIFT_SECTION_POOL = [
  {
    id: 'product-rose',
    title: 'The Rose',
    price: 25000,
    priceStr: '₦25,000',
    img: '/assets/product-rose.webp',
    curation: 'Air-Pulse Suction',
    witty: 'Whisper-quiet air waves and velvety soft touch. Pure, effortless calm.'
  },
  {
    id: 'sucking-rabbit',
    title: 'The Sucking Rabbit',
    price: 35000,
    priceStr: '₦35,000',
    img: '/assets/sucking-rabbit.webp',
    curation: 'Dual Stimulation',
    witty: 'Targeted clitoral air suction paired with deep, rhythmic vibration for full-body release.'
  },
  {
    id: 'sceptre-wand',
    title: 'The Mini Wand',
    price: 15000,
    priceStr: '₦15,000',
    img: '/assets/product-wand.webp',
    curation: 'Pocket Sized',
    witty: 'Compact, travel-ready rumble. Instant tension relief whenever needed.'
  },
  {
    id: 'pulsating-rose',
    title: 'Pulsating Rose',
    price: 35000,
    priceStr: '₦35,000',
    img: '/assets/rose-pair-duo.webp',
    curation: 'Dual Pleasure',
    witty: 'Dual oral sensation options sculpted into a blooming rose silhouette.'
  },
  {
    id: 'rabbit-cock-ring',
    title: 'Rabbit Cock Ring',
    price: 25000,
    priceStr: '₦25,000',
    img: '/assets/rabbit-cock-ring.webp',
    curation: 'Couples & Solo',
    witty: 'Flexible velvet silicone with dual motors for thrilling shared sensations.'
  },
  {
    id: 'lipstick-vibe',
    title: 'Lipstick Vibe',
    price: 22000,
    priceStr: '₦22,000',
    img: '/assets/lipstick-hand.webp',
    curation: 'Stealth Beauty',
    witty: 'Chic designer lipstick silhouette. Toss into any handbag without a second glance.'
  },
  {
    id: 'pocket-bullet',
    title: 'Velvet Pocket Bullet',
    price: 15000,
    priceStr: '₦15,000',
    img: '/assets/bullet-vibe-all-colors.webp',
    curation: 'Discreet Bullet',
    witty: 'Compact velvety bullet vibe with 10 intense vibration speeds.'
  },
  {
    id: 'contour-bullet-6inch',
    title: 'Heart Bullet 6"',
    price: 18000,
    priceStr: '₦18,000',
    img: '/assets/bullet-6inch-in-hand.webp',
    curation: 'Extended Reach',
    witty: 'Slender 6-inch reach capped with a mirror chrome crown and tactile heart control.'
  },
  {
    id: 'sleek-bullet-7inch',
    title: 'Sleek Bullet 7"',
    price: 20000,
    priceStr: '₦20,000',
    img: '/assets/bullet-7inch-metallic-pair.webp',
    curation: 'Luxury Metallic',
    witty: 'Extended 7-inch luxury metallic wand delivering high-velocity deep rumbling waves.'
  },
  {
    id: 'rose-jump-egg',
    title: 'Rose Jump Egg',
    price: 28000,
    priceStr: '₦28,000',
    img: '/assets/rose-jump-egg-kit.webp',
    curation: 'App Controlled',
    witty: 'Discreet jump egg with retrieval tail and long-distance smartphone control.'
  },
  {
    id: 'thrusting-dildo',
    title: 'Kinetic Thrusting Shaft',
    price: 45000,
    priceStr: '₦45,000',
    img: '/assets/thrusting-dildo-duo.webp',
    curation: 'Motorized Power',
    witty: 'High-torque reciprocating thrusting mechanics and deep vibration controlled by remote.'
  }
];

function initGiftMobileToggle() {
  // Use global delegation so clicks are 100% reliable on mobile tap/touch
  if (window._giftToggleAttached) return;
  window._giftToggleAttached = true;

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('#btn-toggle-gift-picks, .btn-toggle-gift-picks');
    if (!btn) return;
    
    e.preventDefault();
    e.stopPropagation();

    const picksCol = document.getElementById('gift-single-picks-col');
    if (!picksCol) return;

    const isCollapsed = picksCol.classList.contains('is-collapsed');
    if (isCollapsed) {
      picksCol.classList.remove('is-collapsed');
      btn.classList.add('is-open');
      btn.setAttribute('aria-expanded', 'true');
      const textSpan = btn.querySelector('.gift-toggle-text');
      if (textSpan) textSpan.textContent = 'Collapse Gift Ideas';
    } else {
      picksCol.classList.add('is-collapsed');
      btn.classList.remove('is-open');
      btn.setAttribute('aria-expanded', 'false');
      const textSpan = btn.querySelector('.gift-toggle-text');
      if (textSpan) textSpan.textContent = 'Show More Gift Ideas';
    }
  });
}

function initGiftSectionShuffle() {
  const container = document.getElementById('gift-single-picks-col');
  if (!container) return;

  // Shuffle pool using Fisher-Yates and pick 3 unique items
  const poolCopy = [...GIFT_SECTION_POOL];
  for (let i = poolCopy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [poolCopy[i], poolCopy[j]] = [poolCopy[j], poolCopy[i]];
  }
  const selectedPicks = poolCopy.slice(0, 3);

  const cardsHtml = selectedPicks.map(p => `
    <article class="gift-pick-card product-card" data-id="${p.id}">
      <div class="gift-pick-thumb-wrap">
        <img src="${p.img}" alt="${p.title}" class="gift-pick-thumb" loading="lazy" />
      </div>
      <div class="gift-pick-body">
        <div class="gift-pick-top">
          <h3 class="gift-pick-name">${p.title}</h3>
          <span class="gift-pick-price">${p.priceStr}</span>
        </div>
        <div class="gift-pick-action">
          <button type="button" class="btn btn-add-cart"
            style="border-radius: 8px !important; background: #ffffff !important; color: #0c0c0e !important; border: 1px solid rgba(255,255,255,0.2) !important; font-weight: 700; padding: 9px 14px; font-size: 12px; min-height: 38px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px;"
            data-id="${p.id}" data-title="${p.title}" data-price="${p.price}" data-pricestr="${p.priceStr}" data-img="${p.img}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="20 12 20 22 4 22 4 12"></polyline><rect x="2" y="7" width="20" height="5"></rect><line x1="12" y1="22" x2="12" y2="7"></line><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path></svg>
            Send as Gift
          </button>
          <button type="button" class="btn-quick-view" data-product="${p.id}"
            style="border-radius: 8px !important; background: transparent; color: rgba(255,255,255,0.7); border: 1px solid rgba(255,255,255,0.15); padding: 8px 12px; font-size: 11.5px; font-weight: 600; cursor: pointer;">
            Quick Look
          </button>
        </div>
      </div>
    </article>
  `).join('');

  container.innerHTML = cardsHtml + `
    <button type="button" class="btn-toggle-gift-picks" id="btn-toggle-gift-picks" aria-expanded="false">
      <span class="gift-toggle-text">Show More Gift Ideas</span>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"></polyline></svg>
    </button>
  `;

  initGiftMobileToggle();
}

function attachWishlistHeartToCard(card) {
  if (typeof window.attachWishlistHeartToCard === 'function') {
    window.attachWishlistHeartToCard(card);
  }
}

function initUxEnhancements() {
  // 1. Active navigation aria-current highlight
  const syncActiveNavLink = () => {
    const path = (window.location.pathname || '/').toLowerCase();
    const hash = (window.location.hash || '').toLowerCase();
    document.querySelectorAll('#nav-dropdown a.dropdown-link').forEach((link) => {
      const href = (link.getAttribute('href') || '').toLowerCase();
      const isHome = (path === '/' || path.endsWith('/index.html')) && href === '/' && hash !== '#faq';
      const isFaq = (path === '/' || path.endsWith('/index.html')) && hash === '#faq' && href.endsWith('#faq');
      const isAbuja = path.includes('/products') && hash === '#abuja' && href.endsWith('#abuja');
      const isShop = path.includes('/products') && hash !== '#abuja' && href.includes('/products.html') && !href.includes('#');
      const isSaved = path.includes('/saved') && href.includes('/saved.html');
      const isBlog = (path.includes('/blog') || path.includes('/journal')) && href === '/blog';
      if (isHome || isFaq || isAbuja || isShop || isSaved || isBlog) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };
  syncActiveNavLink();
  window.addEventListener('hashchange', syncActiveNavLink);

  // 2. Private Wishlist Hearts + Top Nav Saved Link + Shop Saved Filter + Saved Items Page Sync
  const syncSavedFilterUi = () => {
    const count = wishlistIds.size;
    const btnSaved = document.getElementById('btn-saved-filter');
    const countSaved = document.getElementById('saved-filter-count');
    if (countSaved) {
      countSaved.textContent = String(count);
      countSaved.classList.toggle('is-zero', count === 0);
    }
    if (btnSaved) {
      btnSaved.style.display = 'inline-flex';
    }
    const navSavedCount = document.getElementById('nav-saved-count');
    const navSavedLink = document.getElementById('nav-saved-link');
    if (navSavedCount) {
      navSavedCount.textContent = String(count);
      navSavedCount.classList.toggle('is-empty', count === 0);
    }
    if (navSavedLink) {
      navSavedLink.classList.toggle('has-items', count > 0);
    }
    document.querySelectorAll('.btn-wishlist-heart').forEach((btn) => {
      const saved = wishlistIds.has(btn.dataset.wishlistId || '');
      btn.classList.toggle('is-saved', saved);
      btn.setAttribute('aria-pressed', String(saved));
      btn.title = saved ? 'Remove from saved' : 'Save for later';
    });
  };

  let cachedBaseCatalogMap = null;
  async function loadBaseCatalogFallback() {
    if (cachedBaseCatalogMap) return cachedBaseCatalogMap;
    cachedBaseCatalogMap = new Map();
    try {
      const res = await fetch('/base-catalog-data.json');
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list)) {
          list.forEach((p) => { if (p && p.id) cachedBaseCatalogMap.set(p.id, p); });
        }
      }
    } catch (_) {}
    return cachedBaseCatalogMap;
  }

  async function renderSavedItemsPage() {
    const grid = document.getElementById('saved-items-grid');
    const emptyEl = document.getElementById('saved-empty-state');
    const countEl = document.getElementById('saved-page-count');
    const clearBtn = document.getElementById('btn-clear-saved-page');
    if (!grid || !emptyEl) return;

    wishlistIds = getWishlistIds();
    const PURGED_SAVED_IDS = new Set([
      'sweet-hammer-vibe', 'escapade-expert-dildo', 'dual-rose-stem-vibe', 'motorized-dual-cock-ring',
      'crystal-dual-dildo', 'crystal-glass-bubble-plugs', 'crystal-glass-plugs',
      'noir-chantilly-teddy', 'scarlet-silk-chemise', 'couples-card-vault',
      'heart-print-chemise-3267', 'teal-mini'
    ]);
    let pruned = false;
    PURGED_SAVED_IDS.forEach((pid) => {
      if (wishlistIds.delete(pid)) pruned = true;
    });
    if (pruned) saveWishlistIds(wishlistIds);
    syncSavedFilterUi();

    const ids = Array.from(wishlistIds);
    if (ids.length === 0) {
      grid.innerHTML = '';
      grid.setAttribute('hidden', '');
      grid.style.display = 'none';
      emptyEl.removeAttribute('hidden');
      emptyEl.style.display = 'block';
      if (countEl) { countEl.setAttribute('hidden', ''); countEl.style.display = 'none'; }
      if (clearBtn) { clearBtn.setAttribute('hidden', ''); clearBtn.style.display = 'none'; }
      return;
    }

    const customById = new Map();
    try {
      const stored = JSON.parse(localStorage.getItem('thetoysvirago_custom_products') || '[]');
      if (Array.isArray(stored)) {
        stored.forEach((p) => { if (p && p.id && p.badge !== '__DELETED__' && p.region !== 'deleted') customById.set(p.id, p); });
      }
    } catch (_) {}

    const resolvedById = new Map();
    const missingIds = [];
    ids.forEach((id) => {
      const prod = customById.get(id) || PRODUCT_DATABASE[id];
      if (prod && prod.badge !== '__DELETED__' && prod.region !== 'deleted') {
        resolvedById.set(id, { ...prod, id: prod.id || id });
      } else {
        missingIds.push(id);
      }
    });

    if (missingIds.length > 0) {
      const baseMap = await loadBaseCatalogFallback();
      const stillMissing = [];
      missingIds.forEach((id) => {
        const prod = baseMap.get(id);
        if (prod) resolvedById.set(id, { ...prod, id: prod.id || id });
        else stillMissing.push(id);
      });

      if (stillMissing.length > 0 && typeof getSupabaseProducts === 'function') {
        try {
          const cloudProds = await getSupabaseProducts();
          if (Array.isArray(cloudProds)) {
            const cloudMap = new Map();
            cloudProds.forEach((cp) => {
              if (cp && cp.id && cp.badge !== '__DELETED__' && cp.region !== 'deleted' && cp.badge !== '__CONFIG__') {
                cloudMap.set(cp.id, cp);
              }
            });
            stillMissing.forEach((id) => {
              const cp = cloudMap.get(id);
              if (cp) {
                resolvedById.set(id, {
                  ...cp,
                  id: cp.id,
                  img: cp.img || cp.image || '/assets/product-rose.webp',
                  inStock: cp.inStock !== false && cp.in_stock !== false
                });
              }
            });
          }
        } catch (_) {}
      }
    }

    const resolved = ids.map((id) => resolvedById.get(id)).filter(Boolean);

    if (resolved.length === 0) {
      grid.innerHTML = '';
      grid.setAttribute('hidden', '');
      grid.style.display = 'none';
      emptyEl.removeAttribute('hidden');
      emptyEl.style.display = 'block';
      if (countEl) { countEl.setAttribute('hidden', ''); countEl.style.display = 'none'; }
      if (clearBtn) { clearBtn.setAttribute('hidden', ''); clearBtn.style.display = 'none'; }
      return;
    }

    emptyEl.setAttribute('hidden', '');
    emptyEl.style.display = 'none';
    grid.removeAttribute('hidden');
    grid.style.display = '';
    grid.innerHTML = '';
    resolved.forEach((prod, idx) => {
      const card = createStoreProductCard(prod, idx);
      const href = `/products/${encodeURIComponent(prod.id)}`;
      const imgEl = card.querySelector('.product-img');
      if (imgEl && !imgEl.closest('a')) {
        const link = document.createElement('a');
        link.href = href;
        link.className = 'product-detail-img-link';
        link.setAttribute('aria-label', `View ${prod.title || 'product'}`);
        imgEl.parentNode.insertBefore(link, imgEl);
        link.appendChild(imgEl);
      }
      const nameEl = card.querySelector('.product-name');
      if (nameEl && !nameEl.querySelector('a')) {
        const link = document.createElement('a');
        link.href = href;
        link.className = 'product-detail-name-link';
        link.textContent = nameEl.textContent;
        nameEl.textContent = '';
        nameEl.appendChild(link);
      }
      grid.appendChild(card);
      if (typeof window.attachWishlistHeartToCard === 'function') {
        window.attachWishlistHeartToCard(card);
      }
    });

    if (countEl) {
      countEl.textContent = `${resolved.length} ${resolved.length === 1 ? 'piece' : 'pieces'}`;
      countEl.removeAttribute('hidden');
      countEl.style.display = 'inline-flex';
    }
    if (clearBtn) {
      clearBtn.removeAttribute('hidden');
      clearBtn.style.display = 'inline-flex';
    }
  }

  window.renderSavedItemsPage = renderSavedItemsPage;
  window.addEventListener('pageshow', () => {
    wishlistIds = getWishlistIds();
    syncSavedFilterUi();
    if (document.getElementById('saved-items-grid')) renderSavedItemsPage();
  });
  window.addEventListener('storage', (e) => {
    if (e && e.key && e.key !== 'ttv_wishlist_ids') return;
    wishlistIds = getWishlistIds();
    syncSavedFilterUi();
    if (document.getElementById('saved-items-grid')) renderSavedItemsPage();
  });
  const clearSavedPageBtn = document.getElementById('btn-clear-saved-page');
  if (clearSavedPageBtn) {
    clearSavedPageBtn.addEventListener('click', () => {
      wishlistIds.clear();
      saveWishlistIds(wishlistIds);
      syncSavedFilterUi();
      renderSavedItemsPage();
      showToast('Cleared saved items');
    });
  }

  window.attachWishlistHeartToCard = function attachHeart(card) {
    if (!card) return;
    const prodId = card.dataset.id || card.querySelector('.btn-quick-view')?.dataset.product;
    const wrap = card.querySelector('.product-img-wrap');
    if (!prodId || !wrap || wrap.querySelector('.btn-wishlist-heart')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-wishlist-heart';
    btn.dataset.wishlistId = prodId;
    const isSaved = wishlistIds.has(prodId);
    btn.classList.toggle('is-saved', isSaved);
    btn.setAttribute('aria-label', 'Save item for later');
    btn.setAttribute('aria-pressed', String(isSaved));
    btn.title = isSaved ? 'Remove from saved' : 'Save for later';
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (wishlistIds.has(prodId)) {
        wishlistIds.delete(prodId);
        showToast('Removed from saved');
      } else {
        wishlistIds.add(prodId);
        showToast('Saved for later');
      }
      saveWishlistIds(wishlistIds);
      syncSavedFilterUi();
      if (currentFilters.savedOnly && typeof filterProducts === 'function') {
        filterProducts(true);
      }
      if (document.getElementById('saved-items-grid')) {
        renderSavedItemsPage();
      }
    });
    wrap.appendChild(btn);
  };

  document.querySelectorAll('.product-card').forEach((card) => window.attachWishlistHeartToCard(card));
  syncSavedFilterUi();

  // Wire Quick Look Save Heart button (#qv-btn-wishlist)
  const qvBtnWishlist = document.getElementById('qv-btn-wishlist');
  if (qvBtnWishlist) {
    qvBtnWishlist.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const prodId = qvBtnWishlist.dataset.wishlistId || currentQvProduct?.id || '';
      if (!prodId) return;
      if (wishlistIds.has(prodId)) {
        wishlistIds.delete(prodId);
        showToast('Removed from saved');
      } else {
        wishlistIds.add(prodId);
        showToast('Saved for later');
      }
      saveWishlistIds(wishlistIds);
      syncSavedFilterUi();
      if (currentFilters.savedOnly && typeof filterProducts === 'function') {
        filterProducts(true);
      }
      if (document.getElementById('saved-items-grid')) {
        renderSavedItemsPage();
      }
    });
  }

  if (document.getElementById('saved-items-grid')) {
    renderSavedItemsPage();
  }

  // 2b. Private On-Device Recently Viewed Strip (localStorage only)
  const RECENTLY_VIEWED_KEY = 'ttv_recently_viewed';
  function readRecentlyViewed() {
    try {
      const raw = JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) || '[]');
      return Array.isArray(raw) ? raw.filter((p) => p && p.id && p.title) : [];
    } catch (_) {
      return [];
    }
  }
  function renderRecentlyViewedStrip() {
    const section = document.getElementById('recently-viewed-section');
    const grid = document.getElementById('recently-viewed-grid');
    if (!section || !grid) return;
    const list = readRecentlyViewed().slice(0, 6);
    if (list.length === 0) {
      section.setAttribute('hidden', '');
      section.style.display = 'none';
      grid.innerHTML = '';
      return;
    }
    const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    grid.innerHTML = list.map((item) => {
      const priceTxt = item.priceStr || (Number(item.price) > 0 ? `₦${Number(item.price).toLocaleString()}` : '');
      return `<a href="/products/${encodeURIComponent(item.id)}" class="recently-viewed-card">
        <div class="recently-viewed-img-wrap">
          <img src="${esc(item.img || '/assets/product-rose.webp')}" alt="${esc(item.title)}" loading="lazy" decoding="async" />
        </div>
        <div class="recently-viewed-meta">
          <div class="recently-viewed-name">${esc(item.title)}</div>
          ${priceTxt ? `<div class="recently-viewed-price">${esc(priceTxt)}</div>` : ''}
        </div>
      </a>`;
    }).join('');
    section.removeAttribute('hidden');
    section.style.display = 'block';
  }
  window.recordRecentlyViewedProduct = function recordRecentlyViewed(item) {
    if (!item || !item.id || !item.title) return;
    const clean = {
      id: String(item.id),
      title: String(item.title),
      price: Number(item.price) || 0,
      priceStr: String(item.priceStr || (Number(item.price) > 0 ? `₦${Number(item.price).toLocaleString()}` : '')),
      img: String(item.img || '/assets/product-rose.webp')
    };
    const next = [clean, ...readRecentlyViewed().filter((x) => x.id !== clean.id)].slice(0, 6);
    try { localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next)); } catch (_) {}
    renderRecentlyViewedStrip();
  };
  const btnClearRecent = document.getElementById('btn-clear-recently-viewed');
  if (btnClearRecent) {
    btnClearRecent.addEventListener('click', () => {
      try { localStorage.removeItem(RECENTLY_VIEWED_KEY); } catch (_) {}
      renderRecentlyViewedStrip();
      showToast('Recently viewed cleared');
    });
  }
  renderRecentlyViewedStrip();

  // 3. Header Search Shortcut & Live Quick Search Modal
  const btnSearchNav = document.getElementById('btn-search-nav');
  const quickSearchModal = document.getElementById('quick-search-modal');
  const btnCloseQuickSearch = document.getElementById('btn-close-quick-search');
  const quickSearchForm = document.getElementById('quick-search-form');
  const quickSearchInput = document.getElementById('quick-search-input');
  const quickSearchResults = document.getElementById('quick-search-results');
  const quickSearchTags = document.getElementById('qs-quick-tags');

  async function buildQuickSearchPool() {
    const byId = new Map();
    try {
      const stored = JSON.parse(localStorage.getItem('thetoysvirago_custom_products') || '[]');
      if (Array.isArray(stored)) stored.forEach((p) => { if (p && p.id && p.title) byId.set(p.id, p); });
    } catch (_) {}
    if (typeof PRODUCT_DATABASE !== 'undefined' && PRODUCT_DATABASE) {
      Object.entries(PRODUCT_DATABASE).forEach(([k, p]) => {
        if (p && p.title && !byId.has(p.id || k)) byId.set(p.id || k, { ...p, id: p.id || k });
      });
    }
    const baseMap = await loadBaseCatalogFallback();
    baseMap.forEach((p, id) => { if (!byId.has(id)) byId.set(id, p); });
    return Array.from(byId.values()).filter((p) => p && p.id && p.title && p.id !== 'product-rose');
  }

  let qsPoolPromise = null;
  function renderLiveQuickSearch(rawQuery) {
    if (!quickSearchResults) return;
    const q = String(rawQuery || '').trim().toLowerCase();
    if (!q) {
      quickSearchResults.hidden = true;
      quickSearchResults.style.display = 'none';
      quickSearchResults.innerHTML = '';
      if (quickSearchTags) quickSearchTags.style.display = 'flex';
      return;
    }
    if (quickSearchTags) quickSearchTags.style.display = 'none';
    if (!qsPoolPromise) qsPoolPromise = buildQuickSearchPool();
    qsPoolPromise.then((pool) => {
      const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const matches = pool.filter((p) => {
        const extra = (typeof GENERAL_PRODUCT_TERMS !== 'undefined' && GENERAL_PRODUCT_TERMS[p.id]) || '';
        const hay = `${p.title || ''} ${p.category || ''} ${p.tagline || ''} ${p.desc || ''} ${extra} ${p.id || ''}`.toLowerCase();
        return hay.includes(q);
      });
      if (matches.length === 0) {
        quickSearchResults.innerHTML = `<div class="qs-live-empty">No pieces found for "<strong>${esc(rawQuery.trim())}</strong>".</div>`;
      } else {
        const shown = matches.slice(0, 6);
        quickSearchResults.innerHTML = shown.map((p) => {
          const priceTxt = Number(p.price) > 0 ? `₦${Number(p.price).toLocaleString()}` : (p.priceStr || '');
          return `<a href="/products/${encodeURIComponent(p.id)}" class="qs-live-item">
            <img src="${esc(p.img || '/assets/product-rose.webp')}" alt="${esc(p.title)}" class="qs-live-thumb" loading="lazy" />
            <span class="qs-live-meta">
              <span class="qs-live-title">${esc(p.title)}</span>
              ${priceTxt ? `<span class="qs-live-price">${esc(priceTxt)}</span>` : ''}
            </span>
          </a>`;
        }).join('') + (matches.length > 6
          ? `<a href="/products.html?q=${encodeURIComponent(rawQuery.trim())}" class="qs-live-more">View all ${matches.length} results for "${esc(rawQuery.trim())}" &rarr;</a>`
          : '');
      }
      quickSearchResults.hidden = false;
      quickSearchResults.style.display = 'flex';
    });
  }

  const closeQuickSearch = () => {
    if (!quickSearchModal) return;
    quickSearchModal.setAttribute('hidden', '');
    quickSearchModal.style.display = 'none';
    if (typeof updateBodyScrollLock === 'function') updateBodyScrollLock();
  };

  const openQuickSearch = () => {
    const isMobileViewport = window.innerWidth <= 768;
    if (searchInput && !isMobileViewport) {
      searchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      searchInput.focus();
      return;
    }
    if (!quickSearchModal) {
      window.location.href = '/products.html?search=open';
      return;
    }
    collapseNavDropdown();
    if (quickSearchInput && searchInput && searchInput.value && !quickSearchInput.value) {
      quickSearchInput.value = searchInput.value;
      renderLiveQuickSearch(quickSearchInput.value);
    }
    quickSearchModal.removeAttribute('hidden');
    quickSearchModal.style.display = 'flex';
    if (!qsPoolPromise) qsPoolPromise = buildQuickSearchPool();
    if (typeof updateBodyScrollLock === 'function') updateBodyScrollLock();
    setTimeout(() => { if (quickSearchInput) quickSearchInput.focus(); }, 60);
  };

  if (btnSearchNav) btnSearchNav.addEventListener('click', (e) => { e.stopPropagation(); openQuickSearch(); });
  if (btnCloseQuickSearch) btnCloseQuickSearch.addEventListener('click', closeQuickSearch);
  if (quickSearchInput) {
    quickSearchInput.addEventListener('input', () => renderLiveQuickSearch(quickSearchInput.value));
  }
  if (quickSearchModal) {
    quickSearchModal.addEventListener('click', (e) => { if (e.target === quickSearchModal) closeQuickSearch(); });
  }
  if (quickSearchForm) {
    quickSearchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = (quickSearchInput?.value || '').trim();
      if (searchInput && document.getElementById('products-grid')) {
        searchInput.value = q;
        const searchWrap = searchInput.closest('.collection-search-wrap');
        if (searchWrap) searchWrap.classList.toggle('is-mobile-open', Boolean(q));
        closeQuickSearch();
        filterProducts(true);
        return;
      }
      window.location.href = q ? `/products.html?q=${encodeURIComponent(q)}` : '/products.html';
    });
  }
  document.querySelectorAll('.qs-tag-btn').forEach((tag) => {
    tag.addEventListener('click', () => {
      const q = tag.dataset.q || '';
      window.location.href = `/products.html?q=${encodeURIComponent(q)}`;
    });
  });

  // 4. Category Strip Mobile Swipe Chevron Hint
  const filterRowWrap = document.getElementById('filter-row-wrap');
  const filterRowEl = document.getElementById('filter-row');
  const btnFilterScrollNext = document.getElementById('btn-filter-scroll-next');
  if (filterRowWrap && filterRowEl) {
    const syncFilterScrollHint = () => {
      const atEnd = filterRowEl.scrollLeft + filterRowEl.clientWidth >= filterRowEl.scrollWidth - 8;
      filterRowWrap.classList.toggle('is-scrolled-end', atEnd);
    };
    filterRowEl.addEventListener('scroll', syncFilterScrollHint, { passive: true });
    window.addEventListener('resize', syncFilterScrollHint, { passive: true });
    if (btnFilterScrollNext) {
      btnFilterScrollNext.addEventListener('click', () => {
        filterRowEl.scrollBy({ left: 160, behavior: 'smooth' });
      });
    }
    requestAnimationFrame(syncFilterScrollHint);
    setTimeout(syncFilterScrollHint, 250);
  }
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', () => {
    initThreeReels();
    setupDeliveryZoneListeners();
    initPolicyModal();
    initUxEnhancements();
    initToyFinder();
    initGiftSectionShuffle();
    initGiftMobileToggle();
  });
} else {
  initThreeReels();
  setupDeliveryZoneListeners();
  initPolicyModal();
  initUxEnhancements();
  initToyFinder();
  initGiftSectionShuffle();
  initGiftMobileToggle();
}




// ================= 11. OFFLINE DETECTION & ERROR RECOVERY =================
const mainOfflineBanner = document.getElementById('offline-banner');
const btnCloseMainOffline = document.getElementById('btn-close-offline-banner');

function updateMainNetworkStatus() {
  const isOffline = !navigator.onLine;

  if (mainOfflineBanner) {
    if (isOffline) {
      mainOfflineBanner.removeAttribute('hidden');
      mainOfflineBanner.style.display = 'flex';
    } else {
      mainOfflineBanner.setAttribute('hidden', '');
      mainOfflineBanner.style.display = 'none';
    }
  }
}

window.addEventListener('online', updateMainNetworkStatus);
window.addEventListener('offline', updateMainNetworkStatus);
if (btnCloseMainOffline && mainOfflineBanner) {
  btnCloseMainOffline.addEventListener('click', () => {
    mainOfflineBanner.setAttribute('hidden', '');
    mainOfflineBanner.style.display = 'none';
  });
}
updateMainNetworkStatus();

// ================= 12. ERROR STATES GALLERY MODAL (HAMBURGER MENU) =================
const btnOpenErrorStates = document.getElementById('btn-open-error-states');
const errorStatesModal = document.getElementById('error-states-modal');
const btnCloseErrorStates = document.getElementById('btn-close-error-states');

if (btnOpenErrorStates && errorStatesModal) {
  btnOpenErrorStates.addEventListener('click', (e) => {
    e.preventDefault();
    const navDrop = document.getElementById('nav-dropdown');
    if (navDrop) {
      navDrop.setAttribute('hidden', '');
      navDrop.style.display = 'none';
    }
    errorStatesModal.removeAttribute('hidden');
    errorStatesModal.style.display = 'flex';
  });
}

if (btnCloseErrorStates && errorStatesModal) {
  btnCloseErrorStates.addEventListener('click', () => {
    errorStatesModal.setAttribute('hidden', '');
    errorStatesModal.style.display = 'none';
  });
  errorStatesModal.addEventListener('click', (e) => {
    if (e.target === errorStatesModal) {
      errorStatesModal.setAttribute('hidden', '');
      errorStatesModal.style.display = 'none';
    }
  });
}

// Error state tabs switching
document.addEventListener('click', (e) => {
  const tabBtn = e.target.closest('.error-tab-btn');
  if (tabBtn) {
    const tabId = tabBtn.dataset.tab;
    document.querySelectorAll('.error-tab-btn').forEach(b => b.classList.toggle('active', b === tabBtn));
    document.querySelectorAll('.error-state-view').forEach(v => {
      v.classList.toggle('active', v.id === `view-${tabId}`);
    });
  }
});

// Global image fallback error handler
document.addEventListener('error', (e) => {
  if (e.target && e.target.tagName === 'IMG') {
    const img = e.target;
    if (!img.dataset.fallbackApplied) {
      img.dataset.fallbackApplied = 'true';
      img.src = '/assets/hero-collection.webp';
    }
  }
}, true);

// ================= 13. HOMEPAGE PLEASURE JOURNAL (DYNAMIC FILTERING) =================
function renderHomepagePleasureJournal(activeCategory = 'all') {
  const container = document.getElementById('homepage-blog-grid');
  if (!container || !Array.isArray(BLOG_ARTICLES) || BLOG_ARTICLES.length === 0) return;

  // Gather articles including local custom articles
  let allArticles = [...BLOG_ARTICLES];
  try {
    const rawLocal = localStorage.getItem('thetoysvirago_custom_articles');
    if (rawLocal) {
      const customArticles = JSON.parse(rawLocal);
      if (Array.isArray(customArticles) && customArticles.length > 0) {
        const customSlugs = new Set(customArticles.map(a => a.slug));
        allArticles = [...customArticles, ...allArticles.filter(a => !customSlugs.has(a.slug))];
      }
    }
  } catch (_) {}

  const catNorm = (activeCategory || 'all').toLowerCase().trim();
  const filtered = catNorm === 'all'
    ? allArticles.slice(0, 3)
    : allArticles.filter(art => {
        const c = (art.category || '').toLowerCase().trim();
        return c === catNorm || c.includes(catNorm) || catNorm.includes(c);
      }).slice(0, 3);

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px 20px; background: #f9fafb; border-radius: 12px; border: 1px dashed #d1d5db;">
        <p style="color: #6b7280; font-size: 0.95rem; margin: 0 0 12px;">No stories in this category yet. New confessions and guides drop weekly.</p>
        <button type="button" id="btn-reset-journal-filter" class="btn btn-black" style="border-radius: 8px !important; padding: 7px 16px; font-size: 12px;">View All Stories</button>
      </div>
    `;
    const resetBtn = document.getElementById('btn-reset-journal-filter');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        const allPill = document.querySelector('.journal-pill[data-category="all"]');
        if (allPill) {
          allPill.click();
        } else {
          document.querySelectorAll('.journal-pill').forEach(p => p.classList.toggle('active', p.dataset.category === 'all'));
          const countEl = document.getElementById('journal-story-count');
          if (countEl) countEl.textContent = 'Showing 3 latest stories';
          renderHomepagePleasureJournal('all');
        }
      });
    }
    return;
  }

  container.innerHTML = filtered.map((art, idx) => {
    const cleanTitle = (art.title || '').replace(/[\u2018\u2019]/g, "'").replace(/"/g, '&quot;');
    const cleanExcerpt = (art.excerpt || art.metaDesc || '').replace(/[\u2018\u2019]/g, "'").replace(/"/g, '&quot;');
    const cat = art.category || 'Journal';
    const readTime = art.readTime || '5 min read';
    const isDark = idx === 1;

    if (isDark) {
      return `
        <a href="/blog/${art.slug}" class="blog-card-black" style="text-decoration: none; color: inherit; background: #0c0c0e !important; border: 1px solid rgba(255, 255, 255, 0.12) !important; border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; transition: transform 0.2s ease, border-color 0.2s ease; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);">
          <div style="aspect-ratio: 16/9; overflow: hidden; background: #18181b;">
            <img src="${art.heroImg}" alt="${cleanTitle}" style="width: 100%; height: 100%; object-fit: cover;" loading="lazy" decoding="async" />
          </div>
          <div style="padding: 20px; display: flex; flex-direction: column; flex-grow: 1;">
            <span class="blog-card-tag" style="font-size: 10px; font-weight: 800; color: #fda4af; background: rgba(225, 29, 72, 0.18); border: 1px solid rgba(225, 29, 72, 0.35); padding: 3px 8px; border-radius: 4px; display: inline-block; width: fit-content; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 10px;">${cat}</span>
            <h3 style="font-family: var(--serif); font-size: 1.25rem; color: #ffffff; margin: 0 0 8px; line-height: 1.3;">${cleanTitle}</h3>
            <p style="font-size: 0.88rem; color: #94a3b8; margin: 0 0 14px; line-height: 1.5; flex-grow: 1;">${cleanExcerpt}</p>
            <span class="blog-card-readmore" style="color: #fb7185; font-size: 12px; font-weight: 700;">${readTime} &rarr;</span>
          </div>
        </a>
      `;
    }

    return `
      <a href="/blog/${art.slug}" class="blog-card-white" style="text-decoration: none; color: inherit; background: #ffffff !important; border: 1px solid #e2e8f0 !important; border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; transition: transform 0.2s ease, border-color 0.2s ease; box-shadow: var(--sh-sm);">
        <div style="aspect-ratio: 16/9; overflow: hidden; background: #f1f5f9;">
          <img src="${art.heroImg}" alt="${cleanTitle}" style="width: 100%; height: 100%; object-fit: cover;" loading="lazy" decoding="async" />
        </div>
        <div style="padding: 20px; display: flex; flex-direction: column; flex-grow: 1;">
          <span class="blog-card-tag" style="font-size: 10px; font-weight: 800; color: #9f1239; background: #fdf2f4; border: 1px solid #fecdd3; padding: 3px 8px; border-radius: 4px; display: inline-block; width: fit-content; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 10px;">${cat}</span>
          <h3 style="font-family: var(--serif); font-size: 1.25rem; color: #0c0c0e; margin: 0 0 8px; line-height: 1.3;">${cleanTitle}</h3>
          <p style="font-size: 0.88rem; color: #4b5563; margin: 0 0 14px; line-height: 1.5; flex-grow: 1;">${cleanExcerpt}</p>
          <span class="blog-card-readmore" style="color: #9f1239; font-size: 12px; font-weight: 700;">${readTime} &rarr;</span>
        </div>
      </a>
    `;
  }).join('');
}

// Wire homepage journal topic filter pills
const journalPills = document.querySelectorAll('.journal-pill');
if (journalPills.length > 0) {
  journalPills.forEach((pill) => {
    pill.addEventListener('click', (e) => {
      e.preventDefault();
      const isAlreadyActive = pill.classList.contains('active');
      const cat = isAlreadyActive && pill.dataset.category !== 'all' ? 'all' : (pill.dataset.category || 'all');

      journalPills.forEach(p => p.classList.toggle('active', p.dataset.category === cat));
      renderHomepagePleasureJournal(cat);
      const countEl = document.getElementById('journal-story-count');
      if (countEl) {
        countEl.textContent = cat === 'all' ? 'Showing 3 latest stories' : `Topic: ${cat}`;
      }
    });
  });
}

renderHomepagePleasureJournal();

// Initialize Physical Pull to Refresh
initPullToRefresh();

// Initialize Floating WhatsApp Interactive Chat Widget
initWhatsAppWidget();

// ================= 14. IMAGE PROTECTION (PREVENT DOWNLOAD / SAVE AS) =================
(function initImageProtection() {
  // Prevent context menu (Save image as..., Copy image, Inspect) on all images
  document.addEventListener('contextmenu', (e) => {
    if (e.target && (e.target.tagName === 'IMG' || e.target.closest('img') || e.target.tagName === 'PICTURE')) {
      e.preventDefault();
      return false;
    }
  }, { capture: true });

  // Prevent drag-to-desktop or drag-to-new-tab
  document.addEventListener('dragstart', (e) => {
    if (e.target && (e.target.tagName === 'IMG' || e.target.closest('img'))) {
      e.preventDefault();
      return false;
    }
  }, { capture: true });
})();

import { initWhatsAppWidget } from './modules/whatsappWidget.js';
import { initPullToRefresh } from './modules/pullToRefresh.js';
import { BLOG_ARTICLES } from './data/articles.js';
import { getSupabaseArticles, getSupabaseProducts, isSupabaseConfigured } from './supabase.js';
import { resolveToastType, getToastIconSvg } from './modules/toastHelper.js';
import { initPageLoader } from './modules/pageLoader.js';

initPageLoader();

function initCookieConsentBanner(){
  const key='ttv_cookie_consent'; const banner=document.getElementById('cookie-consent-banner');
  if(!banner) return; const accept=document.getElementById('btn-cookie-accept'); const decline=document.getElementById('btn-cookie-decline');
  let current=''; try{ current=localStorage.getItem(key)||''; }catch(e){}
  if(current){ document.documentElement.dataset.cookieConsent=current; banner.hidden=true; banner.style.display='none'; return; }
  setTimeout(()=>{ banner.hidden=false; banner.style.display='flex'; },900);
  const close=(v)=>{ try{ localStorage.setItem(key,v); }catch(e){} document.documentElement.dataset.cookieConsent=v; banner.hidden=true; banner.style.display='none'; };
  if(accept) accept.addEventListener('click',()=>close('accepted'));
  if(decline) decline.addEventListener('click',()=>close('declined'));
}
document.addEventListener('DOMContentLoaded', () => {
  initCookieConsentBanner();
  initWhatsAppWidget();
  initPullToRefresh();
  const cardsGrid = document.getElementById('blog-cards-grid');
  const indexView = document.getElementById('blog-index-view');
  const readerView = document.getElementById('article-reader-view');
  const filterPills = document.querySelectorAll('.blog-filter-pill');

  // Article storage and active list
  const CUSTOM_ARTICLES_KEY = 'thetoysvirago_custom_articles';
  let activeArticles = BLOG_ARTICLES.filter(a => a && a.published !== false);

  function getLocalCustomArticles() {
    try {
      const raw = localStorage.getItem(CUSTOM_ARTICLES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function mergeActiveArticles(customList) {
    if (!Array.isArray(customList) || customList.length === 0) return;
    const customSlugs = new Set(customList.map(a => a.slug));
    const draftSlugs = new Set(customList.filter(a => a && a.published === false).map(a => a.slug));
    const publishedCustom = customList.filter(a => a && a.published !== false);
    activeArticles = [
      ...publishedCustom,
      ...BLOG_ARTICLES.filter(a => a && a.published !== false && !customSlugs.has(a.slug) && !draftSlugs.has(a.slug))
    ];
  }

  function getInitialInjectedArticle() {
    try {
      const el = document.getElementById('initial-blog-article');
      if (!el || !el.textContent) return null;
      const parsed = JSON.parse(el.textContent);
      return parsed && parsed.slug ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  // Pre-load local custom articles immediately (+ server-injected article if present)
  const injectedArticle = getInitialInjectedArticle();
  const initialLocal = getLocalCustomArticles();
  mergeActiveArticles(
    injectedArticle
      ? [injectedArticle, ...initialLocal.filter(a => a.slug !== injectedArticle.slug)]
      : initialLocal
  );
  let isCloudArticlesLoaded = !isSupabaseConfigured;

  // Reader elements
  const readerCategory = document.getElementById('reader-category');
  const readerTitle = document.getElementById('reader-title');
  const readerAuthor = document.getElementById('reader-author');
  const readerDate = document.getElementById('reader-date');
  const readerTime = document.getElementById('reader-time');
  const readerHeroImg = document.getElementById('reader-hero-img');
  const readerContent = document.getElementById('reader-content');
  const readerCrumbTitle = document.getElementById('reader-crumb-title');
  const btnBack = document.getElementById('btn-back-to-articles');
  const btnTopBack = document.getElementById('btn-top-back');
  const btnCrumbJournal = document.getElementById('btn-crumb-journal');

  // Share elements
  const btnShareStory = document.getElementById('btn-share-story');
  const btnShareStoryBottom = document.getElementById('btn-share-story-bottom');
  const btnShareWhatsapp = document.getElementById('btn-share-whatsapp');
  const btnShareTwitter = document.getElementById('btn-share-twitter');

  let currentArticle = null;
  let toastTimer = null;

  // Single-line toast notification for feedback
  function showToast(msg, type = null) {
    const toast = document.getElementById('toast');
    const toastMsg = document.getElementById('toast-message');
    if (!toast || !toastMsg) return;
    const toastType = resolveToastType(msg, type);
    toast.classList.remove('toast--success', 'toast--warning', 'toast--error', 'toast--info');
    toast.classList.add(`toast--${toastType}`);
    const iconEl = toast.querySelector('.toast-icon');
    if (iconEl) iconEl.innerHTML = getToastIconSvg(toastType);
    toastMsg.textContent = msg;
    toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3000);
  }

  // Canonical shareable URL
  function getShareUrl(slug) {
    const origin = window.location.origin;
    return `${origin}/blog/${encodeURIComponent(slug)}`;
  }

  // Share action with Web Share API and Clipboard fallback
  async function shareArticle(article) {
    if (!article) return;
    const shareUrl = getShareUrl(article.slug);
    const shareData = {
      title: article.title,
      text: article.excerpt || article.title,
      url: shareUrl
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err.name === 'AbortError') return;
      }
    }

    // Fallback: clipboard copy
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const temp = document.createElement('textarea');
        temp.value = shareUrl;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      showToast('Link copied to clipboard');
    } catch (e) {
      window.prompt('Copy article link:', shareUrl);
    }
  }

  // Render cards
  function renderArticles(filter = 'all') {
    if (!cardsGrid) return;
    const cleanFilter = (filter || 'all').toLowerCase().trim();
    const filtered = cleanFilter === 'all'
      ? activeArticles
      : activeArticles.filter(a => a.category && a.category.toLowerCase().trim() === cleanFilter);

    if (filtered.length === 0) {
      cardsGrid.innerHTML = `
        <div class="empty-box" style="grid-column: 1 / -1;">
          <div class="empty-icon-badge">✍️</div>
          <h3 class="empty-box-title">More bedtime stories coming.</h3>
          <p class="empty-box-desc">We haven't filed any dispatches in this category yet, but our pleasure writers are on it.</p>
          <div class="empty-box-actions">
            <button type="button" class="btn btn-ruby btn-md" id="btn-reset-filter" style="border-radius: 8px !important;">Explore All Articles</button>
          </div>
        </div>
      `;
      const btnReset = document.getElementById('btn-reset-filter');
      if (btnReset) {
        btnReset.addEventListener('click', () => {
          const activeTopicLabel = document.getElementById('active-topic-label');
          if (activeTopicLabel) activeTopicLabel.textContent = 'All Stories';
          const topicMenu = document.getElementById('blog-topic-menu');
          if (topicMenu) {
            topicMenu.querySelectorAll('.dropdown-item').forEach(i => {
              i.classList.toggle('active', i.dataset.category === 'all');
            });
          }
          const selectEl = document.getElementById('blog-category-select');
          if (selectEl) selectEl.value = 'all';
          const allPill = document.querySelector('.blog-filter-pill[data-category="all"]');
          if (allPill) allPill.click();
          else renderArticles('all');
        });
      }
      return;
    }

    cardsGrid.innerHTML = filtered.map(article => `
      <article class="blog-card" data-slug="${article.slug}" tabindex="0" role="button" aria-label="Read ${article.title}">
        <div class="blog-card-media">
          <span class="blog-card-badge">${article.category}</span>
          <img src="${article.heroImg}" alt="${article.title}" class="blog-card-img" loading="lazy" onerror="this.onerror=null; this.src='/assets/hero-collection.webp';" />
        </div>
        <div class="blog-card-body">
          <div class="blog-card-meta">
            <span>${article.date}</span>
            <span class="dot">•</span>
            <span>${article.readTime}</span>
          </div>
          <h2 class="blog-card-title">${article.title}</h2>
          <p class="blog-card-excerpt">${article.excerpt}</p>
          <div class="blog-card-foot">
            <span class="blog-card-readmore">
              <span>Read full story</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </span>
            <button type="button" class="btn-card-share" data-slug="${article.slug}" title="Share story link">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
              <span>Share</span>
            </button>
          </div>
        </div>
      </article>
    `).join('');

    // Attach click & keyboard (Enter/Space) handlers to cards
    cardsGrid.querySelectorAll('.blog-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.btn-card-share')) return;
        const slug = card.getAttribute('data-slug');
        openArticle(slug, true);
      });
      card.addEventListener('keydown', (e) => {
        if (e.target.closest('.btn-card-share')) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          const slug = card.getAttribute('data-slug');
          openArticle(slug, true);
        }
      });
    });

    // Attach share click handlers
    cardsGrid.querySelectorAll('.btn-card-share').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const slug = btn.getAttribute('data-slug');
        const art = activeArticles.find(a => a.slug === slug);
        if (art) shareArticle(art);
      });
    });
  }

  let cachedStoreProducts = null;
  async function loadStoreProductsForBlog() {
    if (Array.isArray(cachedStoreProducts)) return cachedStoreProducts;
    const map = new Map([
      ['rose-blossom', { id: 'rose-blossom', title: 'The Rose Sucker', price: 25000, img: '/assets/product-rose.webp' }],
      ['sceptre-wand', { id: 'sceptre-wand', title: 'The Mini Wand', price: 15000, img: '/assets/product-wand.webp' }],
      ['pulsating-rose', { id: 'pulsating-rose', title: 'Pulsating Rose (Sucker)', price: 25000, img: '/assets/product-rose.webp' }],
      ['lipstick-vibe', { id: 'lipstick-vibe', title: 'Lipstick Vibe', price: 22000, img: '/assets/lipstick-vibe.webp' }],
      ['pocket-bullet', { id: 'pocket-bullet', title: 'Velvet Pocket Bullet', price: 15000, img: '/assets/bullet-vibe-all-colors.webp' }],
      ['sucking-rabbit', { id: 'sucking-rabbit', title: 'The Sucking Rabbit', price: 35000, img: '/assets/sucking-rabbit.webp' }],
      ['bdsm-kit-essentials', { id: 'bdsm-kit-essentials', title: 'Bondage Essentials Kit', price: 22000, img: '/assets/10pc-bdsm-1.webp' }],
      ['sculpted-dildo', { id: 'sculpted-dildo', title: 'The Contour Shaft', price: 15000, img: '/assets/dildo-trio.webp' }],
      ['c-curve-wearable-vibrator-5272', { id: 'c-curve-wearable-vibrator-5272', title: 'C-Curve Wearable Vibrator', price: 27000, img: '/product-image/c-curve-wearable-vibrator-5272' }],
      ['kailin-water-lube', { id: 'kailin-water-lube', title: 'Pure Water-Based Lube (200ml)', price: 10000, img: '/assets/product-serum.webp' }]
    ]);
    try {
      const res = await fetch('/new-products-data.json');
      if (res.ok) {
        const list = await res.json();
        (Array.isArray(list) ? list : []).forEach((p) => {
          if (p && p.id) map.set(p.id, { id: p.id, title: p.title, price: Number(p.price) || 0, img: p.img || '/assets/product-rose.webp' });
        });
      }
    } catch (_) {}
    if (isSupabaseConfigured) {
      try {
        const cloud = await getSupabaseProducts('id,title,price,image,badge,in_stock');
        (Array.isArray(cloud) ? cloud : []).forEach((p) => {
          if (!p || !p.id || p.badge === '__DELETED__' || p.badge === '__CONFIG__') return;
          map.set(p.id, { id: p.id, title: p.title, price: Number(p.price) || 0, img: p.image || '/assets/product-rose.webp' });
        });
      } catch (_) {}
    }
    cachedStoreProducts = Array.from(map.values());
    return cachedStoreProducts;
  }

  async function renderRelatedProductsStrip(article, container) {
    if (!article || !container) return;
    let relIds = Array.isArray(article.relatedProducts) ? article.relatedProducts.filter(Boolean) : [];
    if (!relIds.length) {
      const staticMatch = BLOG_ARTICLES.find((a) => a && a.slug === article.slug);
      if (staticMatch && Array.isArray(staticMatch.relatedProducts)) {
        relIds = staticMatch.relatedProducts.filter(Boolean);
      }
    }
    if (!relIds.length) return;
    const allProds = await loadStoreProductsForBlog();
    if (currentArticle?.slug !== article.slug) return;
    const matched = relIds
      .map((id) => allProds.find((p) => p.id === id) || allProds.find((p) => p.id.includes(id.replace(/^product-/, ''))))
      .filter(Boolean)
      .slice(0, 8);
    if (!matched.length) return;

    const existing = container.querySelector('.article-related-strip');
    if (existing) existing.remove();

    const strip = document.createElement('div');
    strip.className = 'article-related-strip';
    strip.style.cssText = 'margin-top:32px;padding:18px;border-radius:10px;background:#141418;';
    strip.innerHTML = `
      <div style="font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#fda4af;margin-bottom:12px;">Mentioned in This Story</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;">
        ${matched.map((p) => `
          <a href="/products/${encodeURIComponent(p.id)}" style="display:flex;align-items:center;gap:10px;background:#1d1d24;padding:10px;border-radius:8px;text-decoration:none;color:#f8fafc;">
            <img src="${String(p.img || '/assets/product-rose.webp').replace(/"/g, '&quot;')}" alt="${String(p.title || '').replace(/"/g, '&quot;')}" style="width:48px;height:48px;object-fit:cover;border-radius:6px;flex-shrink:0;" loading="lazy" />
            <div style="min-width:0;flex:1;">
              <div style="font-size:12.5px;font-weight:700;color:#ffffff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${String(p.title || '').replace(/</g, '&lt;')}</div>
              <div style="font-size:11.5px;color:#fb7185;font-weight:700;margin-top:2px;">₦${Number(p.price || 0).toLocaleString()}</div>
            </div>
          </a>
        `).join('')}
      </div>
    `;
    container.appendChild(strip);
  }

  // Open single article
  function openArticle(slug, pushState = true) {
    const article = activeArticles.find(a => a.slug === slug);
    if (!article) {
      if (!isCloudArticlesLoaded) {
        if (readerView && readerContent) {
          if (readerCategory) readerCategory.textContent = 'The Pleasure Journal';
          if (readerTitle) readerTitle.textContent = 'Loading story...';
          if (readerAuthor) readerAuthor.textContent = 'TheToysVirago';
          if (readerDate) readerDate.textContent = '';
          if (readerTime) readerTime.textContent = '';
          if (readerCrumbTitle) readerCrumbTitle.textContent = 'Loading...';
          readerContent.innerHTML = `<div style="padding: 60px 20px; text-align: center; color: #94a3b8; font-size: 0.95rem;">Loading story...</div>`;
          const heroSection = document.getElementById('blog-hero-section');
          if (heroSection) heroSection.style.display = 'none';
          if (indexView) indexView.style.display = 'none';
          readerView.style.display = 'block';
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
        return;
      }
      // Friendly, playful 404 article error state
      if (readerView && readerContent) {
        if (readerCategory) readerCategory.textContent = 'Lost in the Sheets';
        if (readerTitle) readerTitle.textContent = 'This article slipped away.';
        if (readerAuthor) readerAuthor.textContent = 'TheToysVirago';
        if (readerDate) readerDate.textContent = 'Dispatches';
        if (readerTime) readerTime.textContent = '1 min';
        if (readerCrumbTitle) readerCrumbTitle.textContent = 'Story Not Found';
        readerContent.innerHTML = `
          <div class="error-box" style="margin: 40px auto;">
            <div class="error-icon-badge">📄</div>
            <h3 class="error-box-title">We couldn't find this piece.</h3>
            <p class="error-box-desc">It may have been moved, renamed, or retired to make room for fresh intimacy dispatches.</p>
            <div class="error-box-actions">
              <button type="button" class="btn btn-ruby btn-md" id="btn-err-back-to-journal" style="border-radius: 8px !important;">Back to Pleasure Journal</button>
            </div>
          </div>
        `;
        const heroSection = document.getElementById('blog-hero-section');
        if (heroSection) heroSection.style.display = 'none';
        if (indexView) indexView.style.display = 'none';
        readerView.style.display = 'block';
        window.scrollTo({ top: 0, behavior: 'instant' });
        const btnErrBack = document.getElementById('btn-err-back-to-journal');
        if (btnErrBack) {
          btnErrBack.addEventListener('click', () => closeArticle(true));
        }
      }
      return;
    }

    currentArticle = article;

    if (readerCategory) readerCategory.textContent = article.category;
    if (readerTitle) readerTitle.textContent = article.title;
    if (readerAuthor) readerAuthor.textContent = article.author || 'TheToysVirago Team';
    if (readerDate) readerDate.textContent = article.date;
    if (readerTime) readerTime.textContent = article.readTime;
    if (readerCrumbTitle) readerCrumbTitle.textContent = article.title;
    const heroBg = document.getElementById('article-hero-bg');
    if (heroBg && article.heroImg) {
      heroBg.style.backgroundImage = `url('${article.heroImg}')`;
    }
    if (readerContent) {
      readerContent.innerHTML = article.content;
      renderRelatedProductsStrip(article, readerContent);
    }

    // Configure share links
    const shareUrl = getShareUrl(article.slug);
    if (btnShareWhatsapp) {
      btnShareWhatsapp.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(article.title + ' - ' + shareUrl)}`;
    }
    if (btnShareTwitter) {
      btnShareTwitter.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(shareUrl)}`;
    }

    const heroSection = document.getElementById('blog-hero-section');
    if (heroSection) heroSection.style.display = 'none';
    if (indexView) indexView.style.display = 'none';
    if (readerView) {
      readerView.style.display = 'block';
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    // Update document title and meta description (strictly no em dashes)
    document.title = article.seoTitle ? `${article.seoTitle} | TheToysVirago` : `${article.title} · The Pleasure Journal | TheToysVirago`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && article.metaDesc) {
      metaDesc.setAttribute('content', article.metaDesc);
    }

    if (pushState) {
      const newUrl = `/blog/${encodeURIComponent(slug)}`;
      window.history.pushState({ slug }, '', newUrl);
    }
  }

  // Close reader and return to index
  function closeArticle(pushState = true) {
    currentArticle = null;
    const heroSection = document.getElementById('blog-hero-section');
    if (heroSection) heroSection.style.display = '';
    if (readerView) readerView.style.display = 'none';
    if (indexView) indexView.style.display = 'block';
    // Strictly no em dashes
    document.title = 'The Pleasure Journal · Intimacy & Wellness Guides | TheToysVirago Nigeria';

    // Always scroll to the top of the Journal page
    window.scrollTo({ top: 0, behavior: 'instant' });

    if (pushState) {
      window.history.pushState({}, '', '/blog');
    }
  }

  // Share buttons in reader view
  if (btnShareStory) {
    btnShareStory.addEventListener('click', () => {
      if (currentArticle) shareArticle(currentArticle);
    });
  }
  if (btnShareStoryBottom) {
    btnShareStoryBottom.addEventListener('click', () => {
      if (currentArticle) shareArticle(currentArticle);
    });
  }

  // Custom Topic Dropdown (Styled and behaving identically to Store Sort By Dropdown)
  const topicDropdown = document.getElementById('dropdown-blog-topic');
  const topicTrigger = document.getElementById('blog-topic-trigger');
  const topicMenu = document.getElementById('blog-topic-menu');
  const activeTopicLabel = document.getElementById('active-topic-label');

  if (topicDropdown && topicTrigger && topicMenu) {
    // Toggle dropdown
    topicTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isHidden = topicMenu.hasAttribute('hidden');
      if (isHidden) {
        topicMenu.removeAttribute('hidden');
        topicTrigger.setAttribute('aria-expanded', 'true');
      } else {
        topicMenu.setAttribute('hidden', '');
        topicTrigger.setAttribute('aria-expanded', 'false');
      }
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#dropdown-blog-topic')) {
        topicMenu.setAttribute('hidden', '');
        topicTrigger.setAttribute('aria-expanded', 'false');
      }
    });

    // Handle topic item selection
    topicMenu.querySelectorAll('.dropdown-item').forEach(item => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const cat = item.dataset.category || 'all';

        // Update active class on items
        topicMenu.querySelectorAll('.dropdown-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');

        // Update trigger label
        if (activeTopicLabel) {
          activeTopicLabel.textContent = item.textContent.trim();
        }

        // Close menu
        topicMenu.setAttribute('hidden', '');
        topicTrigger.setAttribute('aria-expanded', 'false');

        // If reading an article, close reader and return to grid
        if (readerView && readerView.style.display !== 'none') {
          closeArticle(true);
        }

        renderArticles(cat);

        // Scroll smoothly to grid
        if (cardsGrid) {
          const gridTop = cardsGrid.getBoundingClientRect().top + window.pageYOffset - 80;
          window.scrollTo({ top: gridTop, behavior: 'smooth' });
        }
      });
    });
  }

  // Blog Category Select Dropdown (fallback)
  const blogCategorySelect = document.getElementById('blog-category-select');
  if (blogCategorySelect) {
    blogCategorySelect.addEventListener('change', (e) => {
      const cat = e.target.value || 'all';
      if (readerView && readerView.style.display !== 'none') {
        closeArticle(true);
      }
      renderArticles(cat);
      if (cardsGrid) {
        const gridTop = cardsGrid.getBoundingClientRect().top + window.pageYOffset - 80;
        window.scrollTo({ top: gridTop, behavior: 'smooth' });
      }
    });
  }

  // Filter pills (if present)
  filterPills.forEach(pill => {
    pill.addEventListener('click', () => {
      filterPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const cat = pill.getAttribute('data-category') || 'all';
      if (blogCategorySelect) blogCategorySelect.value = cat;

      // If user was reading an article, close reader and return to list
      if (readerView && readerView.style.display !== 'none') {
        closeArticle(true);
      }

      renderArticles(cat);

      // Scroll smoothly to grid
      if (cardsGrid) {
        const gridTop = cardsGrid.getBoundingClientRect().top + window.pageYOffset - 80;
        window.scrollTo({ top: gridTop, behavior: 'smooth' });
      }
    });
  });

  if (btnBack) {
    btnBack.addEventListener('click', (e) => {
      e.preventDefault();
      closeArticle(true);
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  }
  if (btnTopBack) {
    btnTopBack.addEventListener('click', (e) => {
      e.preventDefault();
      closeArticle(true);
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  }
  const btnCompactBack = document.getElementById('btn-compact-back');
  if (btnCompactBack) {
    btnCompactBack.addEventListener('click', () => closeArticle(true));
  }
  const btnCompactBrand = document.getElementById('btn-compact-journal-brand');
  if (btnCompactBrand) {
    btnCompactBrand.addEventListener('click', (e) => {
      e.preventDefault();
      closeArticle(true);
    });
  }
  if (btnCrumbJournal) {
    btnCrumbJournal.addEventListener('click', (e) => {
      e.preventDefault();
      closeArticle(true);
    });
  }

  function getSlugFromCurrentUrl() {
    const pathMatch = window.location.pathname.match(/\/blog\/([a-zA-Z0-9_-]+)/);
    if (pathMatch && pathMatch[1] && pathMatch[1] !== 'index') return pathMatch[1];
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('post');
  }

  // Handle browser back/forward buttons
  window.addEventListener('popstate', (e) => {
    const postSlug = getSlugFromCurrentUrl();
    if (postSlug) {
      openArticle(postSlug, false);
    } else {
      closeArticle(false);
    }
  });

  // Initial render
  renderArticles('all');

  // Check URL on page load for deep-link
  const initialPost = getSlugFromCurrentUrl();
  if (initialPost) {
    openArticle(initialPost, false);
  }

  // Fetch latest articles from Supabase in background and refresh
  if (isSupabaseConfigured) {
    (async () => {
      try {
        const cloudArticles = await getSupabaseArticles();
        isCloudArticlesLoaded = true;
        if (Array.isArray(cloudArticles) && cloudArticles.length > 0) {
          const formatted = cloudArticles.map(row => ({
            slug: row.slug,
            title: row.title,
            category: row.category || 'Guides',
            readTime: row.read_time || row.readTime || '5 min read',
            date: row.date || '',
            author: row.author || 'Real stories',
            heroImg: row.hero_img || row.heroImg || '/assets/hero-collection.webp',
            imgAlt: row.img_alt || row.imgAlt || row.title,
            excerpt: row.excerpt || '',
            content: row.content || '',
            seoTitle: row.seo_title || row.seoTitle || row.title,
            metaDesc: row.meta_desc || row.metaDesc || row.excerpt,
            searchPhrase: row.search_phrase || row.searchPhrase || '',
            relatedProducts: (Array.isArray(row.related_products) && row.related_products.length > 0)
              ? row.related_products
              : ((Array.isArray(row.relatedProducts) && row.relatedProducts.length > 0)
                ? row.relatedProducts
                : (BLOG_ARTICLES.find(a => a.slug === row.slug)?.relatedProducts || [])),
            published: row.published !== false
          }));

          mergeActiveArticles(formatted);

          // Update localStorage cache
          try {
            const localCustom = getLocalCustomArticles();
            const cloudSlugs = new Set(formatted.map(a => a.slug));
            const mergedCache = [
              ...formatted,
              ...localCustom.filter(a => !cloudSlugs.has(a.slug))
            ];
            localStorage.setItem(CUSTOM_ARTICLES_KEY, JSON.stringify(mergedCache));
          } catch (e) {}

          // Refresh current view if looking at the article list or current article
          const activeSlugInUrl = getSlugFromCurrentUrl();
          const activeFilterPill = document.querySelector('.blog-filter-pill.active');
          const currentCat = activeFilterPill ? (activeFilterPill.getAttribute('data-category') || 'all') : 'all';
          if (activeSlugInUrl) {
            const target = activeArticles.find(a => a.slug === activeSlugInUrl);
            if (target) {
              openArticle(target.slug, false);
            }
          } else if (indexView && indexView.style.display !== 'none') {
            renderArticles(currentCat);
          } else if (currentArticle) {
            const refreshed = activeArticles.find(a => a.slug === currentArticle.slug);
            if (refreshed) {
              openArticle(refreshed.slug, false);
            }
          }
        } else {
          const activeSlugInUrl = getSlugFromCurrentUrl();
          if (activeSlugInUrl && !activeArticles.find(a => a.slug === activeSlugInUrl)) {
            openArticle(activeSlugInUrl, false);
          }
        }
      } catch (err) {
        isCloudArticlesLoaded = true;
        const activeSlugInUrl = getSlugFromCurrentUrl();
        if (activeSlugInUrl && !activeArticles.find(a => a.slug === activeSlugInUrl)) {
          openArticle(activeSlugInUrl, false);
        }
        console.warn('[Blog] Cloud articles fetch note:', err);
      }
    })();
  }

  // Navigation menu toggle + active state + Saved count + Quick Search
  const menuBtn = document.getElementById('btn-mobile-menu');
  const dropdown = document.getElementById('nav-dropdown');
  if (menuBtn && dropdown) {
    menuBtn.addEventListener('click', () => {
      const isHidden = dropdown.style.display === 'none' || dropdown.hidden;
      dropdown.style.display = isHidden ? 'flex' : 'none';
      dropdown.hidden = !isHidden;
    });
    dropdown.querySelectorAll('a.dropdown-link').forEach((link) => {
      const href = (link.getAttribute('href') || '').toLowerCase();
      if (href === '/blog') link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }
  try {
    const savedRaw = JSON.parse(localStorage.getItem('ttv_wishlist_ids') || '[]');
    const savedCount = Array.isArray(savedRaw) ? savedRaw.filter(Boolean).length : 0;
    const navSavedCount = document.getElementById('nav-saved-count');
    const navSavedLink = document.getElementById('nav-saved-link');
    if (navSavedCount) {
      navSavedCount.textContent = String(savedCount);
      navSavedCount.classList.toggle('is-empty', savedCount === 0);
    }
    if (navSavedLink) navSavedLink.classList.toggle('has-items', savedCount > 0);
  } catch (_) {}

  const btnSearchNav = document.getElementById('btn-search-nav');
  const quickSearchModal = document.getElementById('quick-search-modal');
  const btnCloseQuickSearch = document.getElementById('btn-close-quick-search');
  const quickSearchForm = document.getElementById('quick-search-form');
  const quickSearchInput = document.getElementById('quick-search-input');
  const quickSearchResults = document.getElementById('quick-search-results');
  const quickSearchTags = document.getElementById('qs-quick-tags');

  let blogSearchCatalog = null;
  async function loadBlogSearchCatalog() {
    if (blogSearchCatalog) return blogSearchCatalog;
    const byId = new Map();
    try {
      const stored = JSON.parse(localStorage.getItem('thetoysvirago_custom_products') || '[]');
      if (Array.isArray(stored)) stored.forEach((p) => { if (p && p.id && p.title) byId.set(p.id, p); });
    } catch (_) {}
    try {
      const res = await fetch('/base-catalog-data.json');
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list)) list.forEach((p) => { if (p && p.id && p.title && !byId.has(p.id)) byId.set(p.id, p); });
      }
    } catch (_) {}
    blogSearchCatalog = Array.from(byId.values());
    return blogSearchCatalog;
  }

  function renderBlogQuickSearch(rawQuery) {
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
    loadBlogSearchCatalog().then((items) => {
      const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const matches = items.filter((p) => `${p.title || ''} ${p.category || ''} ${p.tagline || ''} ${p.id || ''}`.toLowerCase().includes(q));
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

  if (btnSearchNav) {
    btnSearchNav.addEventListener('click', () => {
      if (!quickSearchModal) { window.location.href = '/products.html?search=open'; return; }
      if (dropdown) { dropdown.hidden = true; dropdown.style.display = 'none'; }
      quickSearchModal.removeAttribute('hidden');
      quickSearchModal.style.display = 'flex';
      loadBlogSearchCatalog();
      setTimeout(() => { if (quickSearchInput) quickSearchInput.focus(); }, 60);
    });
  }
  if (quickSearchInput) {
    quickSearchInput.addEventListener('input', () => renderBlogQuickSearch(quickSearchInput.value));
  }
  if (btnCloseQuickSearch && quickSearchModal) {
    btnCloseQuickSearch.addEventListener('click', () => {
      quickSearchModal.setAttribute('hidden', '');
      quickSearchModal.style.display = 'none';
    });
  }
  if (quickSearchModal) {
    quickSearchModal.addEventListener('click', (e) => {
      if (e.target === quickSearchModal) {
        quickSearchModal.setAttribute('hidden', '');
        quickSearchModal.style.display = 'none';
      }
    });
  }
  if (quickSearchForm) {
    quickSearchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = (quickSearchInput?.value || '').trim();
      window.location.href = q ? `/products.html?q=${encodeURIComponent(q)}` : '/products.html';
    });
  }
  document.querySelectorAll('.qs-tag-btn').forEach((tag) => {
    tag.addEventListener('click', () => {
      window.location.href = `/products.html?q=${encodeURIComponent(tag.dataset.q || '')}`;
    });
  });

  // Reading Progress Bar (shown only while reading a single article)
  const readingProgressBar = document.getElementById('blog-reading-progress');
  const readingProgressFill = document.getElementById('blog-reading-progress-fill');
  const articleReaderSection = document.getElementById('article-reader-view');
  function updateBlogReadingProgress() {
    if (!readingProgressBar || !readingProgressFill || !articleReaderSection) return;
    const isReading = window.getComputedStyle(articleReaderSection).display !== 'none';
    if (!isReading) {
      readingProgressBar.classList.remove('is-visible');
      readingProgressFill.style.width = '0%';
      return;
    }
    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.max(0, Math.min(100, (scrollTop / maxScroll) * 100));
    readingProgressBar.classList.add('is-visible');
    readingProgressFill.style.width = `${pct.toFixed(1)}%`;
  }
  window.addEventListener('scroll', updateBlogReadingProgress, { passive: true });
  window.addEventListener('resize', updateBlogReadingProgress, { passive: true });
  setTimeout(updateBlogReadingProgress, 200);

  // Stealth mode trigger
  const stealthBtn = document.getElementById('btn-stealth-nav');
  const shield = document.getElementById('stealth-shield');
  const blogAppWrapper = document.getElementById('app-wrapper');
  const blogBtnExitStealth = document.getElementById('btn-exit-stealth');
  const blogBtnShuffleStealth = document.getElementById('btn-stealth-shuffle');
  const blogOriginalTitle = document.title;

  const BLOG_STEALTH_DISGUISES = [
    { id: 'stealth-view-excel', title: 'Q4_Enterprise_Logistics_Inventory_Audit_Consolidated.xlsx - Excel' },
    { id: 'stealth-view-google', title: 'best inverter battery lagos 2026 - Google Search' },
    { id: 'stealth-view-wikipedia', title: 'Plate tectonics - Wikipedia' },
    { id: 'stealth-view-news', title: 'CBN Issues Updated Liquidity Risk Guidelines - BusinessDay' },
    { id: 'stealth-view-recipe', title: 'Authentic Smoky Party Jollof Rice Recipe - 9jaFoodie' }
  ];
  let blogStealthIdx = 0;
  let blogIsStealth = false;

  function applyBlogDisguise(idx) {
    blogStealthIdx = (idx + BLOG_STEALTH_DISGUISES.length) % BLOG_STEALTH_DISGUISES.length;
    const current = BLOG_STEALTH_DISGUISES[blogStealthIdx];
    BLOG_STEALTH_DISGUISES.forEach((d, i) => {
      const el = document.getElementById(d.id);
      if (el) {
        if (i === blogStealthIdx) {
          el.style.display = d.id === 'stealth-view-excel' ? 'flex' : 'block';
        } else {
          el.style.display = 'none';
        }
      }
    });
    document.title = current.title;
  }

  function activateBlogStealth() {
    blogIsStealth = true;
    let rnd = Math.floor(Math.random() * BLOG_STEALTH_DISGUISES.length);
    if (rnd === blogStealthIdx && BLOG_STEALTH_DISGUISES.length > 1) {
      rnd = (rnd + 1) % BLOG_STEALTH_DISGUISES.length;
    }
    applyBlogDisguise(rnd);
    if (shield) {
      shield.removeAttribute('hidden');
      shield.style.display = 'block';
    }
    if (blogAppWrapper) blogAppWrapper.style.display = 'none';
  }

  function deactivateBlogStealth() {
    blogIsStealth = false;
    if (shield) {
      shield.setAttribute('hidden', '');
      shield.style.display = 'none';
    }
    if (blogAppWrapper) blogAppWrapper.style.display = 'block';
    document.title = blogOriginalTitle;
  }

  if (stealthBtn && shield) {
    stealthBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (blogIsStealth) deactivateBlogStealth();
      else activateBlogStealth();
    });
    if (blogBtnExitStealth) {
      blogBtnExitStealth.addEventListener('click', deactivateBlogStealth);
    }
    if (blogBtnShuffleStealth) {
      blogBtnShuffleStealth.addEventListener('click', () => {
        applyBlogDisguise((blogStealthIdx + 1) % BLOG_STEALTH_DISGUISES.length);
      });
    }
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (blogIsStealth) deactivateBlogStealth();
        else activateBlogStealth();
      } else if (e.altKey && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        if (blogIsStealth) deactivateBlogStealth();
        else activateBlogStealth();
      }
    });
  }

  // -------------------------------------------------------------------------
  // BLOG LIGHT / DARK MODE TOGGLE SYSTEM
  // -------------------------------------------------------------------------
  const themeToggleBtns = document.querySelectorAll('.blog-theme-toggle');

  function updateThemeUI(theme) {
    const isLight = theme === 'light';
    if (isLight) {
      document.documentElement.classList.add('blog-light-mode');
      document.body.classList.add('blog-light-mode');
    } else {
      document.documentElement.classList.remove('blog-light-mode');
      document.body.classList.remove('blog-light-mode');
    }

    themeToggleBtns.forEach((btn) => {
      const sunIcon = btn.querySelector('.theme-icon-sun');
      const moonIcon = btn.querySelector('.theme-icon-moon');
      const label = btn.querySelector('.theme-toggle-label');

      if (sunIcon) sunIcon.style.display = isLight ? 'none' : 'inline-block';
      if (moonIcon) moonIcon.style.display = isLight ? 'inline-block' : 'none';
      if (label) label.textContent = isLight ? 'Dark Mode' : 'Light Mode';
      btn.setAttribute('aria-pressed', isLight ? 'true' : 'false');
      btn.setAttribute('title', isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode');
    });
  }

  function toggleBlogTheme() {
    const currentTheme = document.body.classList.contains('blog-light-mode') ? 'light' : 'dark';
    const nextTheme = currentTheme === 'light' ? 'dark' : 'light';
    try {
      localStorage.setItem('ttv_blog_theme', nextTheme);
    } catch (e) {}
    updateThemeUI(nextTheme);
    showToast(nextTheme === 'light' ? 'Light mode enabled' : 'Dark mode enabled');
  }

  // Initial Theme sync from localStorage
  let savedTheme = 'dark';
  try {
    savedTheme = localStorage.getItem('ttv_blog_theme') || 'dark';
  } catch (e) {}
  updateThemeUI(savedTheme);

  themeToggleBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      toggleBlogTheme();
    });
  });

  // Offline detection banner
  const offlineBanner = document.getElementById('offline-banner');
  const btnCloseOffline = document.getElementById('btn-close-offline-banner');

  function updateNetworkStatus() {
    const isOffline = !navigator.onLine;

    if (offlineBanner) {
      if (isOffline) {
        offlineBanner.removeAttribute('hidden');
        offlineBanner.style.display = 'flex';
      } else {
        offlineBanner.setAttribute('hidden', '');
        offlineBanner.style.display = 'none';
      }
    }
  }

  window.addEventListener('online', updateNetworkStatus);
  window.addEventListener('offline', updateNetworkStatus);
  if (btnCloseOffline && offlineBanner) {
    btnCloseOffline.addEventListener('click', () => {
      offlineBanner.setAttribute('hidden', '');
      offlineBanner.style.display = 'none';
    });
  }
  updateNetworkStatus();

  // Error States Gallery Modal in Blog
  const btnOpenBlogErrorStates = document.getElementById('btn-open-error-states');
  const blogErrorStatesModal = document.getElementById('error-states-modal');
  const btnCloseBlogErrorStates = document.getElementById('btn-close-error-states');

  if (btnOpenBlogErrorStates && blogErrorStatesModal) {
    btnOpenBlogErrorStates.addEventListener('click', (e) => {
      e.preventDefault();
      if (dropdown) {
        dropdown.setAttribute('hidden', '');
        dropdown.style.display = 'none';
      }
      blogErrorStatesModal.removeAttribute('hidden');
      blogErrorStatesModal.style.display = 'flex';
    });
  }

  if (btnCloseBlogErrorStates && blogErrorStatesModal) {
    btnCloseBlogErrorStates.addEventListener('click', () => {
      blogErrorStatesModal.setAttribute('hidden', '');
      blogErrorStatesModal.style.display = 'none';
    });
    blogErrorStatesModal.addEventListener('click', (e) => {
      if (e.target === blogErrorStatesModal) {
        blogErrorStatesModal.setAttribute('hidden', '');
        blogErrorStatesModal.style.display = 'none';
      }
    });
  }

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

  // Image download protection (Disable context menu & drag on blog images)
  document.addEventListener('contextmenu', (e) => {
    if (e.target && (e.target.tagName === 'IMG' || e.target.closest('img') || e.target.tagName === 'PICTURE')) {
      e.preventDefault();
      return false;
    }
  }, { capture: true });

  document.addEventListener('dragstart', (e) => {
    if (e.target && (e.target.tagName === 'IMG' || e.target.closest('img'))) {
      e.preventDefault();
      return false;
    }
  }, { capture: true });
});

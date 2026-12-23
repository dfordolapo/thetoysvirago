import { buildImageList } from './productMedia.js';
import { resolveColorHex, isLightColor, formatColorName, isRecognizedColorName } from './modules/colorResolver.js';

const STEALTH_SHIELD_HTML = `<div id="stealth-shield" class="stealth-screen" hidden>
  <div class="stealth-floating-bar" aria-label="Stealth Controls">
    <button type="button" id="btn-stealth-shuffle" class="btn-stealth-shuffle" title="Shuffle disguise">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 3 21 3 21 8"></polyline><line x1="4" y1="20" x2="21" y2="3"></line><polyline points="21 16 21 21 16 21"></polyline><line x1="15" y1="15" x2="21" y2="21"></line><line x1="4" y1="4" x2="9" y2="9"></line></svg>
      <span>Shuffle Disguise</span>
    </button>
    <button type="button" id="btn-exit-stealth" class="btn-stealth-exit" title="Exit stealth mode">
      <span class="exit-dot"></span>
      <span>Resume Session (Esc)</span>
    </button>
  </div>

  <div class="stealth-view stealth-view-excel" id="stealth-view-excel">
    <div class="stealth-app-bar">
      <div class="stealth-brand">
        <div class="excel-icon">X</div>
        <div class="stealth-file-info">
          <span class="file-name">Q4_Enterprise_Logistics_Inventory_Audit_Consolidated.xlsx</span>
          <div class="stealth-menu-row">
            <span>File</span><span>Edit</span><span>View</span><span>Insert</span>
            <span>Format</span><span>Data</span><span>Tools</span><span>Help</span>
          </div>
        </div>
      </div>
      <div class="stealth-right-actions">
        <span class="stealth-user">Last edit was 2 mins ago · AutoSave On</span>
      </div>
    </div>
    <div class="stealth-formula-bar">
      <div class="cell-address">E14</div>
      <div class="fx-label">fx</div>
      <input type="text" readonly value="=SUMIFS(Logistics_Ledger!$E$2:$E$480,Logistics_Ledger!$B$2:$B$480,&quot;EMEA-Central&quot;,Logistics_Ledger!$G$2:$G$480,&quot;>95000&quot;)" class="formula-input" />
    </div>
    <div class="stealth-grid-wrap">
      <table class="stealth-table">
        <thead>
          <tr>
            <th class="row-num-th"></th>
            <th>A</th><th>B</th><th>C</th><th>D</th><th>E</th><th>F</th><th>G</th><th>H</th>
          </tr>
        </thead>
        <tbody>
          <tr><td class="row-index">1</td><td class="col-header-cell" colspan="8"><strong>GLOBAL DISTRIBUTION &amp; RECONCILIATION SUMMARY (FY2026 Q4)</strong></td></tr>
          <tr><td class="row-index">2</td><td><strong>SKU Code</strong></td><td><strong>Category</strong></td><td><strong>Warehouse</strong></td><td><strong>Units On Hand</strong></td><td><strong>Q4 Forecast</strong></td><td><strong>Variance</strong></td><td><strong>Margin</strong></td><td><strong>Status</strong></td></tr>
          <tr><td class="row-index">3</td><td>RN-LOG-9021</td><td>Silicone Components</td><td>Lagos Hub 02</td><td>18,450</td><td>17,200</td><td class="positive">+7.2%</td><td>78.4%</td><td><span class="tag-status green">VERIFIED</span></td></tr>
          <tr><td class="row-index">4</td><td>RN-LOG-9022</td><td>Acoustic Motors 30dB</td><td>Abuja Precision</td><td>9,120</td><td>8,950</td><td class="positive">+1.9%</td><td>82.1%</td><td><span class="tag-status green">VERIFIED</span></td></tr>
          <tr><td class="row-index">5</td><td>RN-LOG-9023</td><td>Waterproof Enclosures</td><td>PH Engineering</td><td>14,300</td><td>15,000</td><td class="negative">-4.6%</td><td>74.9%</td><td><span class="tag-status amber">IN REVIEW</span></td></tr>
          <tr><td class="row-index">6</td><td>RN-LOG-9024</td><td>Discreet Outer Cartons</td><td>Kano Packaging</td><td>45,000</td><td>40,000</td><td class="positive">+12.5%</td><td>91.0%</td><td><span class="tag-status green">VERIFIED</span></td></tr>
          <tr><td class="row-index">7</td><td>RN-LOG-9025</td><td>Resonance Coils</td><td>Enugu Lab 4</td><td>6,800</td><td>6,500</td><td class="positive">+4.6%</td><td>86.5%</td><td><span class="tag-status green">VERIFIED</span></td></tr>
          <tr><td class="row-index">8</td><td>RN-LOG-9026</td><td>Magnetic Charging Pins</td><td>Ibadan Micro</td><td>22,100</td><td>21,800</td><td class="positive">+1.3%</td><td>80.2%</td><td><span class="tag-status green">VERIFIED</span></td></tr>
          <tr><td class="row-index">9</td><td><strong>TOTALS</strong></td><td> - </td><td>National</td><td><strong>115,770</strong></td><td><strong>109,450</strong></td><td class="positive"><strong>+5.8%</strong></td><td>82.2%</td><td><span class="tag-status green">BALANCED</span></td></tr>
        </tbody>
      </table>
    </div>
    <div class="stealth-sheet-tabs">
      <span class="sheet-tab active">Overview_Summary</span>
      <span class="sheet-tab">Q4_Inventory_Audit</span>
      <span class="sheet-tab">Vendor_Reconciliation</span>
      <span class="sheet-tab">+</span>
    </div>
  </div>

  <div class="stealth-view stealth-view-google" id="stealth-view-google" style="display: none;">
    <header class="g-header">
      <div class="g-header-left">
        <div class="g-logo"><span class="g-blue">G</span><span class="g-red">o</span><span class="g-yellow">o</span><span class="g-blue">g</span><span class="g-green">l</span><span class="g-red">e</span></div>
        <div class="g-search-box">
          <input type="text" class="g-search-input" value="best inverter battery lagos 2026" readonly />
          <span class="g-search-icons">
            <svg class="g-icon" viewBox="0 0 24 24" fill="#4285f4"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/><path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/></svg>
            <svg class="g-icon" viewBox="0 0 24 24" fill="#ea4335"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
          </span>
        </div>
      </div>
    </header>
    <nav class="g-nav-tabs">
      <span class="g-tab active"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg> All</span>
      <span class="g-tab">Shopping</span>
      <span class="g-tab">Maps</span>
      <span class="g-tab">Images</span>
      <span class="g-tab">News</span>
      <span class="g-tab">Videos</span>
      <span class="g-tab">More</span>
      <span class="g-tools-btn">Tools</span>
    </nav>
    <div class="g-results-wrap">
      <div class="g-stats">About 1,480,000 results (0.34 seconds)</div>
      <article class="g-result-card">
        <div class="g-cite">
          <span class="g-cite-icon">⚡</span>
          <div class="g-cite-text">
            <span class="g-site-name">EnergyMall Nigeria</span>
            <span class="g-site-url">https://energymall.ng › solar › inverter-batteries-lagos</span>
          </div>
        </div>
        <h2 class="g-title">Best Tubular &amp; Lithium Inverter Batteries in Lagos (2026 Price Guide)</h2>
        <p class="g-snippet">Compare verified prices for 220Ah tubular and 48V 100Ah lithium wall-mount inverter batteries across Lagos Island, Lekki, and Ikeja. Features comprehensive warranty terms, cycle lifespan comparisons, and same-day installation options.</p>
        <div class="g-sitelinks">
          <span>220Ah Tubular Series</span> · <span>Lithium LiFePO4 5kWh</span> · <span>Lekki Delivery &amp; Setup</span> · <span>Simba Den Authorized</span>
        </div>
      </article>
      <article class="g-result-card">
        <div class="g-cite">
          <span class="g-cite-icon">🔌</span>
          <div class="g-cite-text">
            <span class="g-site-name">TechCabal Reviews</span>
            <span class="g-site-url">https://techcabal.com › 2026/01 › lagos-power-backup-guide</span>
          </div>
        </div>
        <h2 class="g-title">Top 7 Inverter Batteries for Nigerian Homes and Offices · Real Benchmarks</h2>
        <p class="g-snippet">Detailed evaluation of Luminous, Eastman, Felicity Solar, and Quanta batteries under standard Nigerian power conditions. Real-world discharge cycle tests, heat endurance in coastal Lagos, and inverter compatibility charts.</p>
      </article>
      <div class="g-paa-box">
        <div class="g-paa-title">People also ask</div>
        <div class="g-paa-item"><span>Which inverter battery lasts longest in Nigerian weather?</span> <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#70757a" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg></div>
        <div class="g-paa-item"><span>What is the current price of 200Ah tubular battery in Lagos?</span> <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#70757a" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg></div>
        <div class="g-paa-item"><span>Is lithium LiFePO4 battery better than tubular battery for home solar?</span> <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#70757a" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg></div>
      </div>
      <article class="g-result-card">
        <div class="g-cite">
          <span class="g-cite-icon">☀️</span>
          <div class="g-cite-text">
            <span class="g-site-name">Simba Solar Hub</span>
            <span class="g-site-url">https://simbasolar.com.ng › power › authorized-dealer</span>
          </div>
        </div>
        <h2 class="g-title">Authorized Solar &amp; Inverter Power Systems · Victoria Island &amp; Ikeja</h2>
        <p class="g-snippet">Official manufacturer direct distributor. Heavy-duty deep cycle batteries engineered for erratic grid voltage. Free professional site assessment across Greater Lagos with 24-month doorstep warranty coverage.</p>
      </article>
    </div>
  </div>

  <div class="stealth-view stealth-view-wikipedia" id="stealth-view-wikipedia" style="display: none;">
    <header class="wiki-header">
      <div class="wiki-brand">
        <span class="wiki-logo-mark">W</span>
        <div class="wiki-brand-text">
          <strong>WIKIPEDIA</strong>
          <span>The Free Encyclopedia</span>
        </div>
      </div>
      <div class="wiki-search-bar">
        <input type="text" value="Plate tectonics" readonly class="wiki-search-input" />
        <button type="button" class="wiki-search-btn">Search</button>
      </div>
      <div class="wiki-user-tools">
        <span>Create account</span> · <span>Log in</span>
      </div>
    </header>
    <div class="wiki-body-wrap">
      <aside class="wiki-sidebar">
        <div class="wiki-toc-title">Contents</div>
        <ol class="wiki-toc-list">
          <li><a href="#wiki-overview">1 Overview</a></li>
          <li><a href="#wiki-key-principles">2 Key principles</a></li>
          <li><a href="#wiki-types-boundaries">3 Types of plate boundaries</a></li>
          <li><a href="#wiki-driving-forces">4 Driving forces</a></li>
          <li><a href="#wiki-supercontinent">5 Supercontinent cycle</a></li>
        </ol>
      </aside>
      <main class="wiki-article">
        <h1 class="wiki-article-title">Plate tectonics</h1>
        <div class="wiki-article-subtitle">From Wikipedia, the free encyclopedia</div>
        <div class="wiki-meta-row">
          <span>Article</span> · <span>Talk</span> · <span>Read</span> · <span>View source</span> · <span>View history</span>
        </div>
        <div class="wiki-infobox">
          <div class="wiki-infobox-header">Plate Tectonics</div>
          <div class="wiki-infobox-diagram">
            <div class="diagram-crust">Oceanic &amp; Continental Crust</div>
            <div class="diagram-litho">Lithospheric Plate (Rigid)</div>
            <div class="diagram-ashteno">Asthenosphere (Convecting Mantle)</div>
          </div>
          <table class="wiki-infobox-table">
            <tr><th>Domain</th><td>Geodynamics, Geology</td></tr>
            <tr><th>First proposed</th><td>Alfred Wegener (1912)</td></tr>
            <tr><th>Modern synthesis</th><td>1965 - 1967</td></tr>
            <tr><th>Rate of motion</th><td>10 to 100 mm/year</td></tr>
            <tr><th>Major plates</th><td>Pacific, North American, Eurasian, African, Antarctic, Indo-Australian, South American</td></tr>
          </table>
        </div>
        <p class="wiki-lead">
          <strong>Plate tectonics</strong> (from the Late Latin <em>tectonicus</em>, from Ancient Greek τεκτονικός 'pertaining to building') is the generally accepted scientific theory that Earth's outer rigid lithosphere is broken into several large and small tectonic plates that move slowly over the mechanically weaker asthenosphere below.
        </p>
        <p>
          The model builds on the concept of continental drift, an idea developed during the first decades of the 20th century. The geoscientific community accepted plate-tectonic theory after seafloor spreading was validated in the late 1950s and early 1960s.
        </p>
        <h2 id="wiki-key-principles" class="wiki-h2">Key principles</h2>
        <p>
          The outer layers of Earth are divided into the lithosphere and the asthenosphere. The division is based on mechanical properties rather than chemical composition alone. The lithosphere is cooler and more rigid, comprising the crust and the uppermost part of the mantle.
        </p>
        <h2 id="wiki-types-boundaries" class="wiki-h2">Types of plate boundaries</h2>
        <p>
          Three primary types of plate boundaries exist along tectonic margins:
        </p>
        <ul class="wiki-bullet-list">
          <li><strong>Divergent boundaries</strong>: where two plates slide apart from each other (e.g., Mid-Atlantic Ridge).</li>
          <li><strong>Convergent boundaries</strong>: where two plates slide toward each other, forming either a subduction zone or continental collision (e.g., Himalayas, Andes).</li>
          <li><strong>Transform boundaries</strong>: where plates slide past one another horizontally along fault lines (e.g., San Andreas Fault).</li>
        </ul>
      </main>
    </div>
  </div>

  <div class="stealth-view stealth-view-news" id="stealth-view-news" style="display: none;">
    <header class="news-masthead">
      <div class="news-top-strip">
        <span>Tuesday, October 27, 2026 · West Africa Edition</span>
        <span class="news-edition-links">Markets · Companies · Policy · Tech · Real Estate</span>
      </div>
      <div class="news-main-bar">
        <div class="news-logo">BUSINESSDAY</div>
        <div class="news-tagline">Insight &amp; Intelligence for African Commerce</div>
      </div>
      <div class="news-ticker">
        <span class="ticker-label">MARKETS TODAY</span>
        <span class="ticker-items">NGX ASI 104,280.12 <strong class="pos">▲ +0.38%</strong> | BRENT CRUDE $74.60 <strong class="neg">▼ -0.25%</strong> | NAFEM USD/NGN 1,510.40 | INTERBANK CALL RATE 26.50%</span>
      </div>
    </header>
    <div class="news-body-wrap">
      <article class="news-article">
        <div class="news-badge">MONETARY POLICY &amp; BANKING</div>
        <h1 class="news-headline">CBN Issues Updated Liquidity Risk Guidelines Ahead of Q1 MPC Policy Review</h1>
        <p class="news-deck">Commercial lenders required to maintain enhanced high-quality liquid asset buffers to bolster interbank settlement resilience amid ongoing macroeconomic stabilization.</p>
        <div class="news-byline-row">
          <div class="byline-left">
            <strong>By Economics &amp; Banking Bureau</strong>
            <span>Published Oct 27, 2026 · 4 min read</span>
          </div>
          <div class="byline-share">
            <span>Share: X · LinkedIn · Email</span>
          </div>
        </div>
        <div class="news-content">
          <p><strong>ABUJA</strong> - The Central Bank of Nigeria has circulated revised liquidity risk guidelines to all licensed deposit money banks and discount houses, reinforcing statutory capital adequacy ratios and establishing stricter supervisory surveillance on short-term interbank exposures.</p>
          <p>According to the regulatory circular signed by the Director of Financial Policy and Regulation, tier-1 institutions must sustain an adjusted Liquidity Coverage Ratio (LCR) designed to withstand 30-day liquidity stress scenarios across varying foreign exchange inflow cycles.</p>
          <blockquote class="news-quote">
            "The objective is to consolidate the stability of the domestic financial architecture while deepening private sector credit transmission across manufacturing, clean energy, and agricultural export value chains," the document stated.
          </blockquote>
          <p>Analysts at Lagos-based investment houses noted that the directive reflects sustained coordination between monetary authorities and fiscal debt managers, aiming to stabilize sovereign bond yields and anchor inflationary expectations following the third-quarter monetary policy committee resolutions.</p>
          <p>Treasury desks across major commercial banks indicated that liquidity conditions remained orderly, with interbank repo rates trading within the asymmetric corridor around the Monetary Policy Rate (MPR).</p>
        </div>
      </article>
      <aside class="news-sidebar">
        <div class="sidebar-block">
          <h3 class="sidebar-title">MOST READ TODAY</h3>
          <ol class="sidebar-list">
            <li><strong>Manufacturers report 18% improvement in domestic input sourcing</strong></li>
            <li><strong>Lagos State concludes concession agreement for Fourth Mainland Bridge Phase 1</strong></li>
            <li><strong>Tech startups secure $140m in regional logistics and fintech seed rounds</strong></li>
            <li><strong>Agric commodity exchange records record sorghum and sesame contracts</strong></li>
          </ol>
        </div>
      </aside>
    </div>
  </div>

  <div class="stealth-view stealth-view-recipe" id="stealth-view-recipe" style="display: none;">
    <header class="recipe-header">
      <div class="recipe-brand">
        <span class="recipe-logo">9JAFOODIE</span>
        <span class="recipe-sub">Authentic African Recipes &amp; Everyday Kitchen Notes</span>
      </div>
      <nav class="recipe-nav">
        <span>Rice Dishes</span> · <span>Soups &amp; Stews</span> · <span>Small Chops</span> · <span>Meal Prep</span> · <span>Kitchen Tips</span>
      </nav>
    </header>
    <div class="recipe-container">
      <div class="recipe-breadcrumbs">Home › Rice &amp; Grains › Authentic Lagos Party Jollof</div>
      <h1 class="recipe-title">Authentic Smoky Nigerian Party Jollof Rice (The Secret to That Lagos Party Flavor)</h1>
      <div class="recipe-meta-cards">
        <div class="meta-card"><span class="m-label">PREP TIME</span><span class="m-val">20 Mins</span></div>
        <div class="meta-card"><span class="m-label">COOK TIME</span><span class="m-val">50 Mins</span></div>
        <div class="meta-card"><span class="m-label">TOTAL TIME</span><span class="m-val">1 Hr 10 Mins</span></div>
        <div class="meta-card"><span class="m-label">SERVINGS</span><span class="m-val">8 People</span></div>
        <div class="meta-card"><span class="m-label">RATING</span><span class="m-val">★ 4.9 (380+ reviews)</span></div>
      </div>
      <div class="recipe-body-content">
        <p class="recipe-intro">
          There is a distinct aroma and smoky bottom-pan taste that makes Nigerian party jollof rice unforgettable. The secret isn't firewood alone: it's the specific ratio of red bell peppers (tatashe) to tomatoes, a heavily reduced pepper paste, and letting the rice steam tightly under foil until it catches slightly on the base of the cast iron pot.
        </p>
        <div class="recipe-card-box">
          <h2 class="rc-title">Ingredients Checklist</h2>
          <div class="rc-columns">
            <div class="rc-col">
              <h3 class="rc-sub">For The Jollof Pepper Base:</h3>
              <ul class="rc-list">
                <li><input type="checkbox" checked /> 6 large Red Bell Peppers (Tatashe), deseeded</li>
                <li><input type="checkbox" checked /> 4 Scotch Bonnet Peppers (Atarodo)</li>
                <li><input type="checkbox" checked /> 5 medium Plum Tomatoes</li>
                <li><input type="checkbox" checked /> 2 medium Red Onions</li>
                <li><input type="checkbox" checked /> 1 thumb-sized fresh Ginger &amp; 3 Garlic cloves</li>
                <li><input type="checkbox" checked /> 100g double concentrated Tomato Paste</li>
              </ul>
            </div>
            <div class="rc-col">
              <h3 class="rc-sub">For The Rice &amp; Aromatics:</h3>
              <ul class="rc-list">
                <li><input type="checkbox" checked /> 4 cups Long grain parboiled rice (washed thoroughly)</li>
                <li><input type="checkbox" checked /> 2.5 cups rich beef or chicken bone broth</li>
                <li><input type="checkbox" checked /> 1 cup vegetable cooking oil</li>
                <li><input type="checkbox" checked /> 1 tbsp dried Thyme &amp; 1 tbsp Curry powder</li>
                <li><input type="checkbox" checked /> 4 whole dried Bay leaves</li>
                <li><input type="checkbox" checked /> 2 tbsp unsalted butter (for finishing sheen)</li>
                <li><input type="checkbox" checked /> 1 medium onion (sliced for frying base)</li>
              </ul>
            </div>
          </div>
          <h2 class="rc-title" style="margin-top: 24px;">Step-by-Step Instructions</h2>
          <ol class="rc-steps">
            <li><strong>Blend &amp; Boil the Pepper Base:</strong> Blend the tatashe, atarodo, plum tomatoes, onions, ginger, and garlic into a smooth puree. Pour into a saucepan and boil over medium-high heat until the water evaporates and you are left with a thick paste.</li>
            <li><strong>Fry the Base:</strong> In a heavy-bottomed pot, heat the vegetable oil and fry sliced onions until fragrant and lightly caramelized. Add the tomato paste and fry for 5 minutes until it darkens slightly. Pour in the boiled pepper puree and fry for 15 minutes, stirring continuously until oil floats to the top.</li>
            <li><strong>Season &amp; Add Stock:</strong> Add thyme, curry powder, bay leaves, seasoning cubes, and salt. Pour in your hot meat stock and bring to a rolling boil. Taste and adjust seasoning; it should taste slightly saltier than usual because the rice will absorb it.</li>
            <li><strong>Add Rice &amp; Seal:</strong> Stir in the thoroughly washed and drained parboiled rice. The liquid should sit just level with the top of the rice. Cover the pot with heavy-duty aluminum foil to trap every drop of steam, then clamp the pot lid down firmly.</li>
            <li><strong>Low Heat Steam:</strong> Turn the heat down to low. Let the rice steam undisturbed for 30 minutes. Uncover, gently turn with a wooden spoon or spatula from the bottom up, place butter slices on top, reseal with foil, and let it cook for another 10 to 15 minutes.</li>
            <li><strong>The Signature Party Burn:</strong> For that authentic smoky aroma, increase heat to medium-low for the final 5 minutes until you hear a gentle crackle and smell that distinct rich smokiness. Turn off heat and let it rest for 10 minutes before serving.</li>
          </ol>
        </div>
      </div>
    </div>
  </div>
</div>`;

const CATEGORY_LABELS = {
  toys: 'Luxury Adult Toys & Vibrators',
  lingerie: 'Sensual Lingerie & Robes',
  wellness: 'Intimate Wellness & Personal Care',
  bdsm: 'BDSM & Bondage Essentials',
  couples: 'Couples Games & Dual Pleasure',
  lubes: 'Intimate Lubricants & Glides',
  games: 'Couples Games & Intimacy Decks'
};

function inferCategory(product = {}) {
  const explicit = String(product.category || '').toLowerCase().trim();
  if (explicit) return explicit;

  const haystack = [
    product.sku,
    product.id,
    product.title,
    product.description,
    product.desc
  ].filter(Boolean).join(' ').toLowerCase();

  if (/(lingerie|bra\b|panty|panties|teddy|robe|pasties|garter|bodysuit|corset|chemise|babydoll|stocking|thong)/.test(haystack)) return 'lingerie';
  if (/(lube|glide|lubricant|massage oil|intimate oil)/.test(haystack)) return 'lubes';
  if (/(bdsm|bondage|cuff|restraint|collar|leash|rope|blindfold|paddle|flogger|harness)/.test(haystack)) return 'bdsm';
  if (/(game|card|deck|dare|confession)/.test(haystack)) return 'games';
  if (/(couple|duo|partner)/.test(haystack)) return 'couples';
  if (/(clean|wash|wellness|hygiene)/.test(haystack)) return 'wellness';
  return 'toys';
}

const EM_DASH_REGEX = new RegExp('\\u2014|&' + 'mdash;|&#' + '8212;', 'g');

function stripEmDash(value = '') {
  return String(value).replace(EM_DASH_REGEX, ' - ');
}

function escapeHtml(value = '') {
  return stripEmDash(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parsePrice(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const digits = String(value || '').replace(/[^0-9.]/g, '');
  const amount = Number(digits);
  return Number.isFinite(amount) ? amount : 0;
}

function formatNaira(amount) {
  return `\u20a6${Number(amount || 0).toLocaleString('en-NG')}`;
}

function cleanSpecPair(rawLabel, rawValue) {
  let label = String(rawLabel || '').trim().replace(/:+$/, '').trim();
  let value = String(rawValue || '').trim();
  if (!label && value.includes(':')) {
    const idx = value.indexOf(':');
    const candidate = value.slice(0, idx).trim();
    if (candidate && candidate.length <= 40) {
      label = candidate;
      value = value.slice(idx + 1).trim();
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
  return { label, value };
}
function normalizeSpecs(specs) {
  if (!specs) return [];
  if (typeof specs === 'string') {
    const text = specs.trim();
    if (!text) return [];
    if (text.startsWith('{') || text.startsWith('[')) {
      try {
        return normalizeSpecs(JSON.parse(text));
      } catch (err) {
        // fall through to plain-text parsing
      }
    }
    return text
      .split(/[;\n]/)
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => cleanSpecPair('', part))
      .filter((item) => item.value);
  }
  if (Array.isArray(specs)) {
    return specs
      .map((item) => {
        if (!item) return null;
        if (typeof item === 'string') return cleanSpecPair('', item);
        return cleanSpecPair(
          item.label || item.name || item.key || '',
          item.value || item.detail || item.text || ''
        );
      })
      .filter((item) => item && item.value);
  }
  if (typeof specs === 'object') {
    return Object.entries(specs)
      .map(([label, value]) => cleanSpecPair(label, value == null ? '' : String(value)))
      .filter((item) => item.value);
  }
  return [cleanSpecPair('Details', String(specs))];
}

function normalizeSizes(sizes) {
  if (!sizes) return [];
  if (Array.isArray(sizes)) return sizes.map(String).filter(Boolean);
  if (typeof sizes === 'object') return Object.keys(sizes).filter(Boolean);
  const text = String(sizes).trim();
  if (!text) return [];
  if (text.startsWith('[') || text.startsWith('{')) {
    try {
      return normalizeSizes(JSON.parse(text));
    } catch (err) {
      // fall through
    }
  }
  return text.split(',').map((part) => part.trim()).filter(Boolean);
}

function dedupeSpecs(items) {
  const seenLabels = new Set();
  const seenValues = new Set();
  return items.filter((item) => {
    if (!item || !item.value) return false;
    const normLabel = (item.label || '').toLowerCase().replace(/:+$/, '').trim();
    const normVal = String(item.value).toLowerCase().trim();
    if (normLabel && seenLabels.has(normLabel)) return false;
    if (seenValues.has(normVal)) return false;
    if (normLabel) seenLabels.add(normLabel);
    seenValues.add(normVal);
    return true;
  });
}

function toAbsolute(url, siteUrl) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  return `${siteUrl}${url.startsWith('/') ? '' : '/'}${url}`;
}

function withWidth(url, width) {
  if (!url || !/\/product-image\//.test(url)) return url;
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}w=${width}`;
}

function jsonForScript(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

export function renderProductPage(product = {}, options = {}) {
  const siteUrl = String(options.siteUrl || 'https://www.thetoysvirago.shop').replace(/\/+$/, '');
  const id = String(product.id || options.id || '').trim();
  const title = stripEmDash(String(product.title || 'TheToysVirago Product').trim());
  const pageUrl = options.pageUrl || `${siteUrl}/products/${encodeURIComponent(id)}`;

  const price = parsePrice(product.price);
  const priceStr = price > 0 ? formatNaira(price) : (product.priceStr || '');
  const originalPrice = parsePrice(product.original_price || product.originalPrice);
  const category = inferCategory(product);
  const categoryLabel = CATEGORY_LABELS[category] || 'Intimate Essentials';
  const rawBadge = stripEmDash(String(product.badge || '').trim());
  const tagline = stripEmDash(String(product.tagline || '').trim());
  const inStockRaw = product.in_stock !== undefined ? product.in_stock : product.inStock;
  const inStock = !(inStockRaw === false || inStockRaw === 'false' || inStockRaw === 0);
  const badge = (() => {
    if (!inStock) return 'OUT OF STOCK';
    const up = rawBadge.toUpperCase();
    if (!up) return '';
    if (up === 'UNAVAILABLE' || up === 'OUT OF STOCK' || up === 'SOLD OUT') return 'OUT OF STOCK';
    if (up.includes('PRE-ORDER') || up.includes('PREORDER')) return 'PRE-ORDER';
    if (up.includes('ABUJA')) return up.includes('ONLY') ? 'ABUJA ONLY' : 'ABUJA EXCLUSIVE';
    if (up === 'BESTSELLER' || up === 'BEST SELLER') return 'BESTSELLER';
    return '';
  })();

  const rawDescription = stripEmDash(String(product.description || product.desc || '').trim());
  const description = rawDescription ||
    `Shop ${title} at TheToysVirago Nigeria. 100% plain packaging and discreet nationwide delivery.`;
  const descriptionPlain = description.replace(/\s+/g, ' ').trim();
  const metaDescription = descriptionPlain.length > 160
    ? `${descriptionPlain.slice(0, 157).trim()}...`
    : descriptionPlain;
  const descriptionParagraphs = description
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);

  const specs = dedupeSpecs([
    ...normalizeSpecs(product.specs),
    ...(product.material ? [{ label: 'Material', value: String(product.material) }] : []),
    ...(product.acoustics ? [{ label: 'Sensation', value: String(product.acoustics) }] : [])
  ]);
  const SIZE_ONLY_NAME_RE = /^(xs|s|m|l|xl|xxl|2xl|3xl|4xl|one\s*size|free\s*size)$/i;
  const rawVariantsAll = Array.isArray(product.variants) ? product.variants : [];
  const onlyClothingSizesInVariants = rawVariantsAll.length > 0 && rawVariantsAll.every((v) => v && SIZE_ONLY_NAME_RE.test(String(v.name || '').trim()));
  const rawVariants = onlyClothingSizesInVariants ? [] : rawVariantsAll;
  const sizes = normalizeSizes(product.sizes && product.sizes.length ? product.sizes : (onlyClothingSizesInVariants ? rawVariantsAll.map((v) => v.name) : []));

  const providedImages = Array.isArray(options.imageUrls) ? options.imageUrls.filter(Boolean) : [];
  const imageUrls = providedImages.length
    ? providedImages
    : buildImageList(product).map((src) => toAbsolute(src, siteUrl));
  const galleryImages = imageUrls.length ? imageUrls : [`${siteUrl}/assets/og-cover.jpg`];
  const primaryImage = galleryImages[0];
  const altBase = `${title} - ${categoryLabel} | TheToysVirago Nigeria`;
  const sku = String(product.sku || id);
  const pdpShareText = `Thought you might like this from TheToysVirago: ${String(title || 'this piece').replace(/\u2014/g, '-').trim()} - ${pageUrl}`;
  const pdpWaShareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(pdpShareText)}`;
  const pdpCompactVariants = rawVariants.filter((v) => v && v.name).map((v) => ({
    name: String(v.name).trim(),
    price: Number(v.price) || 0,
    img: v.img ? toAbsolute(v.img, siteUrl) : ''
  }));

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: title,
    image: galleryImages,
    description: descriptionPlain,
    sku,
    category: categoryLabel,
    brand: { '@type': 'Brand', name: 'TheToysVirago' },
    offers: {
      '@type': 'Offer',
      url: pageUrl,
      priceCurrency: 'NGN',
      price: price > 0 ? price : undefined,
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: 'TheToysVirago' }
    }
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteUrl}/` },
      { '@type': 'ListItem', position: 2, name: 'Products', item: `${siteUrl}/products.html` },
      { '@type': 'ListItem', position: 3, name: title, item: pageUrl }
    ]
  };

  const thumbnails = galleryImages.map((src, index) => `
        <button type="button" class="thumb-btn${index === 0 ? ' is-active' : ''}" data-gallery-src="${escapeHtml(src)}" aria-label="View photo ${index + 1} of ${galleryImages.length}">
          <img src="${escapeHtml(withWidth(src, 240))}" alt="${escapeHtml(index === 0 ? altBase : `${altBase} - view ${index + 1}`)}" loading="${index === 0 ? 'eager' : 'lazy'}" decoding="async" width="240" height="240" />
        </button>`).join('');

  const specsHtml = specs.length ? `
      <section class="spec-table-wrap" aria-label="Product specifications and details">
        <h2 class="section-subheading">Specifications &amp; Details</h2>
        <dl class="spec-dl">
          ${specs.map((spec) => `<div class="spec-row"><dt>${escapeHtml(spec.label || 'Feature')}</dt><dd>${escapeHtml(spec.value)}</dd></div>`).join('')}
        </dl>
      </section>` : '';

  const isColorVariant = (v) => {
    if (!v || !v.name) return false;
    const name = String(v.name).trim();
    if (/\(.*\)|\bpack\b|\bpiece\b|\bsize\b|\bthrust|\brotat/i.test(name)) return false;
    return isRecognizedColorName(name);
  };

  const allVariantsAreColors = rawVariants.length > 0 && rawVariants.every(isColorVariant);
  const variantPrices = rawVariants.map((v) => Number(v.price) || 0).filter((p) => p > 0);
  const hasDiffVariantPrices = new Set(variantPrices).size > 1;

  const isOptionVariants = !allVariantsAreColors && rawVariants.some((v) => !isColorVariant(v));

  const variants = rawVariants.filter((v) => v && v.name).map((v, i) => {
    const explicit = (v.img && !/^data:/i.test(String(v.img))) ? String(v.img) : '';
    const index = Number.isInteger(v.imgIndex) ? v.imgIndex : i;
    const mapped = explicit || galleryImages[index] || galleryImages[0] || '';
    const isCol = isColorVariant(v);
    const hasSpecificPrice = !isCol && Number(v.price) > 0;
    const vPrice = hasSpecificPrice ? Number(v.price) : 0;
    const vPriceStr = hasSpecificPrice ? (v.priceStr || `₦${vPrice.toLocaleString()}`) : '';
    return {
      name: formatColorName(v.name),
      isColor: isCol,
      price: vPrice,
      priceStr: vPriceStr,
      color: resolveColorHex(v.color, v.name),
      image: mapped ? toAbsolute(mapped, siteUrl) : ''
    };
  });

  const variantsHtml = variants.length ? (
    isOptionVariants ? `
      <div class="variant-block" aria-label="Available editions and options">
        <div class="variant-label-title">Edition</div>
        <div class="variant-pills-row">
          ${variants.map((v) => {
            const explicitAttr = v.price ? ` data-price="${v.price}" data-pricestr="${v.priceStr}"` : '';
            const imgAttr = v.image ? ` data-img="${escapeHtml(v.image)}"` : '';
            return `<button type="button" class="variant-option-pill" data-name="${escapeHtml(v.name)}"${explicitAttr}${imgAttr}>${escapeHtml(v.name)}</button>`;
          }).join('')}
        </div>
      </div>` : `
      <div class="variant-block" aria-label="Available colors">
        <div class="variant-label-title">Color: <span id="active-color-name"></span></div>
        <div class="color-swatches-row">
          ${variants.map((v) => {
            const hex = resolveColorHex(v.color, v.name);
            const border = isLightColor(hex) ? 'border: 1px solid #cbd5e1;' : 'border: 1px solid rgba(0,0,0,0.15);';
            return `<button type="button" class="color-swatch-btn" data-color="${escapeHtml(v.name)}"${v.image ? ` data-img="${escapeHtml(v.image)}"` : ''} title="${escapeHtml(v.name)}" aria-label="Select ${escapeHtml(v.name)}" style="background: ${hex}; ${border}"></button>`;
          }).join('')}
        </div>
      </div>`
  ) : '';

  const showSizeGuide = Boolean(
    String(category || '').toLowerCase() === 'lingerie' ||
    sizes.some((s) => /^(xs|s|m|l|xl|xxl|2xl)$/i.test(String(s).trim()))
  );
  const sizeGuideHtml = showSizeGuide ? `
        <details class="size-guide-details">
          <summary class="size-guide-summary">Size Guide (UK / Bust / Waist)</summary>
          <div class="size-guide-body">
            <div class="size-guide-row"><span><strong>S</strong></span><span>UK 6 - 8</span><span>Bust 32 - 34" · Waist 24 - 26"</span></div>
            <div class="size-guide-row"><span><strong>M</strong></span><span>UK 10 - 12</span><span>Bust 35 - 37" · Waist 27 - 29"</span></div>
            <div class="size-guide-row"><span><strong>L</strong></span><span>UK 12 - 14</span><span>Bust 38 - 40" · Waist 30 - 33"</span></div>
            <div class="size-guide-row"><span><strong>XL</strong></span><span>UK 14 - 16</span><span>Bust 41 - 43" · Waist 34 - 37"</span></div>
            <p class="size-guide-note">Stretch lace &amp; mesh styles have gentle give. Between sizes? Size up for relaxed comfort.</p>
          </div>
        </details>` : '';

  const sizesHtml = sizes.length ? `
        <div class="variant-block" aria-label="Available sizes">
        <div class="variant-label-title">Size</div>
        <div class="sizes-pills-row">
          ${sizes.map((size, i) => `<button type="button" class="size-static-pill${i === 0 ? ' is-active' : ''}" data-size="${escapeHtml(size)}" aria-pressed="${i === 0 ? 'true' : 'false'}">${escapeHtml(size)}</button>`).join('')}
        </div>
        ${sizeGuideHtml}
      </div>` : (sizeGuideHtml ? `<div class="variant-block">${sizeGuideHtml}</div>` : '');

  const relatedProducts = Array.isArray(options.relatedProducts) ? options.relatedProducts.filter((r) => r && r.id && r.title) : [];
  const relatedTitle = stripEmDash(String(options.relatedTitle || 'You May Also Like'));
  const relatedAllHref = String(options.relatedAllHref || '/products.html');
  const relatedAllLabel = stripEmDash(String(options.relatedAllLabel || 'View All'));
  const relatedHtml = relatedProducts.length ? `
  <section class="pdp-related-section" aria-label="${escapeHtml(relatedTitle)}">
    <div class="pdp-related-inner">
      <div class="pdp-related-head">
        <div>
          <h2 class="pdp-related-title">${escapeHtml(relatedTitle)}</h2>
        </div>
        <a href="${escapeHtml(relatedAllHref)}" class="pdp-related-all">${escapeHtml(relatedAllLabel)} &rarr;</a>
      </div>
      <div class="pdp-related-grid">
        ${relatedProducts.slice(0, 4).map((rp) => {
          const rpImg = String(rp.img || '/assets/product-rose.webp');
          const rpPrice = Number(rp.price) > 0 ? formatNaira(rp.price) : '';
          return `
        <a href="/products/${encodeURIComponent(rp.id)}" class="pdp-related-card">
          <div class="pdp-related-img-wrap">
            ${rp.badge ? `<span class="pdp-related-badge">${escapeHtml(rp.badge)}</span>` : ''}
            <img src="${escapeHtml(rpImg)}" alt="${escapeHtml(rp.title)}" loading="lazy" decoding="async" />
          </div>
          <div class="pdp-related-meta">
            <h3>${escapeHtml(rp.title)}</h3>
            ${rpPrice ? `<span class="pdp-related-price">${escapeHtml(rpPrice)}</span>` : ''}
          </div>
        </a>`;
        }).join('')}
      </div>
    </div>
  </section>` : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}${priceStr ? ` (${escapeHtml(priceStr)})` : ''} | TheToysVirago Nigeria</title>
  <meta name="description" content="${escapeHtml(metaDescription)}" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <link rel="canonical" href="${escapeHtml(pageUrl)}" />
  <link rel="icon" type="image/x-icon" href="/favicon.ico" />
  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
  <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png" />
  <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192x192.png" />
  <link rel="icon" type="image/png" sizes="512x512" href="/favicon-512x512.png" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <link rel="shortcut icon" href="/favicon.ico" />

  <meta property="og:type" content="product" />
  <meta property="og:site_name" content="TheToysVirago" />
  <meta property="og:title" content="${escapeHtml(`${title}${priceStr ? ` (${priceStr})` : ''} | TheToysVirago`)}" />
  <meta property="og:description" content="${escapeHtml(metaDescription)}" />
  <meta property="og:url" content="${escapeHtml(pageUrl)}" />
  <meta property="og:image" content="${escapeHtml(primaryImage)}" />
  <meta property="og:image:secure_url" content="${escapeHtml(primaryImage)}" />
  <meta property="og:image:alt" content="${escapeHtml(altBase)}" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(`${title} | TheToysVirago`)}" />
  <meta name="twitter:description" content="${escapeHtml(metaDescription)}" />
  <meta name="twitter:image" content="${escapeHtml(primaryImage)}" />
  <meta name="twitter:image:alt" content="${escapeHtml(altBase)}" />

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600;1,700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet" />

  <script type="application/ld+json">${jsonForScript(productJsonLd)}</script>
  <script type="application/ld+json">${jsonForScript(breadcrumbJsonLd)}</script>

  <style>
    :root {
      --bg: #ffffff;
      --bg-alt: #fafafa;
      --card-bg: #ffffff;
      --ink: #0a0a10;
      --ink-2: #38383e;
      --ink-3: #78787e;
      --ink-4: #b8b8c0;
      --muted: #78787e;
      --border: #e5e5ea;
      --border-d: #c8c8d2;
      --border-light: #f4f4f6;
      --ruby: #c0112f;
      --ruby-light: rgba(192, 17, 47, 0.08);
      --black: #0a0a10;
      --white: #ffffff;
      --off: #fafafa;
      --mist: #f4f4f6;
      --ruby-b: rgba(192, 17, 47, 0.2);
      --ruby-l: rgba(192, 17, 47, 0.08);
      --sans: 'Plus Jakarta Sans', -apple-system, sans-serif;
      --r-sm: 6px;
      --r-pill: 9999px;
      --ease: all 0.28s cubic-bezier(0.16, 1, 0.3, 1);
      --sh-md: 0 4px 16px rgba(0, 0, 0, 0.1), 0 12px 40px rgba(0, 0, 0, 0.08);
      --radius-btn: 8px;
      --serif: 'Cormorant Garamond', Georgia, serif;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; }
    body {
      background-color: var(--bg);
      color: var(--ink-2);
      font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
      padding-top: 104px;
    }
    h1, h2, h3, h4, h5 { font-family: var(--serif); font-weight: 700; line-height: 1.1; }
    a { color: inherit; text-decoration: none; }
    img { max-width: 100%; display: block; }

    /* ── TOP NAV BAR (MATCHES THE REST OF THE SITE) ── */
    .main-header {
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 1000;
      background: var(--ink);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 9999px;
      max-width: 1240px;
      width: calc(100% - 40px);
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.35);
      transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.25s ease, background 0.2s ease;
    }
    .header-inner {
      padding: 6px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
    }
    .logo {
      display: flex;
      align-items: center;
    }
    .brand-logo-img {
      height: 44px;
      width: auto;
      object-fit: contain;
      display: block;
      transform: scale(1.6);
      transform-origin: left center;
      border-radius: 8px;
    }
    .header-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .stealth-pill {
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.2);
      color: #ffffff;
      font-size: 11.5px;
      font-weight: 600;
      padding: 4px 12px;
      border-radius: 8px !important;
      display: flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      transition: background 0.15s, border-color 0.15s;
      flex-shrink: 0;
      font-family: inherit;
    }
    .stealth-pill:hover {
      background: var(--ruby);
      border-color: var(--ruby);
    }
    .stealth-esc-hint {
      background: rgba(0, 0, 0, 0.45);
      padding: 1px 5px;
      border-radius: 3px;
      font-family: monospace;
      font-size: 10px;
      display: inline-block;
    }
    .mobile-nav-cart-btn {
      display: inline-flex !important;
      position: relative;
      background: none;
      border: none;
      cursor: pointer;
      color: #ffffff;
      padding: 6px;
      margin-right: 2px;
      align-items: center;
      justify-content: center;
      transition: opacity 0.2s, transform 0.2s;
      line-height: 1;
    }
    .mobile-nav-cart-btn:hover { opacity: 0.85; }
    .mobile-cart-badge {
      position: absolute;
      top: -2px;
      right: -3px;
      background: var(--ruby);
      color: #ffffff;
      font-size: 10px;
      font-weight: 700;
      min-width: 17px;
      height: 17px;
      line-height: 17px;
      border-radius: 999px;
      text-align: center;
      padding: 0 4px;
      box-sizing: border-box;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
      pointer-events: none;
    }
    [hidden] { display: none !important; }
    html.cart-open,
    body.cart-open {
      overflow: hidden !important;
      overscroll-behavior: none !important;
      touch-action: none !important;
      height: 100% !important;
    }
    .drawer-overlay,
    .cart-drawer {
      overscroll-behavior: contain !important;
      -webkit-overflow-scrolling: touch;
      overflow-x: hidden !important;
    }
    .cart-drawer {
      touch-action: pan-y !important;
      overscroll-behavior: contain !important;
    }
    .cart-drawer .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-family: var(--sans);
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      padding: 12px 22px;
      border-radius: 8px !important;
      border: 1.5px solid transparent;
      cursor: pointer;
      transition: var(--ease);
      text-decoration: none;
    }
    .cart-drawer .btn-lg { padding: 14px 26px; font-size: 13px; }
    .cart-drawer .btn-block { width: 100%; }
    .cart-drawer .btn svg { transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
    .cart-drawer .btn:hover svg { transform: translateX(3px); }
    .cart-drawer .btn-black { background: var(--ink); color: #fff; border-color: var(--ink); }
    .cart-drawer .btn-black:hover { background: var(--ruby); border-color: var(--ruby); color: #fff; transform: translateY(-1px); box-shadow: var(--sh-md); }

    .drawer-overlay {
      position: fixed; inset: 0; z-index: 2000;
      background: rgba(0, 0, 0, 0.45);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      display: flex; justify-content: flex-end; align-items: center;
      padding: 20px;
    }
    .cart-drawer {
      width: 100%; max-width: 440px;
      background: var(--white);
      color: var(--ink);
      border: 1px solid rgba(0, 0, 0, 0.08);
      border-radius: 24px;
      height: calc(100vh - 40px);
      max-height: 920px;
      display: flex; flex-direction: column;
      box-shadow: 0 25px 60px rgba(0, 0, 0, 0.28), 0 4px 16px rgba(0, 0, 0, 0.08);
      animation: slideInRight 0.32s cubic-bezier(0.16, 1, 0.3, 1);
      overflow: hidden;
    }
    @keyframes slideInRight { from { transform: translateX(100%); } to { transform: translateX(0); } }
    @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
    .drawer-drag-zone {
      width: 100%;
      flex-shrink: 0;
    }
    .drawer-drag-handle {
      display: none;
      width: 40px;
      height: 4px;
      border-radius: 999px;
      background: #cbd5e1;
      margin: 10px auto 2px;
    }
    @media (max-width: 768px) {
      .drawer-drag-zone { touch-action: none; }
      .drawer-drag-handle { display: block; }
      .drawer-drag-zone .drawer-header { padding-top: 10px !important; }
    }
    .drawer-header {
      padding: 15px 18px; display: flex;
      justify-content: space-between; align-items: center;
      border-bottom: 1px solid var(--border);
    }
    .drawer-title {
      font-family: var(--serif);
      font-size: 23px;
      font-weight: 700;
      line-height: 1.1;
      color: var(--ink) !important;
      opacity: 1 !important;
      display: inline;
    }
    .drawer-count {
      font-family: var(--sans);
      font-size: 13px;
      color: var(--ink-3);
      margin-left: 6px;
    }
    .btn-close-drawer { background: none; border: none; color: var(--ink-3); font-size: 18px; cursor: pointer; padding: 4px; transition: var(--ease); }
    .btn-close-drawer:hover { color: var(--ink); }

    .empty-cart-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 48px 24px 32px;
      margin: auto;
      width: 100%;
    }
    .empty-glow-orbit { margin-bottom: 22px; }
    .empty-icon-halo {
      width: 76px;
      height: 76px;
      border-radius: 50%;
      background: #ffe4e6;
      border: none !important;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--ruby);
      animation: gentleBuzz 1.5s ease-in-out infinite;
      transform-origin: center center;
    }
    @keyframes gentleBuzz {
      0% { transform: scale(1) rotate(0deg); }
      8% { transform: scale(1.05) rotate(-3.5deg); }
      16% { transform: scale(1.07) rotate(3.5deg); }
      24% { transform: scale(1.05) rotate(-2.5deg); }
      32% { transform: scale(1.06) rotate(2.5deg); }
      40% { transform: scale(1.02) rotate(-1deg); }
      48% { transform: scale(1) rotate(0deg); }
      100% { transform: scale(1) rotate(0deg); }
    }
    .empty-state-title {
      font-family: var(--serif);
      font-size: 30px;
      font-weight: 700;
      color: var(--ink);
      letter-spacing: -0.02em;
      margin-bottom: 10px;
      line-height: 1.15;
    }
    .empty-state-sub {
      font-family: var(--sans);
      font-size: 14.5px;
      line-height: 1.55;
      color: var(--ink-3);
      max-width: 300px;
      margin-bottom: 28px;
    }
    .empty-shop-cta {
      min-width: 220px;
      padding: 13px 32px;
      font-family: var(--sans);
      font-size: 13px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      font-weight: 700;
      border-radius: 8px !important;
      background: var(--ink);
      color: #ffffff;
      transition: all 0.25s ease;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
    }
    .empty-shop-cta:hover {
      background: var(--ruby);
      color: #ffffff;
      transform: translateY(-2px);
      box-shadow: 0 12px 28px rgba(159, 18, 57, 0.25);
    }
    .empty-cart-picks {
      width: 100%;
      margin-top: 24px;
      padding-top: 16px;
      border-top: 1px solid #f1f5f9;
      text-align: left;
    }
    .empty-cart-picks-title {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--ink-3, #64748b);
      margin-bottom: 10px;
    }
    .empty-cart-picks-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .empty-cart-pick-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      background: #f8fafc;
      border: none !important;
      border-radius: 8px;
    }
    .empty-cart-pick-img {
      width: 44px;
      height: 44px;
      border-radius: 6px;
      object-fit: cover;
      flex-shrink: 0;
      background: #f1f5f9;
    }
    .empty-cart-pick-info {
      flex: 1;
      min-width: 0;
    }
    .empty-cart-pick-name {
      font-size: 12.5px;
      font-weight: 700;
      color: var(--ink, #121214);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .empty-cart-pick-meta {
      font-size: 11px;
      color: var(--ink-3, #64748b);
      margin-top: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .empty-cart-pick-btn {
      padding: 6px 11px !important;
      min-height: 30px !important;
      font-size: 11px !important;
      font-weight: 700 !important;
      flex-shrink: 0;
      border-radius: 8px !important;
    }
    .cart-item-variant-switcher {
      display: inline-flex;
      flex-wrap: wrap;
      gap: 3px;
      margin: 0;
    }
    .cart-variant-chip {
      appearance: none;
      -webkit-appearance: none;
      background: #e2e8f0;
      color: #334155;
      border: none !important;
      border-radius: 8px !important;
      padding: 1px 6px;
      min-height: 18px;
      font-family: inherit;
      font-size: 10px;
      font-weight: 600;
      line-height: 1.15;
      cursor: pointer;
      transition: background 0.16s ease, color 0.16s ease;
    }
    .cart-variant-chip:hover {
      background: #cbd5e1;
      color: #0c0c0e;
    }
    .cart-variant-chip.is-active {
      background: #121214;
      color: #ffffff;
    }

    .cart-item {
      display: flex; gap: 9px; align-items: center; background: var(--mist);
      border: 1px solid var(--border); border-radius: var(--r-sm); padding: 7px 9px;
    }
    .cart-item-img { width: 58px; height: 58px; border-radius: 6px; object-fit: cover; background: var(--border); flex-shrink: 0; }
    .cart-item-details { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
    .cart-item-name {
      font-family: var(--serif);
      font-size: 12px;
      font-weight: 700;
      line-height: 1.2;
      color: var(--ink) !important;
      margin: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .cart-item-meta-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px 6px;
    }
    .cart-item-variant-pill {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      background: rgba(159, 18, 57, 0.08);
      border: 1px solid rgba(159, 18, 57, 0.2);
      color: var(--ruby);
      font-family: var(--sans);
      font-size: 10.5px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: var(--r-pill);
      width: fit-content;
      margin-bottom: 4px;
      letter-spacing: 0.02em;
    }
    .cart-item-variant-pill .variant-pill-dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: var(--ruby);
      flex-shrink: 0;
    }
    .cart-item-price {
      font-family: var(--sans);
      font-size: 11.5px;
      color: var(--ruby);
      font-weight: 700;
      line-height: 1.15;
      margin: 0;
    }
    .cart-item-ctrls { display: flex; justify-content: space-between; align-items: center; margin-top: 1px; }
    .qty-stepper { display: flex; align-items: center; border: 1px solid var(--border); border-radius: 5px; overflow: hidden; }
    .qty-btn {
      background: transparent;
      border: none;
      color: var(--ink);
      width: 20px;
      height: 20px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      font-family: var(--sans);
      transition: var(--ease);
    }
    .qty-btn:hover { background: var(--mist); }
    .qty-val {
      font-family: var(--sans);
      font-size: 11px;
      font-weight: 700;
      padding: 0 5px;
      color: var(--ink) !important;
    }
    .btn-remove-item {
      background: none;
      border: none;
      color: var(--ink-4);
      font-size: 10px;
      cursor: pointer;
      text-decoration: underline;
      font-family: var(--sans);
      padding: 0;
      transition: var(--ease);
    }
    .btn-remove-item:hover { color: var(--ruby); }

    .drawer-scroll-body {
      flex: 1 1 auto;
      overflow-y: auto;
      min-height: 0;
      display: flex;
      flex-direction: column;
      -webkit-overflow-scrolling: touch;
    }

    .drawer-items {
      flex: 0 0 auto;
      padding: 10px 14px 6px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .drawer-items:has(.empty-cart-state) {
      flex: 1 1 auto;
    }

    .drawer-foot {
      flex-shrink: 0;
      padding: 10px 16px 14px 16px;
      border-top: 1px solid var(--border);
      background: var(--white);
      max-height: 72vh;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
    }
    .promo-row { display: flex; gap: 8px; margin-bottom: 12px; }
    #promo-input { flex: 1; font-size: 12px !important; }
    #promo-input::placeholder {
      font-size: 11.5px !important;
      color: #94a3b8;
      opacity: 0.85;
      font-weight: 400;
      letter-spacing: normal;
    }
    .input-field {
      width: 100%; background: var(--white); border: 1px solid var(--border);
      color: var(--ink); padding: 10px 14px; border-radius: var(--r-sm);
      font-size: 13px; outline: none; transition: var(--ease); font-family: var(--sans);
    }
    .input-field:focus { border-color: var(--ruby); box-shadow: 0 0 0 3px var(--ruby-l); }
    .btn-promo { background: var(--mist); border: 1px solid var(--border-d); color: var(--ink); padding: 0 14px; border-radius: var(--r-sm); font-size: 12px; font-weight: 700; cursor: pointer; transition: var(--ease); font-family: var(--sans); }
    .btn-promo:hover { background: var(--ruby); color: #fff; border-color: var(--ruby); }
    .promo-msg { font-size: 12px; color: #16a34a; margin-bottom: 10px; font-family: var(--sans); }

    .cart-collapse-toggle {
      width: 100%;
      background: var(--mist);
      border: 1px solid var(--border);
      border-radius: var(--r-sm);
      padding: 10px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      cursor: pointer;
      font-family: inherit;
      transition: background 0.2s ease, border-color 0.2s ease;
      margin-bottom: 12px;
      text-align: left;
    }
    .cart-collapse-toggle:hover { background: #f0f0f4; border-color: rgba(0, 0, 0, 0.18); }
    .collapse-toggle-left { display: flex; flex-direction: column; gap: 2px; }
    .collapse-toggle-title { font-family: var(--sans); font-size: 12.5px; font-weight: 700; color: var(--ink); letter-spacing: -0.01em; }
    .collapse-toggle-hint { font-family: var(--sans); font-size: 10px; font-weight: 600; color: var(--ink-3); text-transform: uppercase; letter-spacing: 0.05em; }
    .collapse-toggle-right { display: flex; align-items: center; gap: 8px; }
    .collapse-total-peek { font-size: 15px; font-weight: 800; color: var(--ruby); font-family: var(--serif); }
    .collapse-chevron { color: var(--ink-2); transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1); flex-shrink: 0; }
    .cart-collapse-toggle[aria-expanded="true"] .collapse-chevron { transform: rotate(180deg); }
    .cart-collapsible-details {
      max-height: 0;
      overflow: hidden;
      opacity: 0;
      transition: max-height 0.32s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.25s ease;
      margin-bottom: 0;
    }
    .cart-collapsible-details.is-expanded { max-height: 600px; opacity: 1; margin-bottom: 12px; }
    .cart-lines { display: flex; flex-direction: column; gap: 7px; margin-bottom: 14px; }
    .cart-line { display: flex; justify-content: space-between; font-family: var(--sans); font-size: 13.5px; color: var(--ink-3); }
    .total-line { font-family: var(--sans); font-size: 17px; color: var(--ink); font-weight: 700; border-top: 1px solid var(--border); padding-top: 12px; margin-top: 6px; }
    .green-txt { color: #16a34a; font-weight: 700; font-family: var(--sans); }
    .ruby-txt { color: var(--ruby); font-weight: 700; font-family: var(--serif); font-size: 22px; }
    .delivery-timeline-card {
      background: var(--mist);
      border: 1px solid var(--border);
      border-radius: var(--r-sm);
      padding: 11px 14px;
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    .delivery-timeline-card.in-drawer { margin-bottom: 14px; }
    .deliv-line { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-family: var(--sans); font-size: 12px; }
    .deliv-line-left { display: inline-flex; align-items: center; gap: 7px; color: var(--ink); font-weight: 600; white-space: nowrap; font-family: var(--sans); }
    .deliv-dot { width: 6px; height: 6px; border-radius: 50%; background: #16a34a; flex-shrink: 0; }
    .deliv-dot-amber { background: #d97706; }
    .deliv-line-val { color: var(--ink-2); font-weight: 500; text-align: right; font-size: 11.5px; font-family: var(--sans); }
    .deliv-discreet-footer { display: flex; align-items: center; gap: 6px; padding-top: 6px; border-top: 1px solid var(--border); font-size: 11px; color: var(--ink-3); line-height: 1.35; font-family: var(--sans); }
    .deliv-discreet-footer svg { color: var(--ruby); flex-shrink: 0; }

    .cart-gift-note-wrap {
      margin: 6px 0 10px;
      background: rgba(159, 18, 57, 0.04);
      border: 1px dashed rgba(159, 18, 57, 0.25);
      border-radius: 8px !important;
      overflow: hidden;
      transition: all 0.2s ease;
    }
    .btn-toggle-gift-note {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 12px;
      background: transparent;
      border: none;
      cursor: pointer;
      color: #0c0c0e;
      font-family: var(--sans);
      font-size: 12px;
      font-weight: 600;
      text-align: left;
    }
    .gift-toggle-left { display: flex; align-items: center; gap: 8px; color: #0c0c0e; font-family: var(--sans); }
    .gift-toggle-left svg { color: var(--ruby); flex-shrink: 0; }
    .gift-toggle-action { font-size: 11px; font-weight: 700; color: var(--ruby); font-family: var(--sans); }
    .cart-gift-note-input-wrap { padding: 0 14px 12px; }
    .cart-gift-note-input-wrap textarea {
      width: 100%;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 8px 10px;
      font-size: 12px;
      font-family: var(--sans);
      color: #0c0c0e;
      background: #ffffff;
      resize: vertical;
      min-height: 60px;
      outline: none;
      transition: border-color 0.2s ease;
      box-sizing: border-box;
    }
    .cart-gift-note-input-wrap textarea:focus { border-color: var(--ruby); }
    .gift-note-footer { display: flex; justify-content: space-between; align-items: center; margin-top: 4px; font-size: 10.5px; color: #64748b; font-family: var(--sans); }

    @media (max-width: 768px) {
      .drawer-overlay { align-items: flex-end; justify-content: center; padding: 12px 12px 16px 12px; }
      .cart-drawer {
        max-width: 100%;
        width: 100%;
        height: 90vh;
        max-height: 90vh;
        border: 1px solid rgba(0, 0, 0, 0.08);
        border-radius: 26px !important;
        animation: slideUp 0.32s cubic-bezier(0.16, 1, 0.3, 1);
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
      .drawer-foot { max-height: 46vh; overflow-y: auto; padding: 10px 14px 12px 14px; }
    }
    .btn-mobile-toggle {
      display: flex;
      background: none;
      border: none;
      cursor: pointer;
      flex-direction: column;
      gap: 5px;
      padding: 4px;
      margin-left: 4px;
    }
    .btn-mobile-toggle .bar {
      width: 22px;
      height: 2px;
      background: #ffffff;
      transition: all 0.2s ease;
    }
    .nav-dropdown {
      position: absolute;
      top: calc(100% + 10px);
      left: 0;
      right: 0;
      background: #ffffff;
      border: 1px solid rgba(0, 0, 0, 0.09);
      border-radius: 14px;
      overflow: hidden;
      display: none;
      flex-direction: column;
      box-shadow: 0 20px 48px rgba(0, 0, 0, 0.16);
      transform-origin: top;
      z-index: 1050;
    }
    .nav-dropdown:not([hidden]) {
      display: flex;
      animation: dropDown .22s ease forwards;
    }
    @keyframes dropDown {
      from { opacity: 0; transform: scaleY(0.96); }
      to { opacity: 1; transform: scaleY(1); }
    }
    .dropdown-link {
      padding: 15px 22px;
      font-size: 13px;
      font-weight: 600;
      color: #111116;
      background: transparent;
      border: none;
      border-bottom: 1px solid #f0f0f4;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      transition: background 0.15s, color 0.15s;
      text-align: left;
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      cursor: pointer;
      text-decoration: none;
      font-family: inherit;
    }
    .dropdown-link:hover {
      background: var(--bg-alt);
      color: var(--ruby);
    }
    .dropdown-link[aria-current="page"] {
      background: #121214;
      color: #ffffff;
      font-weight: 700;
      border-bottom-color: #121214;
    }
    .dropdown-link[aria-current="page"]:hover {
      background: #1c1c20;
      color: #ffffff;
    }
    .dropdown-link[aria-current="page"]:not(.nav-saved-link)::after {
      content: '';
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #ffffff;
      flex-shrink: 0;
    }
    .nav-saved-label {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .nav-saved-heart {
      flex-shrink: 0;
      transition: color 0.15s, fill 0.15s;
    }
    .nav-saved-link.has-items .nav-saved-heart {
      color: var(--ruby);
      fill: var(--ruby);
    }
    .nav-saved-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 22px;
      height: 20px;
      padding: 0 7px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0;
      background: var(--ruby);
      color: #ffffff;
    }
    .nav-saved-badge.is-empty {
      background: #f1f5f9;
      color: #94a3b8;
      font-weight: 600;
    }

    /* ── BREADCRUMBS ── */
    .product-breadcrumbs, .breadcrumbs {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12.5px;
      color: var(--muted);
      flex-wrap: wrap;
    }
    .product-breadcrumbs a, .breadcrumbs a {
      color: #52525b;
      transition: color 0.15s;
    }
    .product-breadcrumbs a:hover, .breadcrumbs a:hover {
      color: var(--ruby);
    }
    .crumb-slash {
      color: #d4d4d8;
      user-select: none;
    }
    .crumb-active {
      color: var(--ink);
      font-weight: 600;
    }

    /* ── PRODUCT MAIN LAYOUT ── */
    .product-page-main {
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 24px 72px;
    }
    .product-layout {
      display: grid;
      grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
      gap: 52px;
      align-items: start;
    }

    /* ── GALLERY ── */
    .gallery-col {
      position: sticky;
      top: 96px;
    }
    .main-img-card {
      position: relative;
      border: 1px solid var(--border);
      border-radius: 16px;
      overflow: hidden;
      background: #fafafa;
      aspect-ratio: 1 / 1;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
    }
    .main-img-card img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      padding: 24px;
      transition: opacity 0.25s ease, transform 0.3s ease;
    }
    .product-badge-chip {
      position: absolute;
      top: 14px;
      left: 14px;
      background: var(--ruby-light);
      color: var(--ruby);
      font-size: 10.5px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      padding: 5px 11px;
      border-radius: 6px;
      z-index: 2;
    }
    .thumbs-strip {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 10px;
      margin-top: 14px;
    }
    .thumb-btn {
      padding: 4px;
      border: 1.5px solid var(--border);
      border-radius: 8px;
      background: #fafafa;
      cursor: pointer;
      aspect-ratio: 1 / 1;
      overflow: hidden;
      transition: all 0.2s ease;
    }
    .thumb-btn.is-active,
    .thumb-btn:hover {
      border-color: var(--ruby);
      box-shadow: 0 0 0 2px rgba(192, 17, 47, 0.15);
      background: #ffffff;
    }
    .thumb-btn img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }

    /* ── DETAILS COLUMN ── */
    .details-col {
      min-width: 0;
    }
    .product-kicker {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: var(--ruby);
      margin-bottom: 8px;
    }
    .product-title {
      font-family: "Cormorant Garamond", Georgia, serif;
      font-size: clamp(30px, 3.8vw, 44px);
      font-weight: 600;
      line-height: 1.14;
      color: var(--ink);
      margin-bottom: 8px;
    }
    .product-tagline {
      font-size: 15.5px;
      color: #52525b;
      line-height: 1.55;
      margin-bottom: 20px;
    }

    /* ── PRICE & STOCK ── */
    .price-stock-box {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 14px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--border-light);
      margin-bottom: 22px;
    }
    .price-wrap {
      display: flex;
      align-items: baseline;
      gap: 10px;
      flex-wrap: wrap;
    }
    .price-amount {
      font-family: "Cormorant Garamond", Georgia, serif;
      font-size: 34px;
      font-weight: 700;
      color: var(--ink);
      line-height: 1;
    }
    .price-was {
      font-size: 17px;
      color: var(--ink-4);
      text-decoration: line-through;
      font-weight: 500;
    }
    .price-save-badge {
      background: var(--ruby-light);
      color: var(--ruby);
      font-size: 11px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 6px;
    }
    .stock-pill {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-size: 12px;
      font-weight: 600;
      padding: 5px 12px;
      border-radius: 6px;
    }
    .stock-pill.in-stock {
      background: var(--bg-alt);
      color: var(--ink);
    }
    .stock-pill.out-stock {
      background: var(--ruby-light);
      color: var(--ruby);
    }
    .stock-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: currentColor;
    }

    /* ── VARIANTS & SWATCHES ── */
    .variant-block {
      margin-bottom: 24px;
    }
    .variant-label-title {
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--muted);
      margin-bottom: 10px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .variant-pills-row,
    .sizes-pills-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      max-width: 100%;
      box-sizing: border-box;
    }
    .variant-option-pill {
      border-radius: 8px !important;
      border: 1.5px solid var(--border);
      background: #ffffff;
      color: var(--ink);
      font-size: 12.5px;
      font-weight: 600;
      padding: 8px 14px;
      cursor: pointer;
      transition: all 0.15s ease;
      font-family: inherit;
      max-width: 100%;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .variant-option-pill.is-active {
      background: var(--black);
      color: #ffffff;
      border-color: var(--black);
    }
    .variant-option-pill:hover:not(.is-active) {
      border-color: var(--ruby);
      color: var(--ruby);
    }
    .color-swatches-row {
      display: flex;
      gap: 8px;
      align-items: center;
      flex-wrap: wrap;
      max-width: 100%;
      box-sizing: border-box;
    }
    .color-swatch-btn {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      padding: 0;
      cursor: pointer;
      transition: transform 0.15s ease, outline 0.15s ease;
      display: inline-block;
      flex-shrink: 0;
    }
    .color-swatch-btn.is-active {
      outline: 2px solid var(--ruby);
      outline-offset: 2px;
      transform: scale(1.1);
    }
    .size-static-pill {
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 6px 12px;
      font-size: 12.5px;
      color: var(--ink-2);
      font-weight: 600;
      background: #fafafa;
    }

    /* ── ACTION BUTTONS ── */
    .cta-group {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-bottom: 28px;
    }
    .pdp-restock-box {
      margin: -14px 0 24px;
      padding: 12px 14px;
      border-radius: 10px;
      background: #f8fafc;
      max-width: 440px;
      box-sizing: border-box;
    }
    .pdp-restock-title {
      font-size: 12px;
      font-weight: 600;
      color: var(--muted, #64748b);
      margin-bottom: 8px;
    }
    .pdp-restock-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
    }
    .pdp-restock-input {
      flex: 1 1 130px;
      min-width: 0;
      height: 38px;
      padding: 0 12px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      font-size: 16px;
      font-family: inherit;
    }
    .pdp-restock-input::placeholder {
      font-size: 12px !important;
      opacity: 0.75;
    }
    .pdp-restock-btn {
      min-height: 40px;
      padding: 0 20px;
      border-radius: 8px !important;
      border: none;
      background: #121214;
      color: #ffffff;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
    }
    @media (max-width: 640px) {
      .pdp-restock-btn {
        width: 100%;
      }
    }
    .pdp-restock-msg {
      font-size: 12.5px;
      font-weight: 600;
      color: #0f766e;
    }
    .btn-order-primary[disabled] {
      opacity: 0.6 !important;
      cursor: not-allowed !important;
      pointer-events: none !important;
      background: #e2e8f0 !important;
      color: #94a3b8 !important;
      border-color: #e2e8f0 !important;
      box-shadow: none !important;
    }
    .btn-order-primary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      max-width: 440px;
      min-height: 46px;
      padding: 12px 22px;
      background: var(--ruby);
      color: #ffffff;
      font-family: inherit;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      border: 1.5px solid var(--ruby);
      border-radius: 8px !important;
      text-decoration: none;
      transition: all 0.2s ease;
      cursor: pointer;
      box-sizing: border-box;
    }
    .btn-order-primary:hover {
      background: var(--black);
      border-color: var(--black);
      transform: translateY(-1px);
      box-shadow: 0 10px 24px rgba(10, 10, 16, 0.22);
    }
    .btn-order-primary svg {
      flex-shrink: 0;
    }
    .pdp-share-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      width: 100%;
      max-width: 440px;
    }
    .pdp-share-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      min-height: 38px;
      padding: 8px 12px;
      border-radius: 8px !important;
      border: 1px solid #e2e8f0;
      background: #ffffff;
      color: #121214;
      font-family: inherit;
      font-size: 12px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease;
      box-sizing: border-box;
      white-space: nowrap;
    }
    .pdp-share-btn:hover {
      background: #f8fafc;
      border-color: #cbd5e1;
    }
    .pdp-share-btn-wa svg {
      color: #16a34a;
      flex-shrink: 0;
    }
    @media (max-width: 640px) {
      .pdp-share-btn {
        font-size: 11px;
        min-height: 36px;
        padding: 7px 10px;
      }
    }

    /* ── DISCREET DELIVERY TRUST CALLOUT (STRICTLY NO OUTSIDE STROKES) ── */
    .trust-strip {
      background: var(--bg-alt);
      border: none !important;
      border-radius: 12px;
      padding: 18px 20px;
      margin-bottom: 28px;
      display: grid;
      gap: 12px;
    }
    .trust-item {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      font-size: 13px;
      color: #3f3f46;
      line-height: 1.5;
    }
    .trust-icon {
      color: var(--ruby);
      flex-shrink: 0;
      margin-top: 2px;
    }
    .trust-item strong {
      color: var(--ink);
    }

    /* ── DESCRIPTION & SPECS ── */
    .product-description-wrap {
      margin-bottom: 28px;
      font-size: 14.5px;
      line-height: 1.75;
      color: var(--ink-2);
    }
    .product-description-wrap p {
      margin-bottom: 14px;
    }
    .spec-table-wrap {
      border-top: 1px solid var(--border-light);
      padding-top: 24px;
    }
    .section-subheading {
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--muted);
      margin-bottom: 14px;
    }
    .spec-dl {
      display: grid;
      gap: 0;
    }
    .spec-row {
      display: grid;
      grid-template-columns: 140px 1fr;
      gap: 16px;
      padding: 11px 0;
      border-bottom: 1px solid var(--border-light);
      font-size: 13.5px;
    }
    .spec-row dt {
      color: var(--muted);
      font-weight: 500;
    }
    .spec-row dd {
      margin: 0;
      color: var(--ink);
      font-weight: 600;
    }

    /* ── SITE FOOTER ── */
    .site-footer {
      border-top: 1px solid var(--border);
      background: var(--bg-alt);
      padding: 44px 24px 52px;
      text-align: center;
      color: var(--muted);
      font-size: 13px;
    }
    .footer-links {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
      margin-bottom: 14px;
    }
    .footer-links a:hover {
      color: var(--ruby);
    }
    .footer-legal {
      font-size: 12px;
      color: var(--ink-4);
    }

    body {
      background: var(--bg);
      color: var(--ink);
      padding-top: 96px;
      overflow-x: hidden;
    }
    .main-header {
      background: var(--ink);
      border: 1px solid rgba(255, 255, 255, 0.12);
      box-shadow: 0 18px 48px rgba(10, 10, 16, 0.2);
    }
    /* ── FLOATING BACK TO SHOP BUTTON (STANDALONE PILL) ── */
    .floating-back-shop {
      position: fixed;
      bottom: 22px;
      right: 20px;
      z-index: 950;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: var(--ink);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 8px !important;
      padding: 9px 15px;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.02em;
      box-shadow: 0 6px 22px rgba(0, 0, 0, 0.32);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), background 0.15s ease, box-shadow 0.2s ease;
      text-decoration: none;
      cursor: pointer;
    }
    .floating-back-shop:hover {
      background: var(--ruby);
      border-color: var(--ruby);
      transform: translateY(-2px);
      box-shadow: 0 10px 28px rgba(192, 17, 47, 0.35);
    }

    /* ── PRODUCT BREADCRUMBS (STANDALONE ROW ABOVE PRODUCT LAYOUT) ── */
    .product-breadcrumbs {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 12.5px;
      color: var(--muted);
      margin: 0 0 20px 0;
      padding: 4px 0;
      min-width: 0;
    }
    .product-breadcrumbs a {
      color: var(--ink-2);
      text-decoration: none;
      transition: color 0.15s ease;
    }
    .product-breadcrumbs a:hover {
      color: var(--ruby);
    }
    .crumb-slash {
      color: var(--border-d);
      user-select: none;
    }
    .crumb-active {
      color: var(--ink);
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 420px;
    }
    .product-page-main {
      max-width: 1240px;
      margin: 0 auto;
      padding: 0 32px 84px;
      box-sizing: border-box;
      width: 100%;
    }
    .product-layout {
      display: grid;
      grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
      gap: 60px;
      align-items: start;
      width: 100%;
      box-sizing: border-box;
    }
    .gallery-col {
      position: sticky;
      top: 104px;
      min-width: 0;
      width: 100%;
    }
    .main-img-card {
      position: relative;
      width: 100%;
      aspect-ratio: 4 / 5;
      border-radius: 16px;
      border: none !important;
      background: var(--bg-alt);
      box-shadow: 0 20px 50px rgba(10, 10, 16, 0.08);
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .main-img-card img {
      width: 100%;
      height: 100%;
      padding: 32px;
      object-fit: contain;
      box-sizing: border-box;
    }
    .product-badge-chip {
      position: absolute;
      top: 16px;
      left: 16px;
      background: #ffffff;
      color: var(--ruby);
      border: none !important;
      border-radius: 8px !important;
      padding: 5px 12px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      box-shadow: 0 4px 14px rgba(10, 10, 16, 0.08);
      z-index: 2;
    }
    .thumbs-strip {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 10px;
      margin-top: 10px;
      padding: 4px 2px;
      width: 100%;
      box-sizing: border-box;
      overflow: visible;
    }
    .thumb-btn {
      aspect-ratio: 1 / 1;
      border-radius: 8px !important;
      border: 1.5px solid var(--border);
      background: #ffffff;
      padding: 4px;
      cursor: pointer;
      overflow: hidden;
      transition: all 0.2s ease;
    }
    .thumb-btn.is-active,
    .thumb-btn:hover {
      border-color: var(--ruby);
      transform: translateY(-2px);
    }
    .thumb-btn img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .details-col {
      padding: 8px 0 0;
      min-width: 0;
      width: 100%;
      box-sizing: border-box;
    }
    .product-kicker { display: none !important; }
    .product-title {
      font-family: var(--serif, 'Cormorant Garamond', Georgia, serif);
      font-size: clamp(34px, 4.2vw, 54px);
      font-weight: 700;
      line-height: 1.08;
      letter-spacing: -0.02em;
      color: var(--ink);
      margin-bottom: 12px;
      word-break: break-word;
      overflow-wrap: anywhere;
    }
    .product-tagline {
      font-size: 16px;
      line-height: 1.6;
      color: var(--ink-2);
      max-width: 52ch;
      margin-bottom: 24px;
    }
    .price-stock-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      padding-bottom: 20px;
      margin-bottom: 24px;
      border-bottom: 1px solid var(--border);
      flex-wrap: wrap;
      width: 100%;
      box-sizing: border-box;
    }
    .price-wrap {
      display: flex;
      align-items: baseline;
      gap: 12px;
      flex-wrap: wrap;
    }
    .price-amount {
      font-size: 36px;
      font-weight: 800;
      letter-spacing: -0.02em;
      color: var(--ink);
    }
    .price-was {
      font-size: 18px;
      color: var(--muted);
      text-decoration: line-through;
    }
    .price-save-badge {
      background: var(--ruby-light);
      color: var(--ruby);
      font-size: 11px;
      font-weight: 800;
      border-radius: 8px !important;
      padding: 4px 10px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .stock-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      border-radius: 8px !important;
      padding: 6px 14px;
      font-size: 12px;
      font-weight: 600;
    }
    .stock-pill.in-stock {
      background: var(--bg-alt);
      color: var(--ink);
    }
    .stock-pill.out-stock {
      background: var(--ruby-light);
      color: var(--ruby);
    }
    .stock-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: currentColor;
    }
    .variant-block {
      margin-bottom: 24px;
      width: 100%;
      box-sizing: border-box;
    }
    .variant-label-title,
    .section-subheading {
      text-transform: none !important;
      letter-spacing: 0 !important;
      font-size: 13.5px !important;
      font-weight: 700 !important;
      color: var(--ink) !important;
      margin-bottom: 10px !important;
      display: block;
    }
    .variant-pills-row,
    .sizes-pills-row,
    .color-swatches-row {
      display: flex;
      flex-wrap: wrap;
      gap: 9px;
      padding: 4px;
      width: 100%;
      box-sizing: border-box;
      min-width: 0;
      overflow: visible;
    }
    .variant-option-pill,
    .size-static-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px !important;
      padding: 9px 16px;
      font-size: 13px;
      font-weight: 600;
      border: 1px solid var(--border);
      background: #ffffff;
      color: var(--ink);
      font-family: inherit;
      cursor: pointer;
      transition: all 0.2s ease;
      box-sizing: border-box;
    }
    .variant-option-pill:hover,
    .size-static-pill:hover {
      border-color: var(--black);
      background: var(--bg-alt);
    }
    .variant-option-pill.is-active,
    .size-static-pill.is-active {
      background: var(--black) !important;
      border-color: var(--black) !important;
      color: #ffffff !important;
    }
    .color-swatch-btn {
      width: 32px;
      height: 32px;
      border-radius: 8px !important;
      border: 2px solid transparent;
      outline: 1px solid rgba(0, 0, 0, 0.12);
      cursor: pointer;
      transition: transform 0.15s ease, outline-color 0.15s ease;
      padding: 0;
      flex-shrink: 0;
    }
    .color-swatch-btn.is-active,
    .color-swatch-btn:hover {
      transform: scale(1.12);
      outline: 2px solid var(--ruby);
      outline-offset: 2px;
    }
    .cta-group {
      display: flex;
      width: 100%;
      max-width: 440px;
      margin-bottom: 28px;
      box-sizing: border-box;
    }
    .btn-order-primary {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      width: 100%;
      min-height: 48px;
      padding: 12px 24px;
      background: var(--ruby);
      color: #ffffff;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      border: none;
      border-radius: 8px !important;
      box-shadow: 0 10px 24px rgba(192, 17, 47, 0.22);
      transition: all 0.2s ease;
      cursor: pointer;
      box-sizing: border-box;
      text-decoration: none;
    }
    .btn-order-primary:hover {
      background: var(--black);
      box-shadow: 0 12px 28px rgba(10, 10, 16, 0.25);
      transform: translateY(-1px);
    }
    .trust-strip {
      background: var(--bg-alt) !important;
      border: none !important;
      border-radius: 12px !important;
      padding: 18px 20px;
      margin-top: 28px;
      margin-bottom: 8px;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
      width: 100%;
      box-sizing: border-box;
    }
    .trust-item {
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 12.5px;
      line-height: 1.5;
      color: var(--ink-2);
      min-width: 0;
      box-sizing: border-box;
    }
    .trust-item + .trust-item {
      border-left: 1px solid rgba(0, 0, 0, 0.06);
      padding-left: 16px;
    }
    .trust-item strong {
      font-size: 13px;
      color: var(--ink);
    }
    .trust-icon {
      color: var(--ruby);
      flex-shrink: 0;
    }
    .product-description-wrap {
      font-size: 15.5px;
      line-height: 1.85;
      color: var(--ink-2);
      max-width: 64ch;
      margin-bottom: 30px;
      width: 100%;
      box-sizing: border-box;
    }
    .product-description-wrap p {
      margin-bottom: 16px;
    }
    .spec-table-wrap {
      border-top: 1px solid var(--border);
      padding-top: 24px;
      width: 100%;
      box-sizing: border-box;
    }
    .spec-row {
      display: grid;
      grid-template-columns: 140px minmax(0, 1fr);
      gap: 16px;
      padding: 12px 0;
      border-bottom: 1px solid var(--border);
      font-size: 13px;
    }
    .spec-row dt { color: var(--muted); }
    .spec-row dd { color: var(--ink); font-weight: 600; }
    /* ── LUXURY SQUIGGLY DIVIDER ── */
    .luxe-divider-wrap {
      width: 100%;
      overflow: hidden;
      line-height: 0;
    }
    .squiggly-svg {
      width: 100%;
      height: 38px;
      display: block;
    }
    .squiggly-echo {
      stroke: rgba(192, 17, 47, 0.14);
      stroke-width: 3px;
    }
    .squiggly-main {
      stroke: var(--ruby);
      stroke-width: 2px;
    }

    /* ── MAIN SITE FOOTER (MATCHES HOMEPAGE) ── */
    .footer {
      background: #ffffff !important;
      padding: 64px 0 36px;
      color: #0c0c0e !important;
      border-top: 1px solid rgba(0, 0, 0, 0.06) !important;
      overflow: hidden;
      width: 100%;
    }
    .section-inner {
      max-width: 1240px;
      margin: 0 auto;
      padding: 0 32px;
      box-sizing: border-box;
      width: 100%;
    }
    .footer-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 56px;
      flex-wrap: wrap;
      gap: 36px;
    }
    .footer-left {
      max-width: 360px;
      width: 100%;
    }
    .footer-right {
      width: 100%;
      max-width: 360px;
    }
    .footer-right h5, .footer-left h5 {
      font-family: var(--serif, 'Cormorant Garamond', Georgia, serif);
      font-size: 18px;
      margin-bottom: 14px;
      color: var(--ink);
      letter-spacing: -0.01em;
      font-weight: 700;
    }
    .footer-bio {
      font-size: 13.5px;
      color: var(--muted);
      line-height: 1.6;
      margin-bottom: 14px;
      max-width: 320px;
    }
    .footer-stealth-hint {
      font-size: 12px;
      color: var(--muted);
    }
    .footer-stealth-hint kbd {
      background: var(--border-light);
      color: var(--ink);
      border: 1px solid var(--border);
      padding: 2px 7px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 11px;
    }
    .footer-accordions {
      display: flex;
      flex-direction: column;
      width: 100%;
    }
    .footer-accordion {
      border-bottom: 1px solid rgba(12, 12, 14, 0.1);
    }
    .footer-accordion-trigger {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 0;
      font-family: var(--serif, 'Cormorant Garamond', Georgia, serif);
      font-size: 18px;
      font-weight: 700;
      color: var(--ink);
      letter-spacing: -0.01em;
      cursor: pointer;
      list-style: none;
      user-select: none;
      transition: color 0.15s ease;
    }
    .footer-accordion-trigger::-webkit-details-marker {
      display: none;
    }
    .footer-accordion-trigger:hover {
      color: var(--ruby);
    }
    .footer-accordion-chevron {
      flex-shrink: 0;
      color: var(--muted);
      transition: transform 0.22s ease, color 0.15s ease;
    }
    .footer-accordion[open] .footer-accordion-chevron {
      transform: rotate(180deg);
      color: var(--ruby);
    }
    .footer-right ul {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px 24px;
      list-style: none;
      padding: 2px 0 14px;
      margin: 0;
    }
    .footer-right ul a,
    .footer-right ul .policy-legal-link {
      font-size: 13.5px;
      color: var(--muted);
      font-weight: 500;
      text-decoration: none;
      background: none;
      border: none;
      padding: 0;
      font-family: inherit;
      text-align: left;
      cursor: pointer;
      transition: color 0.15s ease;
    }
    .footer-right ul a:hover,
    .footer-right ul .policy-legal-link:hover {
      color: var(--ruby);
    }
    .footer .btn.btn-outline {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      background: transparent;
      color: var(--ink);
      border: 1.5px solid var(--border-d, rgba(0, 0, 0, 0.16));
      border-radius: 8px !important;
      font-family: var(--sans);
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      padding: 8px 16px;
      cursor: pointer;
      transition: all 0.2s ease;
      text-decoration: none;
    }
    .footer .btn.btn-outline:hover {
      border-color: var(--ruby);
      color: var(--ruby);
      transform: translateY(-1px);
    }

    /* ── LINGERIE SIZE GUIDE (BORDERLESS SOFT FILL) ── */
    .size-guide-details {
      margin-top: 10px;
      background: #f8fafc;
      border: none !important;
      border-radius: 8px;
      padding: 8px 12px;
    }
    .size-guide-summary {
      font-size: 12px;
      font-weight: 700;
      color: var(--ruby);
      cursor: pointer;
      list-style: none;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .size-guide-summary::-webkit-details-marker { display: none; }
    .size-guide-summary::after { content: '+'; font-size: 14px; font-weight: 700; }
    .size-guide-details[open] .size-guide-summary::after { content: '-'; }
    .size-guide-body {
      margin-top: 8px;
      display: flex;
      flex-direction: column;
      gap: 5px;
      font-size: 11.5px;
      color: var(--ink-2);
    }
    .size-guide-row {
      display: grid;
      grid-template-columns: 32px 68px 1fr;
      gap: 6px;
      padding: 4px 0;
      border-bottom: 1px solid rgba(12, 12, 14, 0.06);
    }
    .size-guide-note {
      margin: 4px 0 0;
      font-size: 11px;
      color: var(--muted);
      line-height: 1.45;
    }

    /* ── CART CONTEXTUAL PAIRINGS (SCROLLS BELOW ITEMS, NEVER BLOCKS PRODUCTS) ── */
    .cart-upsell-container,
    .cart-lube-upsell {
      background: #f8fafc;
      border: none !important;
      border-radius: 8px;
      padding: 8px 10px;
      margin: 4px 16px 14px;
      flex-shrink: 0;
    }
    .cart-upsell-group { display: flex; flex-direction: column; }
    .cart-upsell-head-row { display: flex; align-items: center; gap: 6px; }
    .cart-upsell-top-bar {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      margin-bottom: 4px; font-size: 10.5px; font-weight: 700; color: var(--ink-3, #64748b);
      text-transform: uppercase; letter-spacing: 0.05em;
    }
    .btn-dismiss-upsell {
      appearance: none; -webkit-appearance: none; background: transparent; border: none !important;
      color: #64748b; width: 22px; height: 22px; padding: 0; display: inline-flex; align-items: center;
      justify-content: center; font-size: 12px; line-height: 1; border-radius: 8px !important;
      cursor: pointer; flex-shrink: 0; transition: background 0.15s ease, color 0.15s ease;
    }
    .btn-dismiss-upsell:hover { background: rgba(15, 23, 42, 0.08); color: #0c0c0e; }
    .cart-upsell-toggle {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      flex: 1; min-width: 0; background: transparent; border: none !important; padding: 1px 0;
      text-align: left; cursor: pointer; font-family: inherit; border-radius: 8px !important;
    }
    .cart-upsell-toggle-text { flex: 1; min-width: 0; }
    .cart-upsell-summary { font-size: 11.5px; font-weight: 700; color: var(--ink); line-height: 1.25; }
    .cart-upsell-group.is-open .cart-upsell-count { display: none; }
    .cart-upsell-chevron { color: var(--ruby); flex-shrink: 0; transition: transform 0.2s ease; }
    .cart-upsell-group.is-open .cart-upsell-chevron { transform: rotate(180deg); }
    .cart-upsell-panel {
      display: flex; flex-direction: column; gap: 7px;
      margin-top: 8px; padding-top: 8px; border-top: 1px solid rgba(15, 23, 42, 0.07);
    }
    .cart-upsell-panel[hidden] { display: none !important; }
    .cart-upsell-row { display: flex; align-items: center; gap: 8px; }
    .cart-upsell-img {
      width: 36px;
      height: 36px;
      border-radius: 6px;
      object-fit: cover;
      flex-shrink: 0;
    }
    .cart-upsell-browse {
      display: inline-block; margin-top: 2px; font-size: 10.5px; font-weight: 600;
      color: var(--ruby); text-decoration: underline; text-underline-offset: 2px;
    }

    /* ── PDP SAVE HEART & NO-DOWNLOAD FULLSCREEN LIGHTBOX ── */
    .main-img-card {
      position: relative;
      cursor: zoom-in;
      touch-action: pan-y;
      -webkit-user-select: none;
      user-select: none;
      -webkit-touch-callout: none;
    }
    .main-img-card img {
      pointer-events: none !important;
      -webkit-user-drag: none !important;
      -webkit-user-select: none !important;
      user-select: none !important;
      -webkit-touch-callout: none !important;
    }
    .pdp-save-heart {
      position: absolute;
      top: 14px;
      right: 14px;
      z-index: 5;
      width: 38px;
      height: 38px;
      border-radius: 8px !important;
      background: rgba(255, 255, 255, 0.92);
      border: none;
      color: #475569;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      padding: 0;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
      transition: transform 0.16s ease, background 0.16s ease, color 0.16s ease;
    }
    .pdp-save-heart:hover {
      transform: scale(1.05);
      color: var(--ruby);
    }
    .pdp-save-heart.is-saved {
      background: #fff1f2;
      color: var(--ruby);
    }
    .pdp-save-heart.is-saved svg {
      fill: var(--ruby);
    }
    .pdp-zoom-hint {
      position: absolute;
      bottom: 12px;
      right: 12px;
      z-index: 4;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 6px 10px;
      border-radius: 8px !important;
      background: rgba(12, 12, 14, 0.72);
      color: #ffffff;
      border: none;
      font-family: inherit;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }
    .pdp-zoom-hint:hover {
      background: rgba(12, 12, 14, 0.9);
    }
    .pdp-lightbox {
      position: fixed;
      inset: 0;
      z-index: 100200 !important;
      background: rgba(8, 8, 12, 0.96);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 20px;
      -webkit-user-select: none !important;
      user-select: none !important;
      -webkit-touch-callout: none !important;
    }
    .pdp-lightbox[hidden] {
      display: none !important;
    }
    .pdp-lightbox-topbar {
      position: absolute;
      top: 16px;
      left: 16px;
      right: 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      z-index: 6;
    }
    .pdp-lightbox-counter {
      font-size: 12px;
      font-weight: 600;
      color: rgba(255, 255, 255, 0.85);
      background: rgba(255, 255, 255, 0.12);
      padding: 6px 11px;
      border-radius: 8px;
    }
    .pdp-lightbox-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .pdp-lb-btn {
      background: rgba(255, 255, 255, 0.14);
      color: #ffffff;
      border: none;
      border-radius: 8px !important;
      height: 36px;
      min-width: 36px;
      padding: 0 11px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      font-family: inherit;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .pdp-lb-btn:hover {
      background: rgba(255, 255, 255, 0.25);
    }
    .pdp-lightbox-stage {
      position: relative;
      max-width: min(92vw, 880px);
      max-height: 78vh;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      border-radius: 10px;
    }
    .pdp-lightbox-img {
      max-width: min(92vw, 880px);
      max-height: 78vh;
      object-fit: contain;
      display: block;
      will-change: transform;
      transform-origin: 50% 50%;
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      pointer-events: none !important;
      -webkit-user-drag: none !important;
      -webkit-touch-callout: none !important;
      -webkit-user-select: none !important;
      user-select: none !important;
    }
    .pdp-lightbox-img.is-panning {
      transition: none !important;
    }
    .pdp-lightbox-shield {
      position: absolute;
      inset: 0;
      z-index: 4;
      background: transparent;
      cursor: zoom-in;
      touch-action: pan-y;
      -webkit-touch-callout: none !important;
      -webkit-user-select: none !important;
      user-select: none !important;
    }
    .pdp-lightbox-shield.is-zoomed {
      cursor: grab;
      touch-action: none !important;
    }
    .pdp-lightbox-shield.is-zoomed.is-panning {
      cursor: grabbing;
    }
    .pdp-lb-nav {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      z-index: 6;
      width: 42px;
      height: 42px;
      border-radius: 8px !important;
      background: rgba(255, 255, 255, 0.14);
      color: #ffffff;
      border: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .pdp-lb-nav:hover {
      background: rgba(255, 255, 255, 0.26);
    }
    .pdp-lb-prev { left: 16px; }
    .pdp-lb-next { right: 16px; }
    .pdp-lightbox-caption {
      margin-top: 14px;
      font-size: 12px;
      color: rgba(255, 255, 255, 0.65);
    }

    /* ── PDP CART UNDO BAR & RECENTLY VIEWED STRIP ── */
    .cart-undo-bar {
      position: relative;
      z-index: 6;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin: 0 20px 14px;
      padding: 10px 12px;
      background: #121214;
      color: #ffffff;
      border: none !important;
      border-radius: 8px;
      font-size: 12px;
      flex-shrink: 0;
      pointer-events: auto;
    }
    .cart-undo-text {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .cart-undo-btn {
      background: #ffffff;
      color: #121214;
      border: none !important;
      border-radius: 8px !important;
      padding: 6px 14px;
      min-height: 30px;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 700;
      cursor: pointer;
      flex-shrink: 0;
      pointer-events: auto;
    }
    body.cart-open .cookie-consent-banner,
    body.modal-open .cookie-consent-banner {
      opacity: 0 !important;
      pointer-events: none !important;
    }
    .pdp-recent-section {
      max-width: 1200px;
      margin: 40px auto 0;
      padding: 0 24px;
    }
    .pdp-recent-head {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 16px;
    }
    .pdp-recent-title {
      font-family: var(--serif);
      font-size: 24px;
      font-weight: 700;
      color: var(--ink);
      margin: 0;
    }
    .pdp-recent-sub {
      font-size: 12px;
      color: var(--muted);
      margin: 2px 0 0;
    }
    .pdp-recent-clear {
      background: #f1f5f9;
      color: #475569;
      border: none;
      border-radius: 8px !important;
      padding: 6px 12px;
      font-family: inherit;
      font-size: 11.5px;
      font-weight: 600;
      cursor: pointer;
    }
    .pdp-recent-strip {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 14px;
    }
    @media (max-width: 640px) {
      .pdp-recent-strip {
        display: flex;
        overflow-x: auto;
        gap: 12px;
        padding-bottom: 6px;
        scroll-snap-type: x mandatory;
      }
      .pdp-recent-card {
        flex: 0 0 144px;
        scroll-snap-align: start;
      }
      .pdp-lb-prev { left: 8px; }
      .pdp-lb-next { right: 8px; }
    }
    .pdp-recent-card {
      display: flex;
      flex-direction: column;
      text-decoration: none;
      color: var(--ink);
      background: #f8fafc;
      border-radius: 10px;
      overflow: hidden;
    }
    .pdp-recent-img-wrap {
      aspect-ratio: 1 / 1;
      background: #f1f5f9;
      overflow: hidden;
    }
    .pdp-recent-img-wrap img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .pdp-recent-meta { padding: 9px 10px; }
    .pdp-recent-name {
      font-size: 12px;
      font-weight: 600;
      color: var(--ink);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .pdp-recent-price {
      font-size: 11.5px;
      font-weight: 700;
      color: var(--ruby);
      margin-top: 2px;
    }
    .cart-upsell-info { flex: 1; min-width: 0; }
    .cart-upsell-kicker { font-size: 9.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--ruby); }
    .cart-upsell-title { font-size: 11.5px; font-weight: 700; color: var(--ink); line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cart-upsell-price { font-size: 10.5px; color: var(--ink-2); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cart-upsell-btn {
      padding: 5px 10px !important;
      font-size: 10.5px !important;
      min-height: 28px !important;
      border-radius: 8px !important;
      flex-shrink: 0;
    }

    /* ── RELATED PRODUCTS (YOU MAY ALSO LIKE) ── */
    .pdp-related-section {
      max-width: 1200px;
      margin: 56px auto 0;
      padding: 0 24px;
    }
    .pdp-related-head {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 22px;
    }
    .pdp-related-eyebrow {
      display: block;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--ruby);
      margin-bottom: 4px;
    }
    .pdp-related-title {
      margin: 0;
      font-family: var(--serif);
      font-size: clamp(24px, 3vw, 32px);
      color: var(--ink);
    }
    .pdp-related-all {
      font-size: 12.5px;
      font-weight: 700;
      color: var(--ink);
      text-decoration: none;
      white-space: nowrap;
    }
    .pdp-related-all:hover { color: var(--ruby); }
    .pdp-related-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 18px;
    }
    .pdp-related-card {
      display: flex;
      flex-direction: column;
      background: #fafafa;
      border-radius: 12px;
      overflow: hidden;
      text-decoration: none;
      color: var(--ink);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .pdp-related-card:hover {
      transform: translateY(-3px);
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.08);
    }
    .pdp-related-img-wrap {
      position: relative;
      aspect-ratio: 4 / 5;
      background: #f1f5f9;
      overflow: hidden;
    }
    .pdp-related-img-wrap img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .pdp-related-badge {
      position: absolute;
      top: 8px;
      left: 8px;
      background: #0c0c0e;
      color: #ffffff;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      padding: 3px 7px;
      border-radius: 4px;
    }
    .pdp-related-meta {
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .pdp-related-meta h3 {
      margin: 0;
      font-family: var(--serif);
      font-size: 16px;
      line-height: 1.2;
      color: var(--ink);
    }
    .pdp-related-price {
      font-size: 13px;
      font-weight: 700;
      color: var(--ruby);
    }
    @media (max-width: 768px) {
      .pdp-related-section { padding: 0 16px; margin-top: 36px; }
      .pdp-related-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
      .pdp-related-meta h3 { font-size: 14.5px; }
    }

    /* ── STICKY MOBILE ADD-TO-CART BAR ── */
    .pdp-sticky-bar {
      display: none;
    }
    @media (max-width: 768px) {
      .pdp-sticky-bar {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 950;
        background: rgba(255, 255, 255, 0.96);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        box-shadow: 0 -6px 24px rgba(0, 0, 0, 0.1);
        padding: 10px 16px calc(10px + env(safe-area-inset-bottom, 0px));
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        transform: translateY(120%);
        transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .pdp-sticky-bar.is-visible {
        transform: translateY(0);
      }
      .pdp-sticky-info { min-width: 0; }
      .pdp-sticky-title {
        font-size: 12px;
        font-weight: 700;
        color: var(--ink);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 48vw;
      }
      .pdp-sticky-price {
        font-size: 14px;
        font-weight: 800;
        color: var(--ruby);
      }
      .pdp-sticky-btn {
        background: #121214;
        color: #ffffff;
        border: 1px solid #121214;
        border-radius: 8px !important;
        padding: 9px 18px;
        font-size: 12px;
        font-weight: 700;
        min-height: 38px;
        cursor: pointer;
        flex-shrink: 0;
        font-family: inherit;
      }
      .pdp-sticky-btn:hover { background: var(--ruby); border-color: var(--ruby); }
    }
    .footer-massive-logo {
      font-family: var(--serif, 'Cormorant Garamond', Georgia, serif);
      font-size: 10.5vw;
      font-weight: 700;
      line-height: 1;
      letter-spacing: -0.04em;
      color: var(--ink);
      text-align: center;
      margin-bottom: 32px;
      width: 100%;
      white-space: nowrap;
    }
    .color-illus-wrap {
      position: absolute;
      z-index: 0;
      pointer-events: none;
      mix-blend-mode: multiply;
      opacity: 0.8;
    }
    .color-illus-wrap img {
      width: 100%;
      height: auto;
      display: block;
      mix-blend-mode: multiply;
    }
    .footer-bottom {
      display: flex;
      justify-content: center;
      align-items: center;
      border-top: 1px solid var(--border);
      padding-top: 22px;
      font-size: 13px;
      color: var(--muted);
      flex-wrap: wrap;
      gap: 14px;
      text-align: center;
    }
    .footer-legal {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .policy-legal-link {
      background: none;
      border: none;
      padding: 0;
      font-family: inherit;
      font-size: 13px;
      color: var(--muted);
      font-weight: 500;
      cursor: pointer;
      transition: color 0.15s ease;
    }
    .policy-legal-link:hover {
      color: var(--ruby);
    }
    .legal-dot {
      color: #cbd5e1;
      font-size: 11px;
      user-select: none;
    }
    .age-pill {
      display: inline-block;
      background: var(--ruby-light);
      border: 1px solid #fda4af;
      color: var(--ruby);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: .12em;
      padding: 4px 10px;
      border-radius: 8px !important;
    }

    /* ── STORE POLICIES MODAL ── */
    .modal-overlay {
      position: fixed;
      inset: 0;
      z-index: 100100;
      background: rgba(10, 10, 16, 0.75);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      box-sizing: border-box;
    }
    .policy-modal-card {
      background: #ffffff;
      border-radius: 8px !important;
      max-width: 660px;
      width: 100%;
      max-height: 88vh;
      display: flex;
      flex-direction: column;
      position: relative;
      box-shadow: 0 20px 45px rgba(0, 0, 0, 0.22);
      overflow: hidden;
      border: 1px solid #e2e8f0;
      box-sizing: border-box;
    }
    .policy-modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px 24px;
      border-bottom: 1px solid #f1f5f9;
    }
    .policy-modal-eyebrow {
      display: block;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--ruby);
      font-weight: 700;
      margin-bottom: 2px;
    }
    .policy-modal-title {
      font-family: var(--serif, 'Cormorant Garamond', Georgia, serif);
      font-size: 24px;
      color: var(--ink);
      margin: 0;
      font-weight: 700;
    }
    .btn-close-policy {
      background: var(--border-light);
      border: none;
      width: 32px;
      height: 32px;
      border-radius: 8px !important;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      color: var(--muted);
      font-size: 16px;
      transition: all 0.15s ease;
    }
    .btn-close-policy:hover {
      background: var(--border);
      color: var(--ink);
    }
    .policy-tabs {
      display: flex;
      border-bottom: 1px solid #f1f5f9;
      background: #fafafa;
      overflow-x: auto;
      overflow-y: hidden;
      touch-action: pan-x;
      overscroll-behavior-x: contain;
      flex-shrink: 0;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
    }
    .policy-tabs::-webkit-scrollbar {
      display: none;
    }
    .policy-tab {
      padding: 12px 18px;
      border: none;
      background: none;
      font-family: inherit;
      font-size: 13px;
      font-weight: 600;
      color: var(--muted);
      cursor: pointer;
      white-space: nowrap;
      border-bottom: 2px solid transparent;
      transition: all 0.15s ease;
    }
    .policy-tab.active {
      color: var(--ruby);
      border-bottom-color: var(--ruby);
      background: #ffffff;
    }
    .policy-content-body {
      padding: 24px;
      overflow-y: auto;
      max-height: calc(88vh - 140px);
      font-size: 13.5px;
      line-height: 1.65;
      color: #3f3f46;
    }
    .policy-panel {
      display: none;
    }
    .policy-panel.active {
      display: block;
    }
    .policy-panel h4 {
      font-family: var(--serif, 'Cormorant Garamond', Georgia, serif);
      font-size: 20px;
      color: var(--ink);
      margin-bottom: 10px;
    }
    .policy-intro {
      margin-bottom: 18px;
      color: #52525b;
    }
    .policy-item {
      margin-bottom: 18px;
    }
    .policy-item h5 {
      font-size: 13.5px;
      font-weight: 700;
      color: var(--ink);
      margin-bottom: 4px;
    }
    .policy-item p {
      color: #52525b;
      margin: 0;
    }
    .policy-modal-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 24px;
      background: #fafafa;
      border-top: 1px solid #f1f5f9;
      font-size: 13px;
      color: var(--muted);
    }
    .policy-modal-footer .btn-modal-wa {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: var(--black);
      color: #ffffff;
      padding: 8px 16px;
      font-size: 12px;
      font-weight: 600;
      border-radius: 8px !important;
      text-decoration: none;
      transition: background 0.15s ease;
    }
    .policy-modal-footer .btn-modal-wa:hover {
      background: var(--ruby);
    }

    /* ── MOBILE RESPONSIVE ALIGNMENT FIXES (TABLET & PHONE) ── */
    @media (max-width: 860px) {
      body {
        padding-top: 96px !important;
      }
      .stealth-esc-hint {
        display: none !important;
      }
      .floating-back-shop {
        bottom: 18px !important;
        right: 14px !important;
        left: auto !important;
        padding: 7px 13px !important;
        font-size: 11px !important;
      }

      /* Separate Breadcrumbs on Mobile (Spaced Comfortably Above Product) */
      .product-breadcrumbs {
        margin: 6px 0 16px !important;
        padding: 0 !important;
        font-size: 11.5px !important;
        line-height: 1.5 !important;
        gap: 4px 6px !important;
      }
      .crumb-active {
        max-width: 100% !important;
        white-space: normal !important;
        word-break: break-word !important;
      }
      .product-page-main {
        padding: 0 16px 48px !important;
        width: 100% !important;
      }
      .product-layout {
        display: flex !important;
        flex-direction: column !important;
        gap: 20px !important;
        width: 100% !important;
      }
      .gallery-col {
        position: static !important;
        width: 100% !important;
        max-width: 100% !important;
      }
      .main-img-card {
        aspect-ratio: 1 / 1 !important;
        border-radius: 14px !important;
        width: 100% !important;
        box-shadow: 0 10px 30px rgba(10, 10, 16, 0.06) !important;
      }
      .main-img-card img {
        padding: 18px !important;
      }
      .thumbs-strip {
        display: flex !important;
        overflow-x: auto !important;
        -webkit-overflow-scrolling: touch !important;
        gap: 8px !important;
        margin-top: 6px !important;
        padding: 5px 4px 6px 4px !important;
        scrollbar-width: none !important;
        width: 100% !important;
        box-sizing: border-box !important;
      }
      .thumbs-strip::-webkit-scrollbar {
        display: none !important;
      }
      .thumb-btn {
        flex: 0 0 60px !important;
        width: 60px !important;
        height: 60px !important;
      }
      .details-col {
        padding-top: 0 !important;
        width: 100% !important;
      }
      .product-title {
        font-size: clamp(26px, 6.8vw, 36px) !important;
        line-height: 1.15 !important;
        margin-bottom: 8px !important;
      }
      .product-tagline {
        font-size: 14.5px !important;
        line-height: 1.55 !important;
        margin-bottom: 18px !important;
      }
      .price-stock-box {
        flex-direction: column !important;
        align-items: flex-start !important;
        gap: 8px !important;
        padding-bottom: 16px !important;
        margin-bottom: 20px !important;
      }
      .price-amount {
        font-size: 30px !important;
      }
      .cta-group {
        max-width: 100% !important;
        margin-bottom: 22px !important;
      }
      .btn-order-primary {
        width: 100% !important;
        min-height: 48px !important;
        font-size: 13px !important;
      }
      .trust-strip {
        display: flex !important;
        flex-direction: column !important;
        gap: 12px !important;
        padding: 14px 16px !important;
        margin-top: 24px !important;
        margin-bottom: 8px !important;
      }
      .trust-item {
        flex-direction: row !important;
        align-items: flex-start !important;
        gap: 10px !important;
      }
      .trust-item + .trust-item {
        border-left: none !important;
        border-top: 1px solid rgba(0, 0, 0, 0.06) !important;
        padding-left: 0 !important;
        padding-top: 12px !important;
      }
      .product-description-wrap {
        font-size: 14px !important;
        line-height: 1.7 !important;
        margin-bottom: 22px !important;
      }
      .spec-table-wrap {
        padding-top: 18px !important;
      }
      .spec-row {
        grid-template-columns: 110px minmax(0, 1fr) !important;
        gap: 10px !important;
        padding: 9px 0 !important;
        font-size: 12px !important;
      }
    }

    @media (max-width: 480px) {
      .product-title {
        font-size: 26px !important;
      }
      .price-amount {
        font-size: 26px !important;
      }
      .main-img-card img {
        padding: 14px !important;
      }
      .btn-order-primary {
        min-height: 46px !important;
        padding: 11px 16px !important;
        font-size: 12px !important;
      }
      .spec-row {
        grid-template-columns: 95px minmax(0, 1fr) !important;
      }
    }

    @media (max-width: 640px) {
      .footer {
        padding: 28px 0 32px !important;
      }
      .footer .section-inner {
        padding: 0 20px !important;
      }
      .footer-top {
        flex-direction: column !important;
        gap: 24px !important;
        margin-bottom: 36px !important;
      }
      .footer-right {
        max-width: 100% !important;
      }
      .footer-right h5,
      .footer-accordion-trigger {
        font-size: 16px !important;
      }
      .footer-accordion-trigger {
        padding: 11px 0 !important;
      }
      .footer-right ul {
        gap: 10px 18px !important;
      }
      .footer-right ul a,
      .footer-right ul .policy-legal-link {
        font-size: 13px !important;
      }
      .footer-bottom {
        padding-top: 20px !important;
        gap: 12px !important;
      }
      .footer-legal {
        gap: 10px 12px !important;
      }
      .policy-modal-card {
        max-height: 92vh !important;
        width: 100% !important;
      }
      .policy-modal-header {
        padding: 16px 18px !important;
      }
      .policy-content-body {
        padding: 18px !important;
      }
    }

    /* ── UNIFIED 8PX BUTTON RADIUS SYSTEM-WIDE ON PDP ── */
    button:not(.color-swatch-btn):not(.color-dot),
    a.btn,
    .btn,
    .btn-primary,
    .btn-outline,
    .size-static-pill,
    .policy-tab,
    .btn-close-policy,
    .btn-close-drawer,
    .btn-copy-acc,
    .cart-undo-btn,
    .cart-upsell-btn,
    .cart-upsell-toggle,
    .cart-collapse-toggle,
    .btn-toggle-gift-note,
    .pdp-lb-btn,
    .pdp-lb-nav,
    .pdp-wishlist-btn,
    .pdp-zoom-btn,
    .stealth-pill,
    .btn-stealth-exit,
    .btn-stealth-shuffle,
    .btn-cookie-choice,
    .qty-stepper,
    .qty-btn {
      border-radius: 8px !important;
    }
    .color-swatch-btn,
    .color-dot {
      border-radius: 50% !important;
    }

    .stealth-screen {
      position: fixed; inset: 0; z-index: 999998;
      background: #fff; color: #1f1f1f;
      font-family: 'Segoe UI', Tahoma, sans-serif; font-size: 12px;
      overflow-y: auto; overflow-x: hidden;
      user-select: text;
    }
    .stealth-screen[hidden] { display: none !important; }
    .stealth-floating-bar {
      position: fixed; top: 12px; right: 16px; z-index: 999999;
      display: flex; align-items: center; gap: 8px;
      background: rgba(18, 18, 20, 0.92);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      padding: 5px 8px; border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.16);
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.32);
    }
    .btn-stealth-exit {
      background: #0b5a2f; color: #fff; border: 1px solid rgba(255,255,255,.3);
      padding: 6px 13px; font-size: 11px; font-weight: 600;
      border-radius: 8px !important;
      cursor: pointer; display: flex; align-items: center; gap: 6px;
      transition: background 0.15s ease;
    }
    .btn-stealth-exit:hover { background: #084323; }
    .exit-dot { width: 7px; height: 7px; border-radius: 50%; background: #4ade80; display: inline-block; }
    .btn-stealth-shuffle {
      background: rgba(255, 255, 255, 0.12); color: #fff;
      border: 1px solid rgba(255, 255, 255, 0.22);
      padding: 6px 11px; font-size: 11px; font-weight: 600;
      border-radius: 8px !important;
      cursor: pointer; display: flex; align-items: center; gap: 5px;
      transition: background 0.15s ease;
    }
    .btn-stealth-shuffle:hover { background: rgba(255, 255, 255, 0.22); }
    .stealth-view-excel { display: flex; flex-direction: column; min-height: 100vh; background: #fff; }
    .stealth-app-bar {
      background: #107c41; color: #fff;
      display: flex; justify-content: space-between; align-items: center;
      padding: 8px 16px;
    }
    .stealth-brand { display: flex; align-items: center; gap: 12px; }
    .excel-icon { background: #0b5a2f; font-weight: 800; font-size: 16px; padding: 4px 10px; border-radius: 3px; }
    .file-name { font-weight: 600; font-size: 13px; }
    .stealth-menu-row { display: flex; gap: 14px; font-size: 11px; opacity: .9; margin-top: 3px; }
    .stealth-right-actions { display: flex; align-items: center; gap: 16px; margin-right: 210px; }
    .stealth-user { font-size: 11px; opacity: .85; }
    .stealth-formula-bar {
      background: #f3f3f3; border-bottom: 1px solid #d4d4d4;
      display: flex; align-items: center; padding: 4px 8px; gap: 8px;
    }
    .cell-address { background: #fff; border: 1px solid #ccc; padding: 2px 8px; font-weight: 600; min-width: 45px; text-align: center; }
    .fx-label { font-weight: bold; font-style: italic; color: #555; }
    .formula-input { flex: 1; border: 1px solid #ccc; padding: 3px 8px; font-family: 'Consolas', monospace; font-size: 12px; background: #fff; }
    .stealth-grid-wrap { flex: 1; overflow: auto; background: #fff; }
    .stealth-table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
    .stealth-table th, .stealth-table td { border: 1px solid #e0e0e0; padding: 6px 10px; }
    .stealth-table th { background: #f7f7f7; font-weight: 600; text-align: center; color: #555; }
    .row-num-th, .row-index { background: #f7f7f7; text-align: center; width: 35px; color: #777; font-size: 10px; }
    .col-header-cell { background: #eaf1fb; color: #104a8b; font-size: 12px; }
    .positive { color: #0f766e; font-weight: 600; }
    .negative { color: #b91c1c; font-weight: 600; }
    .tag-status { display: inline-block; padding: 2px 6px; border-radius: 3px; font-size: 9.5px; font-weight: bold; }
    .tag-status.green { background: #dcfce7; color: #15803d; }
    .tag-status.amber { background: #fef3c7; color: #b45309; }
    .stealth-sheet-tabs { background: #f0f0f0; border-top: 1px solid #d4d4d4; padding: 4px 10px; display: flex; gap: 4px; }
    .sheet-tab { padding: 5px 14px; background: #e3e3e3; border: 1px solid #ccc; border-bottom: none; font-size: 11px; cursor: pointer; }
    .sheet-tab.active { background: #fff; font-weight: 600; color: #107c41; border-top: 2px solid #107c41; }
    .stealth-view-google { min-height: 100vh; background: #fff; font-family: Arial, sans-serif; color: #202124; }
    .g-header { padding: 18px 24px 12px; border-bottom: 1px solid #ebebeb; display: flex; align-items: center; justify-content: space-between; }
    .g-header-left { display: flex; align-items: center; gap: 28px; width: 100%; max-width: 820px; }
    .g-logo { font-size: 26px; font-weight: 700; font-family: 'Product Sans', Arial, sans-serif; letter-spacing: -0.5px; }
    .g-blue { color: #4285f4; } .g-red { color: #ea4335; } .g-yellow { color: #fbbc05; } .g-green { color: #34a853; }
    .g-search-box {
      flex: 1; border: 1px solid #dfe1e5; border-radius: 24px; padding: 8px 18px;
      display: flex; align-items: center; justify-content: space-between;
      box-shadow: 0 1px 6px rgba(32,33,36,0.14);
    }
    .g-search-input { border: none; outline: none; font-size: 15px; width: 100%; color: #202124; background: transparent; }
    .g-search-icons { display: flex; align-items: center; gap: 12px; }
    .g-icon { width: 18px; height: 18px; cursor: pointer; }
    .g-nav-tabs {
      display: flex; gap: 20px; padding: 0 24px 0 160px;
      border-bottom: 1px solid #ebebeb; font-size: 13px; color: #5f6368;
    }
    .g-tab { padding: 12px 0; cursor: pointer; display: flex; align-items: center; gap: 6px; }
    .g-tab.active { color: #1a73e8; border-bottom: 3px solid #1a73e8; font-weight: 500; }
    .g-tools-btn { margin-left: auto; padding: 12px 0; cursor: pointer; }
    .g-results-wrap { max-width: 680px; margin-left: 160px; padding: 16px 20px 80px; }
    .g-stats { font-size: 13px; color: #70757a; margin-bottom: 22px; }
    .g-result-card { margin-bottom: 28px; line-height: 1.58; }
    .g-cite { display: flex; align-items: center; gap: 8px; margin-bottom: 3px; }
    .g-cite-icon { font-size: 14px; background: #f1f3f4; border-radius: 50%; width: 22px; height: 22px; display: inline-flex; align-items: center; justify-content: center; }
    .g-cite-text { display: flex; flex-direction: column; }
    .g-site-name { font-size: 13px; color: #202124; font-weight: 500; }
    .g-site-url { font-size: 11px; color: #4d5156; }
    .g-title { font-size: 19px; color: #1a0dab; margin: 4px 0 6px; font-weight: 400; cursor: pointer; text-decoration: none; }
    .g-title:hover { text-decoration: underline; }
    .g-snippet { font-size: 13.5px; color: #4d5156; margin: 0; }
    .g-sitelinks { font-size: 12px; color: #1a0dab; margin-top: 6px; }
    .g-sitelinks span:hover { text-decoration: underline; cursor: pointer; }
    .g-paa-box { border: 1px solid #dadce0; border-radius: 8px; padding: 14px 16px; margin: 24px 0; }
    .g-paa-title { font-size: 16px; font-weight: 500; color: #202124; margin-bottom: 12px; }
    .g-paa-item {
      display: flex; justify-content: space-between; align-items: center;
      padding: 10px 0; border-top: 1px solid #ebebeb; font-size: 13.5px; color: #202124; cursor: pointer;
    }
    .stealth-view-wikipedia { min-height: 100vh; background: #fff; font-family: sans-serif; color: #202122; }
    .wiki-header {
      border-bottom: 1px solid #a2a9b1; background: #f8f9fa; padding: 10px 24px;
      display: flex; align-items: center; justify-content: space-between; gap: 20px;
    }
    .wiki-brand { display: flex; align-items: center; gap: 10px; }
    .wiki-logo-mark {
      font-family: Georgia, serif; font-size: 26px; font-weight: bold;
      background: #eaecf0; border-radius: 50%; width: 38px; height: 38px;
      display: inline-flex; align-items: center; justify-content: center;
    }
    .wiki-brand-text { display: flex; flex-direction: column; font-size: 10px; color: #54595d; }
    .wiki-brand-text strong { font-size: 14px; letter-spacing: 1.5px; color: #000; }
    .wiki-search-bar { display: flex; align-items: center; max-width: 380px; flex: 1; }
    .wiki-search-input { border: 1px solid #a2a9b1; border-right: none; padding: 6px 10px; font-size: 13px; width: 100%; }
    .wiki-search-btn {
      background: #f8f9fa; border: 1px solid #a2a9b1; padding: 6px 12px;
      font-size: 12px; cursor: pointer; border-radius: 0 8px 8px 0 !important;
    }
    .wiki-user-tools { font-size: 12px; color: #36c; margin-right: 200px; }
    .wiki-body-wrap { max-width: 1200px; margin: 0 auto; padding: 24px 20px 80px; display: flex; gap: 36px; }
    .wiki-sidebar { width: 190px; flex-shrink: 0; font-size: 12.5px; }
    .wiki-toc-title { font-weight: bold; border-bottom: 1px solid #a2a9b1; padding-bottom: 4px; margin-bottom: 8px; }
    .wiki-toc-list { list-style: none; padding: 0; line-height: 1.8; color: #36c; }
    .wiki-toc-list a { color: #36c; text-decoration: none; }
    .wiki-toc-list a:hover { text-decoration: underline; }
    .wiki-article { flex: 1; min-width: 0; font-size: 14px; line-height: 1.68; }
    .wiki-article-title {
      font-family: 'Linux Libertine', Georgia, serif; font-size: 32px; font-weight: normal;
      border-bottom: 1px solid #a2a9b1; padding-bottom: 6px; margin: 0 0 4px;
    }
    .wiki-article-subtitle { font-size: 12px; color: #54595d; margin-bottom: 12px; }
    .wiki-meta-row { font-size: 12px; color: #36c; border-bottom: 1px solid #a2a9b1; padding-bottom: 6px; margin-bottom: 16px; }
    .wiki-infobox {
      float: right; margin: 0 0 16px 24px; width: 300px;
      border: 1px solid #a2a9b1; background: #f8f9fa; padding: 8px; font-size: 12px;
    }
    .wiki-infobox-header { background: #eaecf0; font-weight: bold; text-align: center; padding: 6px; margin-bottom: 8px; }
    .wiki-infobox-diagram {
      background: #eef2f7; border: 1px dashed #b0c4de; padding: 12px 8px; text-align: center; font-size: 11px; margin-bottom: 8px;
    }
    .diagram-crust { font-weight: bold; color: #1e3a8a; }
    .diagram-litho { color: #047857; margin: 4px 0; }
    .diagram-ashteno { color: #b45309; font-style: italic; }
    .wiki-infobox-table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
    .wiki-infobox-table th { text-align: left; vertical-align: top; width: 35%; padding: 4px; color: #555; }
    .wiki-infobox-table td { padding: 4px; }
    .wiki-lead { font-size: 14.5px; }
    .wiki-h2 {
      font-family: 'Linux Libertine', Georgia, serif; font-size: 22px; font-weight: normal;
      border-bottom: 1px solid #a2a9b1; padding-bottom: 4px; margin: 26px 0 10px;
    }
    .wiki-bullet-list { margin: 8px 0 16px 20px; line-height: 1.7; }
    .stealth-view-news { min-height: 100vh; background: #fff; font-family: 'Georgia', serif; color: #111; }
    .news-masthead { border-bottom: 2px solid #111; }
    .news-top-strip {
      background: #f8f9fa; border-bottom: 1px solid #e5e5e5; padding: 6px 24px;
      display: flex; justify-content: space-between; font-size: 11px; font-family: sans-serif; color: #666;
    }
    .news-edition-links { letter-spacing: 0.5px; }
    .news-main-bar { padding: 18px 20px 12px; text-align: center; }
    .news-logo { font-size: 38px; font-weight: 900; letter-spacing: 2px; color: #111; font-family: Georgia, serif; }
    .news-tagline { font-size: 11px; font-family: sans-serif; letter-spacing: 1px; color: #777; margin-top: 3px; text-transform: uppercase; }
    .news-ticker {
      background: #111; color: #fff; font-size: 11px; padding: 6px 20px;
      display: flex; gap: 14px; font-family: monospace; overflow-x: auto; white-space: nowrap;
    }
    .ticker-label { color: #f59e0b; font-weight: bold; }
    .ticker-items strong.pos { color: #34d399; }
    .ticker-items strong.neg { color: #f87171; }
    .news-body-wrap { max-width: 1140px; margin: 24px auto; padding: 0 20px 80px; display: grid; grid-template-columns: 2.2fr 1fr; gap: 40px; }
    .news-badge {
      display: inline-block; background: #000; color: #fff; font-family: sans-serif;
      font-size: 10px; font-weight: bold; letter-spacing: 1px; padding: 3px 8px; border-radius: 3px;
    }
    .news-headline { font-size: 32px; font-weight: 700; line-height: 1.25; margin: 12px 0 10px; color: #111; }
    .news-deck { font-size: 16.5px; color: #555; line-height: 1.45; margin-bottom: 18px; font-style: italic; }
    .news-byline-row {
      display: flex; justify-content: space-between; padding: 10px 0;
      border-top: 1px solid #ddd; border-bottom: 1px solid #ddd; font-family: sans-serif; font-size: 12px; color: #666; margin-bottom: 22px;
    }
    .byline-left strong { color: #111; margin-right: 8px; }
    .news-content p { font-size: 15px; line-height: 1.7; margin-bottom: 18px; color: #222; }
    .news-quote {
      background: #f7f7f8; border: none !important; padding: 18px 22px;
      margin: 22px 0; font-style: italic; font-size: 15px; color: #222; border-radius: 6px;
    }
    .news-sidebar { font-family: sans-serif; border-left: 1px solid #eee; padding-left: 28px; }
    .sidebar-title { font-size: 13px; font-weight: 800; letter-spacing: 1px; border-bottom: 2px solid #111; padding-bottom: 6px; margin-bottom: 14px; }
    .sidebar-list { padding-left: 18px; font-size: 13.5px; line-height: 1.6; }
    .sidebar-list li { margin-bottom: 14px; }
    .stealth-view-recipe { min-height: 100vh; background: #fffdfa; font-family: 'Segoe UI', Tahoma, sans-serif; color: #292524; }
    .recipe-header { background: #fff8f0; border-bottom: 1px solid #fed7aa; padding: 18px 24px; text-align: center; }
    .recipe-brand { display: flex; flex-direction: column; align-items: center; }
    .recipe-logo { font-size: 28px; font-weight: 900; letter-spacing: 1.5px; color: #9f1239; }
    .recipe-sub { font-size: 11.5px; color: #78716c; margin-top: 2px; }
    .recipe-nav { margin-top: 10px; font-size: 12px; color: #9a3412; font-weight: 500; }
    .recipe-container { max-width: 860px; margin: 0 auto; padding: 24px 20px 80px; }
    .recipe-breadcrumbs { font-size: 12px; color: #a8a29e; margin-bottom: 10px; }
    .recipe-title { font-size: 28px; font-weight: 800; color: #1c1917; line-height: 1.3; margin: 0 0 16px; }
    .recipe-meta-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; margin-bottom: 24px; }
    .meta-card { background: #fff; border: 1px solid #fed7aa; border-radius: 8px; padding: 10px; text-align: center; }
    .m-label { display: block; font-size: 10px; font-weight: bold; color: #c2410c; letter-spacing: 0.5px; }
    .m-val { display: block; font-size: 14px; font-weight: 700; color: #1c1917; margin-top: 2px; }
    .recipe-intro { font-size: 15px; line-height: 1.68; color: #44403c; margin-bottom: 22px; }
    .recipe-card-box { background: #fff; border: 1px solid #fdba74; border-radius: 12px; padding: 24px; box-shadow: 0 2px 10px rgba(251,146,60,0.08); }
    .rc-title { font-size: 19px; font-weight: 800; color: #9a3412; border-bottom: 2px solid #ffedd5; padding-bottom: 6px; margin: 0 0 14px; }
    .rc-columns { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    .rc-sub { font-size: 13.5px; font-weight: 700; color: #1c1917; margin: 0 0 10px; }
    .rc-list { list-style: none; padding: 0; line-height: 1.85; font-size: 13px; color: #292524; }
    .rc-list li { display: flex; align-items: center; gap: 8px; }
    .rc-steps { padding-left: 20px; font-size: 13.5px; line-height: 1.75; color: #292524; }
    .rc-steps li { margin-bottom: 12px; }
    @media (max-width: 768px) {
      .stealth-floating-bar { top: auto; bottom: 16px; right: 12px; left: 12px; justify-content: center; }
      .stealth-app-bar { flex-direction: column; align-items: stretch; gap: 10px; padding: 10px; }
      .stealth-menu-row, .stealth-user, .stealth-formula-bar { display: none; }
      .stealth-right-actions { margin-right: 0; width: 100%; justify-content: flex-end; }
      .g-header { flex-direction: column; align-items: stretch; gap: 12px; padding: 12px; }
      .g-header-left { flex-direction: column; align-items: stretch; gap: 10px; }
      .g-nav-tabs { padding: 0 12px; overflow-x: auto; }
      .g-results-wrap { margin-left: 0; padding: 16px 14px 90px; }
      .wiki-body-wrap { flex-direction: column; padding: 16px 14px 90px; }
      .wiki-sidebar { width: 100%; }
      .wiki-infobox { float: none; width: 100%; margin: 16px 0; }
      .wiki-user-tools { display: none; }
      .news-body-wrap { grid-template-columns: 1fr; gap: 24px; padding: 16px 14px 90px; }
      .news-sidebar { border-left: none; padding-left: 0; border-top: 1px solid #eee; padding-top: 20px; }
      .news-headline { font-size: 24px; }
      .rc-columns { grid-template-columns: 1fr; gap: 16px; }
      .recipe-container { padding: 16px 14px 90px; }
    }
  </style>
</head>
<body>

  <!-- TOP NAV BAR (MATCHES THE SITE) -->
  <header class="main-header" id="main-header">
    <div class="header-inner">
      <a href="/" class="logo" aria-label="The Toys Virago - Home">
        <img src="/assets/logo.webp" alt="The Toys Virago" class="brand-logo-img" />
      </a>
      <div class="header-actions">
        <button id="btn-stealth-nav" class="stealth-pill" title="Stealth mode (Esc)" type="button">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          <span>Stealth</span>
          <kbd class="stealth-esc-hint">Esc</kbd>
        </button>
        <a href="/products.html?search=open" id="btn-search-nav" class="btn-icon-nav mobile-nav-cart-btn" aria-label="Search products" title="Search">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
        </a>
        <button type="button" id="btn-cart-nav" class="btn-icon-nav mobile-nav-cart-btn" aria-label="Cart" title="Cart">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
            <line x1="3" y1="6" x2="21" y2="6"/>
            <path d="M16 10a4 4 0 0 1-8 0"/>
          </svg>
          <span class="mobile-cart-badge" id="mobile-cart-badge" style="display: none;">0</span>
        </button>
        <button id="btn-mobile-menu" class="btn-mobile-toggle" aria-label="Menu" type="button">
          <span class="bar"></span><span class="bar"></span>
        </button>
      </div>
    </div>

    <!-- Dropdown Menu -->
    <div id="nav-dropdown" class="nav-dropdown" hidden style="display: none;">
      <a href="/" class="dropdown-link nav-closer">Home</a>
      <a href="/products.html" class="dropdown-link nav-closer" aria-current="page">Shop All Pieces</a>
      <a href="/saved.html" id="nav-saved-link" class="dropdown-link nav-closer nav-saved-link">
        <span class="nav-saved-label">
          <svg class="nav-saved-heart" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
          <span>Saved Items</span>
        </span>
        <span class="nav-saved-badge is-empty" id="nav-saved-count">0</span>
      </a>
      <a href="/blog" class="dropdown-link nav-closer">The Pleasure Journal (Blog)</a>
      <a href="/index.html#faq" class="dropdown-link nav-closer">FAQ</a>
      <a href="/products.html#abuja" class="dropdown-link nav-closer">📍 Abuja Exclusives</a>
      <button id="btn-install-dropdown" class="dropdown-link btn-install-trigger nav-closer">
        <span>Install App</span>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
      </button>
    </div>
  </header>

  <!-- FLOATING BACK TO SHOP BUTTON (STANDALONE PILL) -->
  <a href="/products.html" class="floating-back-shop" aria-label="Back to Shop">
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M19 12H5M12 19l-7-7 7-7"/>
    </svg>
    <span>Back to Shop</span>
  </a>

  <!-- MAIN PRODUCT SECTION -->
  <main class="product-page-main">
    <!-- PRODUCT BREADCRUMBS (SEPARATE FROM BACK-TO-SHOP) -->
    <nav class="breadcrumbs product-breadcrumbs" aria-label="Breadcrumb">
      <a href="/">Home</a>
      <span class="crumb-slash">/</span>
      <a href="/products.html">Shop</a>
      <span class="crumb-slash">/</span>
      <a href="/products.html?cat=${encodeURIComponent(category)}">${escapeHtml(categoryLabel)}</a>
      <span class="crumb-slash">/</span>
      <span class="crumb-active">${escapeHtml(title)}</span>
    </nav>

    <div class="product-layout">

      <!-- Gallery Column -->
      <div class="gallery-col">
        <div class="main-img-card" oncontextmenu="return false;">
          ${badge ? `<span class="product-badge-chip">${escapeHtml(badge)}</span>` : ''}
          <button type="button" id="pdp-btn-wishlist" class="pdp-save-heart" aria-label="Save item for later" aria-pressed="false" title="Save for later">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
          </button>
          <img id="main-image" src="${escapeHtml(primaryImage)}" alt="${escapeHtml(altBase)}" draggable="false" fetchpriority="high" decoding="async" />
          <button type="button" id="btn-pdp-zoom-open" class="pdp-zoom-hint" aria-label="View fullscreen photo">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
            <span>Tap to zoom</span>
          </button>
        </div>
        ${galleryImages.length > 1 ? `<div class="thumbs-strip" role="list">${thumbnails}</div>` : ''}
      </div>

      <!-- Details Column -->
        <div class="details-col">
        <h1 class="product-title">${escapeHtml(title)}</h1>
        ${tagline ? `<p class="product-tagline">${escapeHtml(tagline)}</p>` : ''}

        <div class="price-stock-box">
          <div class="price-wrap">
            <span class="price-amount" id="product-price-val">${escapeHtml(priceStr || 'Price on request')}</span>
            ${originalPrice > price && price > 0 ? `<span class="price-was">${escapeHtml(formatNaira(originalPrice))}</span><span class="price-save-badge">Save ${Math.round((1 - price/originalPrice)*100)}%</span>` : ''}
          </div>
          ${!inStock ? `<div class="stock-pill out-stock">
            <span class="stock-dot"></span>
            <span>Currently unavailable</span>
          </div>` : ''}
        </div>

        ${inStock ? `
        ${variantsHtml}
        ${sizesHtml}

        <div class="cta-group">
          <button type="button" class="btn-order-primary" id="btn-order-primary"
            data-id="${escapeHtml(id)}"
            data-base-id="${escapeHtml(id)}"
            data-title="${escapeHtml(title)}"
            data-price="${price}"
            data-img="${escapeHtml(primaryImage)}"
            data-category="${escapeHtml(categoryLabel)}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
              <line x1="3" y1="6" x2="21" y2="6"/>
              <path d="M16 10a4 4 0 0 1-8 0"/>
            </svg>
            <span id="btn-primary-text">Add to Bag</span>
          </button>
          <div class="pdp-share-row">
            <button type="button" id="pdp-btn-copy-link" class="pdp-share-btn" title="Copy Product Link">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
              <span>Copy Link</span>
            </button>
            <a id="pdp-btn-wa-share" href="${escapeHtml(pdpWaShareUrl)}" target="_blank" rel="noopener" class="pdp-share-btn pdp-share-btn-wa" title="Share on WhatsApp">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
              <span>Share on WhatsApp</span>
            </a>
          </div>
        </div>

        <div class="product-description-wrap">
          ${descriptionParagraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')}
        </div>

        ${specsHtml}

        <div class="trust-strip">
          <div class="trust-item">
            <svg class="trust-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
            <div><strong>100% Plain Packaging</strong> - Sealed in completely opaque courier bags. Zero product logos, zero descriptions, zero clues on the exterior.</div>
          </div>
          <div class="trust-item">
            <svg class="trust-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
            <div><strong>Discreet Nationwide Delivery</strong> - Same-day / next-day delivery across Lagos; rapid discreet courier to Abuja and all Nigerian states.</div>
          </div>
          <div class="trust-item">
            <svg class="trust-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            <div><strong>Zero-Drama Confidentiality</strong> - Delivery riders only see your drop-off address and phone number. Your pleasure stays strictly your business.</div>
          </div>
        </div>
        ` : `
        <div class="pdp-restock-box" id="pdp-restock-wrap" style="margin-top: 8px;">
          <div class="pdp-restock-title">Get an email when this piece is back in stock</div>
          <div class="pdp-restock-row" id="pdp-restock-row">
            <input type="text" id="pdp-restock-name" class="pdp-restock-input" placeholder="Your name" autocomplete="given-name" autocapitalize="words" />
            <input type="email" id="pdp-restock-email" class="pdp-restock-input" placeholder="Enter your email" autocomplete="email" autocapitalize="none" />
            <button type="button" id="btn-pdp-restock" class="pdp-restock-btn">Notify Me</button>
          </div>
          <div class="pdp-restock-msg" id="pdp-restock-msg" style="display:none;"></div>
        </div>
        <div class="pdp-share-row" style="margin-bottom: 24px;">
          <button type="button" id="pdp-btn-copy-link" class="pdp-share-btn" title="Copy Product Link">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
            <span>Copy Link</span>
          </button>
          <a id="pdp-btn-wa-share" href="${escapeHtml(pdpWaShareUrl)}" target="_blank" rel="noopener" class="pdp-share-btn pdp-share-btn-wa" title="Share on WhatsApp">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
            <span>Share on WhatsApp</span>
          </a>
        </div>
        `}
      </div>
    </div>
  </main>

  ${relatedHtml}

  <!-- Private Recently Viewed Strip (On-Device Only) -->
  <section id="pdp-recently-viewed" class="pdp-recent-section" aria-label="Recently viewed" hidden style="display: none;">
    <div class="pdp-recent-head">
      <div>
        <h2 class="pdp-recent-title">Recently Viewed</h2>
        <p class="pdp-recent-sub">Stored privately on this device only</p>
      </div>
      <button type="button" id="btn-pdp-clear-recent" class="pdp-recent-clear">Clear</button>
    </div>
    <div id="pdp-recently-viewed-grid" class="pdp-recent-strip"></div>
  </section>

  <!-- No-Download Fullscreen Photo Viewer -->
  <div id="pdp-lightbox" class="pdp-lightbox" hidden role="dialog" aria-modal="true" aria-label="Fullscreen product viewer" oncontextmenu="return false;">
    <div class="pdp-lightbox-topbar">
      <span id="pdp-lightbox-counter" class="pdp-lightbox-counter">1 / 1</span>
      <div class="pdp-lightbox-actions">
        <button type="button" id="btn-pdp-lb-zoom" class="pdp-lb-btn" aria-label="Toggle zoom">Zoom</button>
        <button type="button" id="btn-pdp-lb-close" class="pdp-lb-btn" aria-label="Close photo viewer">&times;</button>
      </div>
    </div>
    <button type="button" id="btn-pdp-lb-prev" class="pdp-lb-nav pdp-lb-prev" aria-label="Previous photo" hidden>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="15 18 9 12 15 6"/></svg>
    </button>
    <div class="pdp-lightbox-stage">
      <img id="pdp-lightbox-img" class="pdp-lightbox-img" src="" alt="${escapeHtml(title)}" draggable="false" />
      <div id="pdp-lightbox-shield" class="pdp-lightbox-shield" aria-hidden="true"></div>
    </div>
    <button type="button" id="btn-pdp-lb-next" class="pdp-lb-nav pdp-lb-next" aria-label="Next photo" hidden>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="9 18 15 12 9 6"/></svg>
    </button>
    <div id="pdp-lightbox-caption" class="pdp-lightbox-caption">Tap photo to zoom · Drag to inspect when zoomed</div>
  </div>

  ${inStock ? `
  <div id="pdp-sticky-bar" class="pdp-sticky-bar" aria-hidden="true">
    <div class="pdp-sticky-info">
      <div class="pdp-sticky-title">${escapeHtml(title)}</div>
      <div class="pdp-sticky-price" id="pdp-sticky-price">${escapeHtml(priceStr || '')}</div>
    </div>
    <button type="button" id="btn-pdp-sticky-add" class="pdp-sticky-btn">Add to Bag</button>
  </div>
  ` : ''}

  <!-- ===== SQUIGGLY DIVIDER ===== -->
  <div class="luxe-divider-wrap" aria-hidden="true" style="margin-top: 48px; margin-bottom: -1px;">
    <svg class="squiggly-svg" viewBox="0 0 1440 72" fill="none" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
      <path class="squiggly-echo" d="M 0 36 C 26.7 48.8, 76.1 23.2, 102.9 36 C 129.6 50.4, 179.0 21.6, 205.7 36 C 232.5 51.8, 281.8 20.2, 308.6 36 C 335.3 53.1, 384.7 18.9, 411.4 36 C 438.2 54.1, 487.5 17.9, 514.3 36 C 541.0 54.8, 590.4 17.2, 617.1 36 C 643.9 55.2, 693.3 16.8, 720.0 36 C 746.7 55.2, 796.1 16.8, 822.9 36 C 849.6 54.8, 899.0 17.2, 925.7 36 C 952.5 54.1, 1001.8 17.9, 1028.6 36 C 1055.3 53.1, 1104.7 18.9, 1131.4 36 C 1158.2 51.8, 1207.5 20.2, 1234.3 36 C 1261.0 50.4, 1310.4 21.6, 1337.1 36 C 1363.9 48.8, 1413.3 23.2, 1440.0 36" />
      <path class="squiggly-main" d="M 0 36 C 28.8 16.8, 74.1 55.2, 102.9 36 C 131.7 14.4, 176.9 57.6, 205.7 36 C 234.5 12.3, 279.8 59.7, 308.6 36 C 337.4 10.4, 382.6 61.6, 411.4 36 C 440.2 8.9, 485.5 63.1, 514.3 36 C 543.1 7.8, 588.3 64.2, 617.1 36 C 645.9 7.3, 691.2 64.7, 720.0 36 C 748.8 7.3, 794.1 64.7, 822.9 36 C 851.7 7.8, 896.9 64.2, 925.7 36 C 954.5 8.9, 999.8 63.1, 1028.6 36 C 1057.4 10.4, 1102.6 61.6, 1131.4 36 C 1160.2 12.3, 1205.5 59.7, 1234.3 36 C 1263.1 14.4, 1308.3 57.6, 1337.1 36 C 1365.9 16.8, 1411.2 55.2, 1440.0 36" />
    </svg>
  </div>

  <!-- ===== FOOTER ===== -->
  <footer class="footer" style="background: #ffffff !important; color: #0c0c0e !important;">
    <div class="section-inner">
      <div class="footer-top">
        <div class="footer-left">
          <h5>TheToysVirago</h5>
          <p class="footer-bio">Curated intimate wellness pieces for unfiltered pleasure.</p>
          <div class="footer-stealth-hint">
            Privacy shield: <kbd id="footer-stealth-trigger">Esc</kbd> or <kbd id="footer-stealth-trigger-tap">double-tap</kbd>
          </div>
        </div>

        <div class="footer-right">
          <div class="footer-accordions">
            <details class="footer-accordion">
              <summary class="footer-accordion-trigger">
                <span>Holla At Us</span>
                <svg class="footer-accordion-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>
              </summary>
              <ul>
                <li><a href="https://wa.me/2348036514814" target="_blank" rel="noopener">WhatsApp</a></li>
                <li><a href="https://x.com/thetoysvirago" target="_blank" rel="noopener">X</a></li>
                <li><a href="/blog">The Pleasure Journal</a></li>
                <li><a href="/index.html#faq">FAQ</a></li>
              </ul>
            </details>

            <details class="footer-accordion">
              <summary class="footer-accordion-trigger">
                <span>Terms &amp; Conditions</span>
                <svg class="footer-accordion-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>
              </summary>
              <ul>
                <li><button type="button" class="policy-legal-link" data-policy="terms">Terms</button></li>
                <li><button type="button" class="policy-legal-link" data-policy="shipping">Shipping</button></li>
                <li><button type="button" class="policy-legal-link" data-policy="returns">Returns</button></li>
                <li><button type="button" class="policy-legal-link" data-policy="refunds">Refunds</button></li>
              </ul>
            </details>
          </div>
          <button type="button" class="btn btn-outline btn-install-trigger" style="margin-top: 16px; border-radius: 8px !important; padding: 8px 16px; font-size: 12px; font-weight: 600;">Install App</button>
        </div>
      </div>

      <div class="footer-massive-logo" style="position: relative;">
        <div class="color-illus-wrap" style="width: 17vw; left: 8%; top: -75%; transform: rotate(-35deg);"><img src="/assets/illus-1.webp" alt="Wand vibrator" loading="lazy" decoding="async" /></div>
        <div class="color-illus-wrap" style="width: 15vw; left: 32%; top: -95%; transform: rotate(15deg) scaleX(-1);"><img src="/assets/illus-2.webp" alt="Rabbit vibrator" loading="lazy" decoding="async" /></div>
        <div class="color-illus-wrap" style="width: 16vw; left: 56%; top: -75%; transform: rotate(-15deg);"><img src="/assets/illus-3.webp" alt="Rose suction toy" loading="lazy" decoding="async" /></div>
        <div class="color-illus-wrap" style="width: 17vw; right: 8%; top: -70%; transform: rotate(35deg);"><img src="/assets/illus-4.webp" alt="Arc vibrator" loading="lazy" decoding="async" /></div>
        <span style="position: relative; z-index: 1;">THETOYSVIRAGO.</span>
      </div>

      <div class="footer-bottom">
        <p>&copy; ${new Date().getFullYear()} TheToysVirago.</p>
      </div>
    </div>
  </footer>

  <div id="cart-drawer-overlay" class="drawer-overlay" hidden>
    <aside class="cart-drawer" id="cart-drawer" role="dialog" aria-modal="true" aria-label="Cart">
      <div class="drawer-drag-zone" id="drawer-drag-zone">
        <div class="drawer-drag-handle" aria-hidden="true"></div>
        <div class="drawer-header">
          <div>
            <h3 class="drawer-title">Your Bag</h3>
            <span class="drawer-count" id="drawer-items-count">(0 items)</span>
          </div>
          <button id="btn-close-cart" class="btn-close-drawer">✕</button>
        </div>
      </div>
      <div class="drawer-scroll-body">
        <div class="drawer-items" id="drawer-items">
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
            <p class="empty-state-sub">Let's give your bag some good vibrations.</p>

            <a href="/products.html" class="btn btn-black btn-lg empty-shop-cta" onclick="window.closeCartDrawer();">
              <span>Find Your Buzz &rarr;</span>
            </a>
          </div>
        </div>

        <div id="cart-lube-upsell" class="cart-upsell-container" hidden style="display: none;"></div>
      </div>

      <div class="drawer-foot" id="drawer-footer" style="display: none;">
        <div class="promo-row" hidden style="display: none;">
          <input type="text" id="promo-input" placeholder="Promo code (inactive)" class="input-field" disabled style="opacity: 0.55; cursor: not-allowed; background: #f8fafc;" />
          <button id="btn-apply-promo" class="btn-promo" disabled style="opacity: 0.55; cursor: not-allowed; pointer-events: none;">Apply</button>
        </div>
        <div id="promo-feedback" class="promo-msg" hidden></div>

        <button type="button" id="btn-toggle-cart-details" class="cart-collapse-toggle" aria-expanded="false" aria-controls="cart-collapsible-details">
          <div class="collapse-toggle-left">
            <span class="collapse-toggle-title">Subtotal &amp; Delivery Details</span>
            <span class="collapse-toggle-hint">Tap to view</span>
          </div>
          <div class="collapse-toggle-right">
            <span class="collapse-total-peek" id="cart-total-peek">₦0</span>
            <svg class="collapse-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
          </div>
        </button>

        <div id="cart-collapsible-details" class="cart-collapsible-details">
          <div class="cart-lines">
            <div class="cart-line"><span>Subtotal</span><span id="cart-subtotal">₦0</span></div>
            <div class="cart-line" id="cart-discount-row" hidden><span>Discount (15%)</span><span id="cart-discount" class="green-txt">-₦0</span></div>
            <div class="cart-line"><span>Delivery</span><span id="cart-shipping" class="green-txt">Calculated at checkout</span></div>
            <div class="cart-line total-line"><span>Total</span><span id="cart-total" class="ruby-txt">₦0</span></div>
          </div>

          <div class="delivery-timeline-card in-drawer">
            <div class="deliv-line">
              <span class="deliv-line-left"><span class="deliv-dot"></span>Within Lagos</span>
              <span class="deliv-line-val">Same or next business day</span>
            </div>
            <div class="deliv-line">
              <span class="deliv-line-left"><span class="deliv-dot deliv-dot-amber"></span>Outside Lagos</span>
              <span class="deliv-line-val">1 - 5 business days</span>
            </div>
            <div class="deliv-discreet-footer">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              <span>Ships discreetly in a plain courier bag</span>
            </div>
          </div>
        </div>

        <div class="cart-gift-note-wrap" id="cart-gift-note-wrap">
          <button type="button" class="btn-toggle-gift-note" id="btn-toggle-gift-note" aria-expanded="false">
            <span class="gift-toggle-left">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 12 20 22 4 22 4 12"></polyline><rect x="2" y="7" width="20" height="5"></rect><line x1="12" y1="22" x2="12" y2="7"></line><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path></svg>
              <span>Add a free discreet gift note</span>
            </span>
            <span class="gift-toggle-action" id="gift-note-toggle-txt">+ Add</span>
          </button>
          <div class="cart-gift-note-input-wrap" id="cart-gift-note-input-wrap" style="display: none;">
            <textarea id="cart-gift-note-text" placeholder="Write your note here... (leave sender blank for anonymous gifts)" maxlength="250" rows="3" autocapitalize="sentences"></textarea>
            <div class="gift-note-footer">
              <span class="gift-note-char-count" id="gift-note-chars">0 / 250</span>
              <span class="gift-note-hint-txt">Confidential handwritten card included</span>
            </div>
          </div>
        </div>

        <button id="btn-checkout" class="btn btn-black btn-block btn-lg" style="border-radius: 8px !important;">
          Checkout
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </button>
      </div>
      <div id="cart-undo-bar" class="cart-undo-bar" hidden style="display: none;" role="status" aria-live="polite">
        <span id="cart-undo-text" class="cart-undo-text">Item removed</span>
        <button type="button" id="btn-cart-undo" class="cart-undo-btn" style="border-radius: 8px !important;">Undo</button>
      </div>
    </aside>
  </div>

    <!-- Cookie Consent Banner -->
  <div id="cookie-consent-banner" class="cookie-consent-banner" hidden role="dialog" aria-live="polite" aria-label="Cookie consent">
    <div class="cookie-consent-copy">
      <strong class="cookie-consent-title">Cookies &amp; Privacy</strong>
      <p class="cookie-consent-text">We use cookies and local storage to keep your bag, preferences, and browsing experience smooth and private. You can accept or decline non-essential cookies.</p>
    </div>
    <div class="cookie-consent-actions">
      <button type="button" id="btn-cookie-decline" class="btn-cookie-choice btn-cookie-decline">Decline</button>
      <button type="button" id="btn-cookie-accept" class="btn-cookie-choice btn-cookie-accept">Accept</button>
    </div>
  </div>

<!-- ===== STORE POLICIES MODAL ===== -->
  <div id="policy-modal" class="modal-overlay" hidden style="display: none;">
    <div class="policy-modal-card" role="dialog" aria-modal="true" aria-labelledby="policy-modal-title">
      <div class="policy-modal-header">
        <div>
          <h3 id="policy-modal-title" class="policy-modal-title">Store Policies</h3>
        </div>
        <button type="button" id="btn-close-policy" class="btn-close-policy" aria-label="Close policies modal">&times;</button>
      </div>

      <!-- Policy Navigation Tabs -->
      <div class="policy-tabs" role="tablist">
        <button type="button" class="policy-tab active" data-tab="terms" role="tab" aria-selected="true">Terms &amp; Conditions</button>
        <button type="button" class="policy-tab" data-tab="shipping" role="tab" aria-selected="false">Shipping Policy</button>
        <button type="button" class="policy-tab" data-tab="returns" role="tab" aria-selected="false">Returns Policy</button>
        <button type="button" class="policy-tab" data-tab="refunds" role="tab" aria-selected="false">Refund Policy</button>
      </div>

      <!-- Policy Content Panels -->
      <div class="policy-content-body">
        <!-- Panel 1: Terms & Conditions -->
        <div id="policy-panel-terms" class="policy-panel active">
          <h4>Terms &amp; Conditions</h4>
          <p class="policy-intro">By browsing or placing an order on TheToysVirago, you agree to the following straightforward guidelines.</p>
          
          <div class="policy-item">
            <h5>1. Strict 18+ Age Requirement</h5>
            <p>You must be at least 18 years of age to purchase from TheToysVirago or access our collection. By placing an order, you verify under Nigerian law that you are of legal adult age.</p>
          </div>

          <div class="policy-item">
            <h5>2. Discretion &amp; Customer Privacy</h5>
            <p>We treat every client with utmost confidentiality. Your name, delivery address, phone number, and order records are used solely to fulfill your order and confirm payment. We do not sell, rent, or broadcast customer details under any circumstances.</p>
          </div>

          <div class="policy-item">
            <h5>3. Payment &amp; Order Reservation</h5>
            <p>Orders are placed via direct transfer to our verified Moniepoint account or instant online payment. Placed items are temporarily reserved for you for up to 24 hours. If transfer confirmation is not received within this window, the reservation is released so other customers can shop the vault.</p>
          </div>

          <div class="policy-item">
            <h5>4. Product Specifications &amp; Images</h5>
            <p>All items are photographed with care to depict colors and textures accurately. Minor shade variations can happen due to screen calibrations and manufacturing batches, but functional specifications and materials remain strictly as described.</p>
          </div>
        </div>

        <!-- Panel 2: Shipping Policy -->
        <div id="policy-panel-shipping" class="policy-panel">
          <h4>Shipping &amp; Delivery Policy</h4>
          <p class="policy-intro">We take the stress out of adult shopping with rapid dispatch and guaranteed discreet packaging.</p>

          <div class="policy-item">
            <h5>1. 100% Plain, Unmarked Packaging</h5>
            <p>Your package arrives in a thick, completely opaque, tamper-evident courier bag. There are no sex toy mentions, product names, or virago logos visible on the exterior. The courier only sees standard delivery contact details needed to hand you your parcel.</p>
          </div>

          <div class="policy-item">
            <h5>2. Delivery Timeframes</h5>
            <p><strong>Lagos State:</strong> Doorstep delivery on the same day or next business day following payment verification.</p>
            <p><strong>Interstate (Outside Lagos):</strong> 1 to 5 business days depending on transit distance and regional transport schedules.</p>
          </div>

          <div class="policy-item">
            <h5>3. Interstate Delivery Methods</h5>
            <p><strong>Park / Terminal Pickup:</strong> Fixed fee (₦4,000 for Ibadan, ₦5,500 for Northern hubs, ₦4,500 for all other states). You pick up directly from a major transport park or terminal in your city.</p>
            <p><strong>Doorstep Courier:</strong> Direct dispatch to your home or office address through regional express couriers (deposit collected at checkout; balance confirmed via WhatsApp).</p>
          </div>

          <div class="policy-item">
            <h5>4. Color Substitutions</h5>
            <p>If the specific shade you chose is temporarily out of stock when our team packs your order, we may send an alternative shade of the exact same toy so your order is not delayed. If your order requires one specific color only, please let our concierge know on WhatsApp right after placing your order.</p>
          </div>
        </div>

        <!-- Panel 3: Returns Policy -->
        <div id="policy-panel-returns" class="policy-panel">
          <h4>Returns Policy</h4>
          <p class="policy-intro">We want you to be confident in what you receive, while maintaining non-negotiable hygiene standards for intimate products.</p>

          <div class="policy-item">
            <h5>1. 24-Hour Reporting Window</h5>
            <p>If your package arrives damaged in transit or you received an incorrect item, you must lodge a complaint with us within <strong>24 hours of delivery receipt</strong>.</p>
          </div>

          <div class="policy-item">
            <h5>2. Unused &amp; Factory-Sealed Condition</h5>
            <p>Because these are intimate wellness products used on sensitive areas of the body, we can only accept returns for items that are completely unused, unopened, and with all factory seals and hygiene wrapping 100% intact.</p>
          </div>

          <div class="policy-item">
            <h5>3. How to Submit a Return Request</h5>
            <p>Send a direct message to our WhatsApp concierge at <strong>08036514814</strong> with your Order Reference, a short explanation of what went wrong, and clear photos or a short video showing the unopened package and shipping label.</p>
          </div>

          <div class="policy-item">
            <h5>4. Return Inspection</h5>
            <p>Returned parcels are inspected at our hub upon arrival. Items that show signs of opening, broken seals, or missing accessories will not qualify for return or exchange.</p>
          </div>

          <div class="policy-item">
            <h5>5. Return Shipping Costs</h5>
            <p>All return shipping, dispatch, and courier costs are the responsibility of the client. Return delivery fees are non-refundable and must be covered by the customer when sending an approved item back to our hub.</p>
          </div>
        </div>

        <!-- Panel 4: Refund Policy -->
        <div id="policy-panel-refunds" class="policy-panel">
          <h4>Refund Policy</h4>
          <p class="policy-intro">Our refund terms are designed to be fair, direct, and protective of personal hygiene.</p>

          <div class="policy-item">
            <h5>1. No Refunds on Used Items</h5>
            <p>Due to intimate hygiene standards and health safety, <strong>any item that has been unsealed, opened, or used cannot be refunded under any circumstances</strong>. Once the protective seal has been broken, the sale is final.</p>
          </div>

          <div class="policy-item">
            <h5>2. When Refunds Are Issued</h5>
            <p>A full refund for the item amount will be issued if:</p>
            <p>&bull; An item you paid for is out of stock before dispatch and you choose not to wait for restock or switch to an alternative.</p>
            <p>&bull; An unused item with intact factory seal is returned within the 24-hour window and approved following inspection.</p>
          </div>

          <div class="policy-item">
            <h5>3. Refund Payout Speed</h5>
            <p>Approved refunds are credited directly to your designated Nigerian bank account within <strong>24 to 48 business hours</strong> after approval.</p>
          </div>

          <div class="policy-item">
            <h5>4. Delivery &amp; Return Fees</h5>
            <p>Delivery charges are paid directly to third-party couriers and transport stations, and are non-refundable once an order has been dispatched from our vault. Any return shipping or courier costs are also borne by the client.</p>
          </div>
        </div>
      </div>

      <div class="policy-modal-footer">
        <span>Need help with an order?</span>
        <a href="https://wa.me/2348036514814" target="_blank" rel="noopener" class="btn-modal-wa">Chat on WhatsApp</a>
      </div>
    </div>
  </div>

  ${STEALTH_SHIELD_HTML}

  <script>
    (function () {
      var product = ${JSON.stringify({ id, title, price, priceStr, image: primaryImage, sizes, variants: pdpCompactVariants })};

      // 1. Gallery switching
      var mainImg = document.getElementById('main-image');
      var thumbs = Array.prototype.slice.call(document.querySelectorAll('[data-gallery-src]'));
      var dots = Array.prototype.slice.call(document.querySelectorAll('.color-swatch-btn'));
      var optionPills = Array.prototype.slice.call(document.querySelectorAll('.variant-option-pill'));
      var priceVal = document.getElementById('product-price-val');
      var activeColorLabel = document.getElementById('active-color-name');

      function showImage(src) {
        if (!src || !mainImg) return;
        mainImg.src = src;
        thumbs.forEach(function (t) {
          t.classList.toggle('is-active', t.getAttribute('data-gallery-src') === src);
        });
      }

      thumbs.forEach(function (thumb) {
        thumb.addEventListener('click', function () {
          showImage(thumb.getAttribute('data-gallery-src'));
        });
      });

      // Chevron-free swipe on main product image card (img has pointer-events:none to block mobile Save Image)
      var mainImgCard = document.querySelector('.main-img-card');
      var pdpDidSwipeMain = false;
      if (mainImgCard && thumbs.length > 1) {
        var pdpStartX = 0;
        var pdpStartY = 0;
        var pdpTracking = false;
        mainImgCard.addEventListener('touchstart', function (e) {
          if (!e.touches || e.touches.length !== 1) return;
          if (e.target && e.target.closest && e.target.closest('button')) return;
          pdpStartX = e.touches[0].clientX;
          pdpStartY = e.touches[0].clientY;
          pdpTracking = true;
          pdpDidSwipeMain = false;
        }, { passive: true });
        mainImgCard.addEventListener('touchend', function (e) {
          if (!pdpTracking || !e.changedTouches || !e.changedTouches.length) return;
          pdpTracking = false;
          var dx = e.changedTouches[0].clientX - pdpStartX;
          var dy = e.changedTouches[0].clientY - pdpStartY;
          if (Math.abs(dx) >= 36 && Math.abs(dx) > Math.abs(dy) * 1.15) {
            pdpDidSwipeMain = true;
            var srcs = thumbs.map(function (t) { return t.getAttribute('data-gallery-src'); }).filter(Boolean);
            var curRaw = mainImg ? (mainImg.getAttribute('src') || mainImg.src || '') : '';
            var curIdx = srcs.indexOf(curRaw);
            if (curIdx < 0) curIdx = 0;
            var nextIdx = (curIdx + (dx < 0 ? 1 : -1) + srcs.length) % srcs.length;
            showImage(srcs[nextIdx]);
          }
        }, { passive: true });
      }

      dots.forEach(function (dot) {
        dot.addEventListener('click', function () {
          dots.forEach(function (d) { d.classList.remove('is-active'); });
          dot.classList.add('is-active');
          var colorName = dot.getAttribute('data-color') || '';
          if (activeColorLabel) activeColorLabel.textContent = colorName;
          var img = dot.getAttribute('data-img');
          if (img) showImage(img);
        });
      });

      optionPills.forEach(function (pill) {
        pill.addEventListener('click', function () {
          optionPills.forEach(function (p) { p.classList.remove('is-active'); });
          pill.classList.add('is-active');
          var priceStr = pill.getAttribute('data-pricestr');
          if (priceStr && priceVal) {
            priceVal.textContent = priceStr;
          }
          var img = pill.getAttribute('data-img');
          if (img) showImage(img);
        });
      });

      var sizePills = Array.prototype.slice.call(document.querySelectorAll('.size-static-pill'));
      var primaryBtn = document.getElementById('btn-order-primary');
      var primaryBtnText = document.getElementById('btn-primary-text');

      sizePills.forEach(function (pill) {
        pill.addEventListener('click', function () {
          sizePills.forEach(function (p) {
            p.classList.remove('is-active');
            p.setAttribute('aria-pressed', 'false');
          });
          pill.classList.add('is-active');
          pill.setAttribute('aria-pressed', 'true');
        });
      });

      var restockBtn = document.getElementById('btn-pdp-restock');
      if (restockBtn) {
        restockBtn.addEventListener('click', function () {
          var nameEl = document.getElementById('pdp-restock-name');
          var emailEl = document.getElementById('pdp-restock-email');
          var rowEl = document.getElementById('pdp-restock-row');
          var msgEl = document.getElementById('pdp-restock-msg');
          var nameVal = nameEl ? nameEl.value.trim() : '';
          var emailVal = emailEl ? emailEl.value.trim().toLowerCase() : '';
          if (!nameVal) {
            if (msgEl) { msgEl.textContent = 'Please enter your name.'; msgEl.style.color = '#9f1239'; msgEl.style.display = 'block'; }
            return;
          }
          if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(emailVal)) {
            if (msgEl) { msgEl.textContent = 'Please enter a valid email address.'; msgEl.style.color = '#9f1239'; msgEl.style.display = 'block'; }
            return;
          }
          restockBtn.disabled = true;
          restockBtn.textContent = 'Saving...';
          var sbUrl = 'https://icopgheozdrauqevcbat.supabase.co';
          var sbKey = 'sb_publishable_859wsyvaLXUwaQlU3IuqsQ_x2yv3epp';
          var dupUrl = sbUrl + '/rest/v1/restock_requests?select=id&product_id=eq.' + encodeURIComponent(${JSON.stringify(id)}) + '&email=ilike.' + encodeURIComponent(emailVal) + '&notified=eq.false&limit=1';
          fetch(dupUrl, {
            headers: { 'apikey': sbKey, 'Authorization': 'Bearer ' + sbKey }
          }).then(function (r) {
            return r.ok ? r.json() : [];
          }).then(function (dupRows) {
            if (Array.isArray(dupRows) && dupRows.length > 0) {
              var dupErr = new Error("You're already on the list for this piece. We'll email you as soon as it's back.");
              dupErr.isDuplicate = true;
              throw dupErr;
            }
            var encodedTitle = ${JSON.stringify(title)} + ' [for ' + nameVal + ']';
            return fetch(sbUrl + '/rest/v1/restock_requests', {
              method: 'POST',
              headers: { 'apikey': sbKey, 'Authorization': 'Bearer ' + sbKey, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
              body: JSON.stringify({ product_id: ${JSON.stringify(id)}, product_title: encodedTitle, email: emailVal, notified: false })
            });
          }).then(function (r) {
            if (!r.ok) throw new Error('Request failed');
            var titleEl = document.querySelector('#pdp-restock-wrap .pdp-restock-title');
            if (titleEl) titleEl.style.display = 'none';
            if (rowEl) rowEl.style.display = 'none';
            if (msgEl) { msgEl.style.color = '#0f766e'; msgEl.textContent = "We'll email you the moment it's back."; msgEl.style.display = 'block'; }
          }).catch(function (err) {
            restockBtn.disabled = false;
            restockBtn.textContent = 'Notify Me';
            if (msgEl) {
              msgEl.style.color = '#9f1239';
              msgEl.textContent = (err && err.isDuplicate) ? err.message : 'Could not save right now. Please try again.';
              msgEl.style.display = 'block';
            }
          });
        });
      }

      if (primaryBtn) {
        primaryBtn.addEventListener('click', function () {
          var activeSizePill = null;
          var activeOption = null;
          var activeDot = null;
          var i;

          for (i = 0; i < sizePills.length; i += 1) {
            if (sizePills[i].classList.contains('is-active')) {
              activeSizePill = sizePills[i];
              break;
            }
          }
          for (i = 0; i < optionPills.length; i += 1) {
            if (optionPills[i].classList.contains('is-active')) {
              activeOption = optionPills[i];
              break;
            }
          }
          for (i = 0; i < dots.length; i += 1) {
            if (dots[i].classList.contains('is-active')) {
              activeDot = dots[i];
              break;
            }
          }

          var baseId = primaryBtn.getAttribute('data-id') || primaryBtn.getAttribute('data-base-id') || '';
          var baseTitle = primaryBtn.getAttribute('data-title') || '';
          var category = primaryBtn.getAttribute('data-category') || '';
          var defaultPrice = parseFloat(primaryBtn.getAttribute('data-price')) || 0;
          var defaultImg = primaryBtn.getAttribute('data-img') || '';
          var size = activeSizePill ? (activeSizePill.getAttribute('data-size') || activeSizePill.textContent.trim()) : '';
          var color = activeDot ? (activeDot.getAttribute('data-color') || '') : (activeColorLabel ? activeColorLabel.textContent.trim() : '');
          var finishParts = [];

          if (size) finishParts.push(size);
          var variantName = activeOption ? (activeOption.getAttribute('data-name') || '') : '';
          if (variantName && finishParts.indexOf(variantName) === -1) finishParts.push(variantName);
          if (color && finishParts.indexOf(color) === -1) finishParts.push(color);

          var finish = finishParts.join(' · ');
          var price = defaultPrice;
          if (activeOption && activeOption.getAttribute('data-price')) {
            price = parseFloat(activeOption.getAttribute('data-price')) || defaultPrice;
          }
          var img = defaultImg;
          if (activeOption && activeOption.getAttribute('data-img')) {
            img = activeOption.getAttribute('data-img');
          } else if (activeDot && activeDot.getAttribute('data-img')) {
            img = activeDot.getAttribute('data-img');
          }

          var cartId = finish ? baseId + '__' + finish.replace(/\\s+/g, '_') : baseId;
          var itemTitle = finish ? baseTitle + ' (' + finish + ')' : baseTitle;
          var cartData = [];
          try {
            var parsedCart = JSON.parse(localStorage.getItem('rouge_noir_cart') || '[]');
            if (Array.isArray(parsedCart)) cartData = parsedCart;
          } catch (err) {}

          var found = false;
          for (i = 0; i < cartData.length; i += 1) {
            if ((cartData[i].cartId || cartData[i].id) === cartId) {
              cartData[i].qty = (cartData[i].qty || 1) + 1;
              found = true;
              break;
            }
          }
          if (!found) {
            cartData.push({
              id: cartId,
              cartId: cartId,
              baseId: baseId,
              title: itemTitle,
              price: price,
              img: img,
              finish: finish,
              size: size,
              color: color,
              category: category,
              qty: 1
            });
          }

          try {
            localStorage.setItem('rouge_noir_cart', JSON.stringify(cartData));
            renderCartDrawer();
            openCartDrawer();
          } catch (err) {}

          if (primaryBtnText) {
            primaryBtnText.textContent = 'Added';
            setTimeout(function () { primaryBtnText.textContent = 'Add to Bag'; }, 1600);
          }
        });
      }

      // 2. Top Nav Mobile Menu Toggle
      var menuBtn = document.getElementById('btn-mobile-menu');
      var dropdown = document.getElementById('nav-dropdown');
      if (menuBtn && dropdown) {
        menuBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          var isHidden = dropdown.hasAttribute('hidden') || dropdown.style.display === 'none';
          if (isHidden) {
            dropdown.removeAttribute('hidden');
            dropdown.style.display = 'flex';
          } else {
            dropdown.setAttribute('hidden', '');
            dropdown.style.display = 'none';
          }
        });
        document.addEventListener('click', function (e) {
          if (!dropdown.contains(e.target) && !menuBtn.contains(e.target)) {
            dropdown.setAttribute('hidden', '');
            dropdown.style.display = 'none';
          }
        });
      }

      var stealthShield = document.getElementById('stealth-shield');
      var originalTitle = document.title;
      var stealthDisguises = [
        { id: 'stealth-view-excel', title: 'Q4_Enterprise_Logistics_Inventory_Audit_Consolidated.xlsx - Excel' },
        { id: 'stealth-view-google', title: 'best inverter battery lagos 2026 - Google Search' },
        { id: 'stealth-view-wikipedia', title: 'Plate tectonics - Wikipedia' },
        { id: 'stealth-view-news', title: 'CBN Issues Updated Liquidity Risk Guidelines - BusinessDay' },
        { id: 'stealth-view-recipe', title: 'Authentic Smoky Party Jollof Rice Recipe - 9jaFoodie' }
      ];
      var currentStealthIndex = 0;
      var isStealthActive = false;
      var hiddenBodyChildren = [];

      function applyStealthDisguise(index) {
        currentStealthIndex = (index + stealthDisguises.length) % stealthDisguises.length;
        var activeDisguise = stealthDisguises[currentStealthIndex];
        stealthDisguises.forEach(function (disguise, i) {
          var el = document.getElementById(disguise.id);
          if (!el) return;
          el.style.display = i === currentStealthIndex
            ? (disguise.id === 'stealth-view-excel' ? 'flex' : 'block')
            : 'none';
        });
        document.title = activeDisguise.title;
      }

      function shuffleStealthDisguise() {
        applyStealthDisguise(currentStealthIndex + 1);
      }

      function activateStealth() {
        isStealthActive = true;
        var randomIndex = Math.floor(Math.random() * stealthDisguises.length);
        if (randomIndex === currentStealthIndex && stealthDisguises.length > 1) {
          randomIndex = (randomIndex + 1) % stealthDisguises.length;
        }
        applyStealthDisguise(randomIndex);
        hiddenBodyChildren = [];
        Array.prototype.forEach.call(document.body.children, function (child) {
          if (child === stealthShield) return;
          hiddenBodyChildren.push({ el: child, display: child.style.display });
          child.style.display = 'none';
        });
        if (stealthShield) {
          stealthShield.removeAttribute('hidden');
          stealthShield.style.display = 'block';
        }
      }

      function deactivateStealth() {
        isStealthActive = false;
        hiddenBodyChildren.forEach(function (item) {
          item.el.style.display = item.display;
        });
        hiddenBodyChildren = [];
        if (stealthShield) {
          stealthShield.setAttribute('hidden', '');
          stealthShield.style.display = 'none';
        }
        document.title = originalTitle;
      }

      function toggleStealth() {
        if (isStealthActive) deactivateStealth();
        else activateStealth();
      }

      var stealthTriggers = ['stealth-btn-top', 'btn-stealth-nav', 'floating-stealth-btn', 'footer-stealth-trigger'];
      stealthTriggers.forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('click', function (e) {
          e.preventDefault();
          toggleStealth();
        });
      });

      var exitStealthBtn = document.getElementById('btn-exit-stealth');
      if (exitStealthBtn) exitStealthBtn.addEventListener('click', deactivateStealth);
      var shuffleStealthBtn = document.getElementById('btn-stealth-shuffle');
      if (shuffleStealthBtn) shuffleStealthBtn.addEventListener('click', shuffleStealthDisguise);

      var lastTap = 0;
      document.addEventListener('touchend', function (e) {
        var currentTime = new Date().getTime();
        var tapLength = currentTime - lastTap;
        if (tapLength < 300 && tapLength > 0) {
          var isInteractive = e.target.closest && e.target.closest('button, a, input, [role="button"], label, .color-dot, .size-pill, #cart-undo-bar, .cart-undo-bar, .main-img-card, #pdp-lightbox, .pdp-lightbox-shield, .pdp-lightbox-stage');
          if (!isInteractive) {
            e.preventDefault();
            toggleStealth();
          }
        }
        lastTap = currentTime;
      });

      // 4. Cart badge count from localStorage
      var cartDrawerOverlay = document.getElementById('cart-drawer-overlay');
      var drawerItemsList = document.getElementById('drawer-items');
      var drawerItemsCount = document.getElementById('drawer-items-count');
      var drawerFooter = document.getElementById('drawer-footer');
      var cartSubtotal = document.getElementById('cart-subtotal');
      var cartTotal = document.getElementById('cart-total');
      var cartTotalPeek = document.getElementById('cart-total-peek');
      var cartDiscountRow = document.getElementById('cart-discount-row');
      var cartDiscount = document.getElementById('cart-discount');
      var cartShipping = document.getElementById('cart-shipping');
      var btnCloseCart = document.getElementById('btn-close-cart');
      var btnCartNav = document.getElementById('btn-cart-nav');
      var btnToggleCartDetails = document.getElementById('btn-toggle-cart-details');
      var cartCollapsibleDetails = document.getElementById('cart-collapsible-details');
      var btnToggleGiftNote = document.getElementById('btn-toggle-gift-note');
      var giftNoteInputWrap = document.getElementById('cart-gift-note-input-wrap');
      var giftNoteToggleTxt = document.getElementById('gift-note-toggle-txt');
      var giftNoteText = document.getElementById('cart-gift-note-text');
      var giftNoteChars = document.getElementById('gift-note-chars');
      var btnCheckout = document.getElementById('btn-checkout');
      var cartItems = [];
      var savedScrollY = 0;
      var isScrollLocked = false;

      function escapeCartHtml(value) {
        return String(value == null ? '' : value)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function readStoredCart() {
        try {
          var parsed = JSON.parse(localStorage.getItem('rouge_noir_cart') || '[]');
          return Array.isArray(parsed) ? parsed : [];
        } catch (err) {
          return [];
        }
      }

      function writeStoredCart(items) {
        try {
          localStorage.setItem('rouge_noir_cart', JSON.stringify(items));
        } catch (err) {}
      }

      function cartMoney(value) {
        return '₦' + Number(value || 0).toLocaleString();
      }

      function cartItemKey(item) {
        return item.cartId || item.id;
      }

      var PDP_EMPTY_CART_BESTSELLERS = [
        { id: 'sceptre-wand', cartId: 'sceptre-wand__Black', baseId: 'sceptre-wand', title: 'The Mini Wand (Black)', displayTitle: 'The Mini Wand', subtitle: 'Deep rumble · Discreet size', price: 15000, img: '/assets/product-wand.webp', finish: 'Black', category: 'toys' },
        { id: 'rose-blossom', cartId: 'rose-blossom__Red', baseId: 'rose-blossom', title: 'The Rose Sucker (Red)', displayTitle: 'The Rose Sucker', subtitle: 'Air-pulse bestseller', price: 20000, img: '/assets/product-rose.webp', finish: 'Red', category: 'toys' },
        { id: 'kailin-water-lube', cartId: 'kailin-water-lube__200ml', baseId: 'kailin-water-lube', title: 'Pure Water-Based Lube (200ml)', displayTitle: 'Pure Water-Based Lube', subtitle: 'Silicone-safe · 200ml', price: 10000, img: '/assets/category-lube.webp', finish: '200ml', category: 'lubes' }
      ];

      function pdpRenderEmptyPicksHtml() {
        return '<div class="empty-cart-picks" aria-label="Popular bestsellers">' +
          '<div class="empty-cart-picks-title">Popular right now</div>' +
          '<div class="empty-cart-picks-list">' +
          PDP_EMPTY_CART_BESTSELLERS.map(function (it, idx) {
            return '<div class="empty-cart-pick-row">' +
              '<img src="' + escapeCartHtml(it.img) + '" alt="' + escapeCartHtml(it.displayTitle) + '" class="empty-cart-pick-img" loading="lazy" />' +
              '<div class="empty-cart-pick-info">' +
                '<div class="empty-cart-pick-name">' + escapeCartHtml(it.displayTitle) + '</div>' +
                '<div class="empty-cart-pick-meta">' + cartMoney(it.price) + ' · ' + escapeCartHtml(it.subtitle) + '</div>' +
              '</div>' +
              '<button type="button" class="btn btn-black empty-cart-pick-btn" data-empty-pick-idx="' + idx + '" style="border-radius: 8px !important;">+ Add</button>' +
            '</div>';
          }).join('') +
          '</div>' +
        '</div>';
      }

      function pdpNormalizeBaseId(item) {
        if (!item) return '';
        if (item.baseId) return String(item.baseId).trim();
        var raw = String(item.cartId || item.id || '').trim();
        var sep = raw.indexOf('__');
        return sep > 0 ? raw.slice(0, sep) : raw;
      }

      function pdpIsUniversalSize(label) {
        return /^(one\\s*size|free\\s*size|os|osfa)$/i.test(String(label || '').trim());
      }

      function pdpLooksLikePureColor(name) {
        var n = String(name || '').trim().toLowerCase();
        if (!n) return false;
        if (/\\(.*\\)|\\bpack\\b|\\bpiece\\b|\\bsize\\b|\\bml\\b|\\binch|"/i.test(n)) return false;
        return /^(black|white|red|pink|purple|rose|hot pink|deep pink|baby pink|blush|blue|navy|teal|green|emerald|gold|silver|nude|beige|brown|caramel|tan|chocolate|wine|burgundy|maroon|lilac|lavender|peach|coral|orange|yellow|grey|gray|clear|transparent|leopard|multicolor|multi)$/i.test(n);
      }

      var pdpCatalogCacheMap = {};
      var pdpCatalogRequested = false;
      function ensurePdpCatalogCache() {
        if (pdpCatalogRequested) return;
        pdpCatalogRequested = true;
        try {
          var customLocal = JSON.parse(localStorage.getItem('ttv_custom_products') || '[]');
          if (Array.isArray(customLocal)) {
            customLocal.forEach(function (cp) { if (cp && cp.id) pdpCatalogCacheMap[cp.id] = cp; });
          }
        } catch (e) {}
        if (typeof fetch === 'function') {
          fetch('/base-catalog-data.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
            if (!data) return;
            var list = Array.isArray(data) ? data : Object.keys(data).map(function (k) { return Object.assign({ id: k }, data[k]); });
            list.forEach(function (p) { if (p && p.id && !pdpCatalogCacheMap[p.id]) pdpCatalogCacheMap[p.id] = p; });
            if (cartDrawerOverlay && !cartDrawerOverlay.hasAttribute('hidden')) renderCartDrawer();
          }).catch(function () {});
        }
      }

      function getPdpCartVariantOptions(item) {
        if (!item) return null;
        var baseId = pdpNormalizeBaseId(item);
        if (!baseId) return null;
        var prod = (product && product.id === baseId) ? product : (pdpCatalogCacheMap[baseId] || null);
        var rawOptions = [];
        var isSize = false;

        if (prod && Array.isArray(prod.sizes) && prod.sizes.length > 1) {
          var cleanSizes = prod.sizes.map(function (s) { return String(s || '').trim(); }).filter(function (s) { return s && !pdpIsUniversalSize(s); });
          if (cleanSizes.length > 1) {
            isSize = true;
            rawOptions = cleanSizes.map(function (s) { return { label: s, price: Number(prod.price) || Number(item.price) || 0, img: prod.image || prod.img || item.img || '' }; });
          }
        }

        if (!rawOptions.length && prod && Array.isArray(prod.variants) && prod.variants.length > 1) {
          var nonColor = prod.variants.filter(function (v) {
            if (!v || !v.name) return false;
            var nm = String(v.name).trim();
            if (!nm || pdpIsUniversalSize(nm) || pdpLooksLikePureColor(nm)) return false;
            return true;
          });
          if (nonColor.length > 1) {
            isSize = nonColor.every(function (v) { return /^(xs|s|m|l|xl|xxl|2xl|3xl|size\\s+)/i.test(String(v.name).trim()); });
            rawOptions = nonColor.map(function (v) {
              return { label: String(v.name).trim(), price: Number(v.price) > 0 ? Number(v.price) : (Number(prod.price) || Number(item.price) || 0), img: v.img || prod.image || prod.img || item.img || '' };
            });
          }
        }

        if (!rawOptions.length) {
          var cat = String(item.category || '').toLowerCase();
          var curSz = String(item.size || '').trim();
          var curFn = String(item.finish || '').trim();
          if (cat === 'lingerie' && (/^(xs|s|m|l|xl|xxl)$/i.test(curSz) || /^size\\s+(xs|s|m|l|xl|xxl)$/i.test(curFn))) {
            isSize = true;
            rawOptions = ['S', 'M', 'L', 'XL'].map(function (s) { return { label: s, price: Number(item.price) || 0, img: item.img || '' }; });
          } else if (baseId === 'sculpted-dildo') {
            rawOptions = [
              { label: '6"', price: 15000, img: item.img || '' },
              { label: '7"', price: 18000, img: item.img || '' },
              { label: '8"', price: 22000, img: item.img || '' }
            ];
          }
        }

        if (rawOptions.length < 2) return null;

        var curSizeClean = String(item.size || '').replace(/^size\\s+/i, '').trim().toLowerCase();
        var curFinishClean = String(item.finish || '').replace(/^size\\s+/i, '').replace(/\\s+variant$/i, '').trim().toLowerCase();
        var curTitleMatch = String(item.title || '').match(/\\(([^)]+)\\)\\s*$/);
        var curParenClean = curTitleMatch ? curTitleMatch[1].replace(/^size\\s+/i, '').replace(/\\s+variant$/i, '').trim().toLowerCase() : '';

        var activeLabel = '';
        for (var i = 0; i < rawOptions.length; i += 1) {
          var optLow = rawOptions[i].label.replace(/^size\\s+/i, '').trim().toLowerCase();
          if ((curSizeClean && optLow === curSizeClean) || (curFinishClean && optLow === curFinishClean) || (curParenClean && optLow === curParenClean)) {
            activeLabel = rawOptions[i].label;
            break;
          }
        }
        return { isSize: isSize, activeLabel: activeLabel, options: rawOptions };
      }

      function collapseNavDropdown() {
        var navDrop = document.getElementById('nav-dropdown');
        if (navDrop) {
          navDrop.setAttribute('hidden', '');
          navDrop.hidden = true;
          navDrop.style.display = 'none';
        }
      }

      function updateBodyScrollLock() {
        var modalOverlays = document.querySelectorAll('.modal-overlay, .drawer-overlay');
        var isAnyModalOpen = document.body.classList.contains('cart-open') || document.documentElement.classList.contains('cart-open');
        modalOverlays.forEach(function (el) {
          if (!el.hasAttribute('hidden') && el.style.display !== 'none' && window.getComputedStyle(el).display !== 'none') {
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
        } else if (isScrollLocked) {
          isScrollLocked = false;
          document.documentElement.classList.remove('modal-open');
          document.body.classList.remove('modal-open');
          window.scrollTo(0, savedScrollY);
        }
      }

      function renderCartDrawer() {
        cartItems = readStoredCart();
        var totalItems = 0;
        cartItems.forEach(function (item) { totalItems += Number(item.qty || 1); });

        document.querySelectorAll('#mobile-cart-badge').forEach(function (el) {
          el.textContent = totalItems;
        });
        document.querySelectorAll('#mobile-cart-badge').forEach(function (el) {
          el.style.display = totalItems > 0 ? 'inline-flex' : 'none';
        });
        if (drawerItemsCount) drawerItemsCount.textContent = '(' + totalItems + ' item' + (totalItems === 1 ? '' : 's') + ')';
        if (!drawerItemsList) return;

        if (!cartItems.length) {
          if (drawerFooter) drawerFooter.style.display = 'none';
          var upsellEmpty = document.getElementById('cart-lube-upsell');
          if (upsellEmpty) { upsellEmpty.hidden = true; upsellEmpty.style.display = 'none'; }
          try { sessionStorage.removeItem('ttv_cart_upsell_dismissed'); } catch (e) {}
          drawerItemsList.innerHTML = '<div class="empty-cart-state">' +
            '<div class="empty-glow-orbit">' +
              '<div class="empty-icon-halo">' +
                '<svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">' +
                  '<path d="M7 12C5.2 15 5.2 21 7 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.4" />' +
                  '<path d="M10 9C7.8 13 7.8 23 10 27" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.85" />' +
                  '<path d="M26 9C28.2 13 28.2 23 26 27" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.85" />' +
                  '<path d="M29 12C30.8 15 30.8 21 29 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.4" />' +
                  '<path d="M18 4.5C15.5 4.5 13.5 6.8 13.5 10V23C13.5 26.5 15.5 29.5 18 29.5C20.5 29.5 22.5 26.5 22.5 23V10C22.5 6.8 20.5 4.5 18 4.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />' +
                  '<path d="M14.5 11C16.5 9.5 19.5 9.5 21.5 11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.6" />' +
                  '<circle cx="18" cy="19.5" r="1.8" fill="currentColor" />' +
                  '<line x1="15.5" y1="25.5" x2="20.5" y2="25.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.6" />' +
                '</svg>' +
              '</div>' +
            '</div>' +
            '<h3 class="empty-state-title">Nothing to buzz about.</h3>' +
            '<p class="empty-state-sub">Let\\'s give your bag some good vibrations.</p>' +
            '<a href="/products.html" class="btn btn-black btn-lg empty-shop-cta" onclick="window.closeCartDrawer();">' +
              '<span>Find Your Buzz &rarr;</span>' +
            '</a>' +
            pdpRenderEmptyPicksHtml() +
          '</div>';
          return;
        }

        if (drawerFooter) drawerFooter.style.display = 'block';
        drawerItemsList.innerHTML = cartItems.map(function (item) {
          var key = escapeCartHtml(cartItemKey(item));
          var varInfo = getPdpCartVariantOptions(item);
          var variantHtml = '';
          if (varInfo && varInfo.options.length > 1) {
            variantHtml = '<div class="cart-item-variant-switcher" role="group" aria-label="' + (varInfo.isSize ? 'Change size' : 'Change option') + '">' +
              varInfo.options.map(function (opt, oIdx) {
                var isAct = opt.label === varInfo.activeLabel;
                return '<button type="button" class="cart-variant-chip' + (isAct ? ' is-active' : '') + '" data-cart-action="switch-variant" data-cart-id="' + key + '" data-variant-idx="' + oIdx + '" aria-pressed="' + String(isAct) + '">' + escapeCartHtml(opt.label) + '</button>';
              }).join('') +
            '</div>';
          }
          return '<div class="cart-item">' +
            '<img src="' + escapeCartHtml(item.img || '') + '" alt="' + escapeCartHtml(item.title || '') + '" class="cart-item-img" />' +
            '<div class="cart-item-details">' +
              '<h4 class="cart-item-name">' + escapeCartHtml(item.title || '') + '</h4>' +
              '<div class="cart-item-meta-row">' +
                '<div class="cart-item-price">' + cartMoney(Number(item.price || 0) * Number(item.qty || 1)) + '</div>' +
                variantHtml +
              '</div>' +
              '<div class="cart-item-ctrls">' +
                '<div class="qty-stepper">' +
                  '<button type="button" class="qty-btn" data-cart-action="dec" data-cart-id="' + key + '" aria-label="Decrease quantity">-</button>' +
                  '<span class="qty-val">' + Number(item.qty || 1) + '</span>' +
                  '<button type="button" class="qty-btn" data-cart-action="inc" data-cart-id="' + key + '" aria-label="Increase quantity">+</button>' +
                '</div>' +
                '<button type="button" class="btn-remove-item" data-cart-action="remove" data-cart-id="' + key + '">Remove</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        }).join('');

        var rawSubtotal = cartItems.reduce(function (sum, item) { return sum + Number(item.price || 0) * Number(item.qty || 1); }, 0);
        if (cartSubtotal) cartSubtotal.textContent = cartMoney(rawSubtotal);
        if (cartDiscountRow) cartDiscountRow.hidden = true;
        if (cartDiscount) cartDiscount.textContent = '-₦0';
        if (cartTotal) cartTotal.textContent = cartMoney(rawSubtotal);
        if (cartTotalPeek) cartTotalPeek.textContent = cartMoney(rawSubtotal);
        if (cartShipping) cartShipping.textContent = 'Calculated at checkout';

        var upsellBox = document.getElementById('cart-lube-upsell');
        if (upsellBox) {
          var hay = function (it) { return ((it.category || '') + ' ' + (it.baseId || it.id || '') + ' ' + (it.title || '')).toLowerCase(); };
          var isDouche = function (it) { var h = hay(it); return String(it.baseId || it.id || '').toLowerCase() === 'hygiene-anal-douche' || /douche/i.test(h); };
          var isLube = function (it) { return !isDouche(it) && /(lube|lubricant|glide|kailin|massage oil|wellness)/i.test(hay(it)); };
          var isGame = function (it) { return String(it.category || '').toLowerCase() === 'games' || /(sexual-position-cards|naughty-wooden-blocks|position cards|sex jenga|card game|wooden blocks)/i.test(hay(it)); };
          var isStandaloneStrap = function (it) {
            var pid = String(it.baseId || it.id || '').toLowerCase();
            var h = pid + ' ' + String(it.title || '').toLowerCase();
            if (pid === 'strap-on-vegan-harness' || pid === 'strap-on-harness-briefs') return true;
            if (/(kit|combo|dildo|shaft|vibrating|bed|shibari|bondage|hemp|restraint)/i.test(h)) return false;
            return /(strap[\\s-]?on|harness[\\s-]?briefs|o-ring\\s*harness)/i.test(h);
          };
          var isDildo = function (it) {
            var pid = String(it.baseId || it.id || '').toLowerCase();
            if (pid === 'strap-on-dildo-kit') return false;
            return /(dildo|shaft|sculpted-dildo|spiral-swirl|thrusting-dildo|expansion-remote|neon-pink-remote|fantasy-tentacle|dual-prong)/i.test(pid + ' ' + String(it.title || '').toLowerCase());
          };
          var isPlug = function (it) {
            var pid = String(it.baseId || it.id || '').toLowerCase();
            if (isDouche(it)) return false;
            if (pid === 'non-vibrating-plugs' || pid === 'fluffy-bunny-tail-plugs') return true;
            return /\\b(plug|plugs|anal plug|butt plug|tail plug)\\b/i.test(pid + ' ' + String(it.title || '').toLowerCase());
          };
          var isToy = function (it) {
            return !isLube(it) && !isDouche(it) && !isGame(it) && /(toys|bdsm|rose|wand|vibe|vibrator|dildo|shaft|plug|rabbit|bullet|egg|cuff|bondage|ring|siren|sucker|strap|harness|stroker|doll|gag|paddle|whip|flogger|nipple)/i.test(hay(it));
          };
          var isLingerie = function (it) {
            if (isToy(it) || isLube(it) || isGame(it) || isDouche(it)) return false;
            var c = String(it.category || '').trim().toLowerCase();
            if (c === 'lingerie') return true;
            if (c && c !== 'lingerie') return false;
            return /(lingerie|corset|chemise|teddy|bodystocking|slip|gown|romper|babydoll|bodysuit|stockings|pasties|co-ord|coord|bralette|bikini)/i.test(hay(it));
          };
          var hasId = function (bid) { return cartItems.some(function (it) { var r = String(it.baseId || it.id || '').toLowerCase(); return r === bid || r.indexOf(bid + '__') === 0; }); };

          var LUBE_IT = { id: 'kailin-water-lube__200ml', cartId: 'kailin-water-lube__200ml', baseId: 'kailin-water-lube', title: 'Pure Water-Based Lube (200ml)', displayTitle: 'Pure Water-Based Lube', subtitle: 'Silicone-safe 200ml', price: 10000, img: '/assets/category-lube.webp', finish: '200ml', category: 'lubes' };
          var DOUCHE_IT = { id: 'hygiene-anal-douche', cartId: 'hygiene-anal-douche', baseId: 'hygiene-anal-douche', title: 'Silicone Douche Bulb', displayTitle: 'Silicone Douche Bulb', subtitle: 'Gentle cleansing bulb · Abuja', price: 12000, img: '/assets/IMG_3538.webp', finish: '', category: 'lubes' };
          var WAND_IT = { id: 'sceptre-wand__Black', cartId: 'sceptre-wand__Black', baseId: 'sceptre-wand', title: 'The Mini Wand (Black)', displayTitle: 'The Mini Wand', subtitle: 'Discreet deep rumble', price: 15000, img: '/assets/product-wand.webp', finish: 'Black', category: 'toys' };
          var BDSM_IT = { id: 'bdsm-kit-essentials', cartId: 'bdsm-kit-essentials', baseId: 'bdsm-kit-essentials', title: 'Bondage Essentials Kit', displayTitle: 'Bondage Essentials Kit', subtitle: '10-piece satin & cuffs', price: 22000, img: '/assets/10pc-bdsm-1.webp', finish: '', category: 'bdsm' };
          var DILDO_LIST = [
            { id: 'sculpted-dildo__6"', cartId: 'sculpted-dildo__6"', baseId: 'sculpted-dildo', title: 'The Contour Shaft (6")', displayTitle: 'The Contour Shaft (6")', subtitle: 'Flared base · Fits O-ring harnesses', price: 15000, img: '/assets/dildo-trio.webp', finish: '6"', category: 'toys' },
            { id: 'spiral-swirl-dildo__Black', cartId: 'spiral-swirl-dildo__Black', baseId: 'spiral-swirl-dildo', title: 'Spiral Swirl Shaft (Black)', displayTitle: 'Spiral Swirl Shaft', subtitle: 'Textured swirl · Suction base', price: 24000, img: '/assets/IMG_3943.webp', finish: 'Black', category: 'toys' },
            { id: 'thrusting-dildo__Black', cartId: 'thrusting-dildo__Black', baseId: 'thrusting-dildo', title: 'Kinetic Thrusting Shaft (Black)', displayTitle: 'Kinetic Thrusting Shaft', subtitle: 'Motorized thrusting · Suction base', price: 45000, img: '/assets/thrusting-dildo-duo.webp', finish: 'Black', category: 'toys' }
          ];

          var hasLube = cartItems.some(isLube);
          var hasDouche = cartItems.some(isDouche);
          var hasStrap = cartItems.some(isStandaloneStrap);
          var hasPlug = cartItems.some(isPlug);
          var hasToy = cartItems.some(isToy);
          var hasGame = cartItems.some(isGame);
          var hasLingerie = cartItems.some(isLingerie);

          var rec = null;
          if (hasStrap || hasPlug || hasToy || hasGame || hasLingerie) {
            var seenIds = {};
            var items = [];
            var pushItem = function (it) {
              if (!it || !it.baseId || seenIds[it.baseId] || hasId(it.baseId)) return;
              if (it.baseId === 'kailin-water-lube' && hasLube) return;
              if (it.baseId === 'hygiene-anal-douche' && hasDouche) return;
              seenIds[it.baseId] = true;
              items.push(it);
            };
            if (hasStrap) { DILDO_LIST.forEach(pushItem); pushItem(LUBE_IT); }
            if (hasPlug) { pushItem(Object.assign({}, LUBE_IT, { subtitle: 'Essential silicone-safe glide' })); pushItem(DOUCHE_IT); }
            if (hasGame) { pushItem(WAND_IT); pushItem(LUBE_IT); }
            if (hasLingerie) { pushItem(WAND_IT); pushItem(BDSM_IT); }
            if (hasToy) { pushItem(LUBE_IT); }

            if (items.length) {
              var hasSugDildo = items.some(function (it) { return DILDO_LIST.some(function (d) { return d.baseId === it.baseId; }); });
              var onlyDildos = items.every(function (it) { return DILDO_LIST.some(function (d) { return d.baseId === it.baseId; }); });
              var hasSugAnal = items.some(function (it) { return it.baseId === 'hygiene-anal-douche'; }) || (hasPlug && items.some(function (it) { return it.baseId === 'kailin-water-lube'; }));
              var hasSugLingerie = hasLingerie && items.some(function (it) { return it.baseId === 'sceptre-wand' || it.baseId === 'bdsm-kit-essentials'; });
              var hasSugGame = hasGame && items.some(function (it) { return it.baseId === 'sceptre-wand' || it.baseId === 'kailin-water-lube'; });
              var isPureLingerie = hasLingerie && !hasToy && !hasGame && !hasStrap && !hasPlug;

              if (hasStrap && hasSugDildo) {
                rec = { groupId: 'strap-dildos', kicker: 'Complete Your Strap-On', summaryTitle: onlyDildos ? 'Compatible dildos' : 'Complete your setup', browseHref: '/products.html?type=dildo', browseLabel: 'Browse all dildos', collapsible: items.length > 1, items: items };
              } else if (hasPlug && hasSugAnal) {
                rec = { groupId: 'anal-care', kicker: 'Anal Care', summaryTitle: items.length > 1 ? 'Pairs well with this' : 'Pair with ' + items[0].displayTitle, collapsible: items.length > 1, items: items };
              } else if (hasSugGame && !hasToy && !hasLingerie) {
                rec = { groupId: 'game-night', kicker: 'Upgrade Game Night', summaryTitle: items.length > 1 ? 'Add to the night' : 'Pair with ' + items[0].displayTitle, collapsible: items.length > 1, items: items };
              } else if (hasSugLingerie) {
                rec = { groupId: 'lingerie-mood', kicker: 'Complete The Mood', summaryTitle: items.length > 1 ? (isPureLingerie ? 'Pairs well with this look' : 'Pairs well with this') : 'Pair with ' + items[0].displayTitle, collapsible: items.length > 1, items: items };
              } else {
                rec = { groupId: 'toy-lube', kicker: 'Toy-Safe Essential', summaryTitle: items.length > 1 ? 'Pairs well with this' : 'Pair with ' + items[0].displayTitle, collapsible: items.length > 1, items: items };
              }
            }
          }

          var pdpUpsellDismissed = false;
          try { pdpUpsellDismissed = sessionStorage.getItem('ttv_cart_upsell_dismissed') === '1'; } catch (e) {}
          if (pdpUpsellDismissed) rec = null;

          if (!rec) {
            upsellBox.hidden = true;
            upsellBox.style.display = 'none';
            upsellBox.innerHTML = '';
            upsellBox.dataset.groupId = '';
            upsellBox.dataset.expanded = 'false';
          } else {
            var escU = function (s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
            var wasOpen = upsellBox.dataset.expanded === 'true';
            upsellBox.dataset.groupId = rec.groupId;
            var rowHtml = function (it, idx) {
              return '<div class="cart-upsell-row">'
                + '<img src="' + escU(it.img) + '" alt="' + escU(it.displayTitle) + '" class="cart-upsell-img" loading="lazy" />'
                + '<div class="cart-upsell-info">'
                + '<div class="cart-upsell-title">' + (rec.collapsible ? escU(it.displayTitle) : ('Pair with ' + escU(it.displayTitle))) + '</div>'
                + '<div class="cart-upsell-price">₦' + Number(it.price || 0).toLocaleString() + ' · ' + escU(it.subtitle) + '</div>'
                + '</div>'
                + '<button type="button" class="btn btn-black cart-upsell-btn" data-upsell-idx="' + idx + '" style="border-radius: 8px !important;">+ Add</button>'
                + '</div>';
            };
            var browseHtml = rec.browseHref ? '<a href="' + escU(rec.browseHref) + '" class="cart-upsell-browse">' + escU(rec.browseLabel || 'Browse more') + ' &rarr;</a>' : '';
            var dismissHtml = '<button type="button" class="btn-dismiss-upsell" aria-label="Dismiss suggestions" title="Hide suggestions">✕</button>';
            if (rec.collapsible) {
              upsellBox.dataset.expanded = wasOpen ? 'true' : 'false';
              upsellBox.innerHTML = '<div class="cart-upsell-group' + (wasOpen ? ' is-open' : '') + '">'
                + '<div class="cart-upsell-head-row">'
                + '<button type="button" class="cart-upsell-toggle" aria-expanded="' + (wasOpen ? 'true' : 'false') + '">'
                + '<div class="cart-upsell-toggle-text"><div class="cart-upsell-summary">' + escU(rec.summaryTitle) + '<span class="cart-upsell-count"> (' + rec.items.length + ')</span></div></div>'
                + '<svg class="cart-upsell-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="6 9 12 15 18 9"/></svg>'
                + '</button>'
                + dismissHtml
                + '</div>'
                + '<div class="cart-upsell-panel"' + (wasOpen ? '' : ' hidden') + '>' + rec.items.map(rowHtml).join('') + browseHtml + '</div>'
                + '</div>';
              var tog = upsellBox.querySelector('.cart-upsell-toggle');
              var pan = upsellBox.querySelector('.cart-upsell-panel');
              var grp = upsellBox.querySelector('.cart-upsell-group');
              if (tog && pan && grp) {
                tog.addEventListener('click', function () {
                  var nextOpen = pan.hasAttribute('hidden');
                  if (nextOpen) pan.removeAttribute('hidden');
                  else pan.setAttribute('hidden', '');
                  grp.classList.toggle('is-open', nextOpen);
                  tog.setAttribute('aria-expanded', String(nextOpen));
                  upsellBox.dataset.expanded = String(nextOpen);
                });
              }
            } else {
              upsellBox.dataset.expanded = 'false';
              upsellBox.innerHTML = '<div class="cart-upsell-single"><div class="cart-upsell-top-bar"><span>Pairs well with this</span>' + dismissHtml + '</div>' + rowHtml(rec.items[0], 0) + browseHtml + '</div>';
            }
            var pdpDismissBtn = upsellBox.querySelector('.btn-dismiss-upsell');
            if (pdpDismissBtn) {
              pdpDismissBtn.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                try { sessionStorage.setItem('ttv_cart_upsell_dismissed', '1'); } catch (err) {}
                upsellBox.hidden = true;
                upsellBox.style.display = 'none';
                upsellBox.innerHTML = '';
              });
            }
            upsellBox.querySelectorAll('.cart-upsell-btn').forEach(function (btn) {
              btn.addEventListener('click', function () {
                var chosen = rec.items[Number(btn.getAttribute('data-upsell-idx'))];
                if (!chosen) return;
                var items = readStoredCart();
                var existing = null;
                for (var k = 0; k < items.length; k += 1) {
                  if ((items[k].cartId || items[k].id) === chosen.cartId) { existing = items[k]; break; }
                }
                if (existing) {
                  existing.qty = Number(existing.qty || 1) + 1;
                } else {
                  items.push(Object.assign({}, chosen, { qty: 1 }));
                }
                cartItems = items;
                saveCart();
              });
            });
            upsellBox.hidden = false;
            upsellBox.style.display = 'block';
          }
        }
      }

      // Sticky mobile Add-to-Bag bar observer
      var stickyBar = document.getElementById('pdp-sticky-bar');
      var stickyAddBtn = document.getElementById('btn-pdp-sticky-add');
      var stickyPriceEl = document.getElementById('pdp-sticky-price');
      if (stickyBar && primaryBtn) {
        if ('IntersectionObserver' in window) {
          var obs = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
              var show = !entry.isIntersecting;
              stickyBar.classList.toggle('is-visible', show);
              stickyBar.setAttribute('aria-hidden', show ? 'false' : 'true');
            });
          }, { threshold: 0.1 });
          obs.observe(primaryBtn);
        }
        if (stickyAddBtn) {
          stickyAddBtn.addEventListener('click', function () {
            primaryBtn.click();
          });
        }
        if (stickyPriceEl && priceEl) {
          var mo = new MutationObserver(function () {
            stickyPriceEl.textContent = priceEl.textContent;
          });
          mo.observe(priceEl, { childList: true, characterData: true, subtree: true });
        }
      }

      function saveCart() {
        writeStoredCart(cartItems);
        renderCartDrawer();
      }

      var UNDO_STORE_KEY = 'ttv_last_removed_cart_entry';
      var UNDO_TTL_MS = 7000;
      var lastRemovedEntry = null;
      var cartUndoTimer = null;
      function hideCartUndo() {
        var bar = document.getElementById('cart-undo-bar');
        if (bar) { bar.setAttribute('hidden', ''); bar.style.display = 'none'; }
        if (cartUndoTimer) clearTimeout(cartUndoTimer);
        cartUndoTimer = null;
        lastRemovedEntry = null;
        try { sessionStorage.removeItem(UNDO_STORE_KEY); } catch (err) {}
      }
      function showCartUndo(removedItem, removedIndex) {
        if (!removedItem) return;
        lastRemovedEntry = {
          item: Object.assign({}, removedItem, { qty: Math.max(1, Number(removedItem.qty || 1)) }),
          index: Math.max(0, Number(removedIndex) || 0),
          expiresAt: Date.now() + UNDO_TTL_MS
        };
        try { sessionStorage.setItem(UNDO_STORE_KEY, JSON.stringify(lastRemovedEntry)); } catch (err) {}
        var bar = document.getElementById('cart-undo-bar');
        var txt = document.getElementById('cart-undo-text');
        if (!bar) return;
        if (txt) txt.textContent = 'Removed ' + (removedItem.title || 'item');
        bar.removeAttribute('hidden');
        bar.style.display = 'flex';
        if (cartUndoTimer) clearTimeout(cartUndoTimer);
        cartUndoTimer = setTimeout(hideCartUndo, UNDO_TTL_MS);
      }
      function undoCartRemove(e) {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        var entry = lastRemovedEntry;
        if (!entry || !entry.item) {
          try {
            var raw = sessionStorage.getItem(UNDO_STORE_KEY);
            if (raw) {
              var parsed = JSON.parse(raw);
              if (parsed && parsed.item && (!parsed.expiresAt || parsed.expiresAt >= Date.now())) {
                entry = parsed;
              }
            }
          } catch (err) {}
        }
        if (!entry || !entry.item) {
          hideCartUndo();
          return false;
        }
        var items = readStoredCart();
        var restoredItem = Object.assign({}, entry.item, { qty: Math.max(1, Number(entry.item.qty || 1)) });
        var key = cartItemKey(restoredItem);
        var existingIdx = -1;
        for (var i = 0; i < items.length; i += 1) {
          if (cartItemKey(items[i]) === key) { existingIdx = i; break; }
        }
        if (existingIdx >= 0) {
          items[existingIdx].qty = Math.max(1, Number(items[existingIdx].qty || 1)) + restoredItem.qty;
        } else {
          var pos = Math.max(0, Math.min(Number(entry.index) || 0, items.length));
          items.splice(pos, 0, restoredItem);
        }
        hideCartUndo();
        cartItems = items;
        saveCart();
        if (typeof showPdpQuickToast === 'function') showPdpQuickToast('Item restored to bag');
        return true;
      }
      document.addEventListener('click', function (e) {
        var undoBtn = e.target && e.target.closest ? e.target.closest('#btn-cart-undo') : null;
        if (!undoBtn) return;
        undoCartRemove(e);
      });
      if (drawerItemsList) {
        drawerItemsList.addEventListener('click', function (e) {
          var pickBtn = e.target && e.target.closest ? e.target.closest('[data-empty-pick-idx]') : null;
          if (pickBtn) {
            e.preventDefault();
            e.stopPropagation();
            var pIdx = Number(pickBtn.getAttribute('data-empty-pick-idx'));
            var chosen = PDP_EMPTY_CART_BESTSELLERS[pIdx];
            if (!chosen) return;
            var cur = readStoredCart();
            var existing = null;
            for (var pk = 0; pk < cur.length; pk += 1) {
              if (cartItemKey(cur[pk]) === chosen.cartId) { existing = cur[pk]; break; }
            }
            if (existing) existing.qty = Number(existing.qty || 1) + 1;
            else cur.push(Object.assign({}, chosen, { qty: 1 }));
            cartItems = cur;
            saveCart();
            if (typeof showPdpQuickToast === 'function') showPdpQuickToast('Added to cart');
            return;
          }

          var btn = e.target && e.target.closest ? e.target.closest('[data-cart-action]') : null;
          if (!btn) return;
          e.preventDefault();
          e.stopPropagation();
          var action = btn.getAttribute('data-cart-action');
          var cid = btn.getAttribute('data-cart-id') || '';
          if (!cid) return;
          if (action === 'remove') removeItem(cid);
          else if (action === 'dec') updateItemQty(cid, -1);
          else if (action === 'inc') updateItemQty(cid, 1);
          else if (action === 'switch-variant') {
            var curList = readStoredCart();
            var tIdx = -1;
            for (var si = 0; si < curList.length; si += 1) {
              if (cartItemKey(curList[si]) === cid) { tIdx = si; break; }
            }
            if (tIdx < 0) return;
            var varInfo = getPdpCartVariantOptions(curList[tIdx]);
            var oIdx = Number(btn.getAttribute('data-variant-idx'));
            var nextOpt = varInfo && varInfo.options ? varInfo.options[oIdx] : null;
            if (!nextOpt) return;
            var tgt = curList[tIdx];
            var baseId = pdpNormalizeBaseId(tgt);
            var baseTitle = String(tgt.title || '').replace(/\\s*\\([^)]*\\)\\s*$/, '').trim() || tgt.title;
            var cleanLbl = String(nextOpt.label).trim();
            var nextFinish = (varInfo.isSize && /^(xs|s|m|l|xl|xxl|2xl|3xl)$/i.test(cleanLbl)) ? ('Size ' + cleanLbl.toUpperCase()) : cleanLbl;
            var nextCartId = baseId + '__' + nextFinish.replace(/\\s+/g, '_');
            if (nextCartId === cid) return;
            var dupIdx = -1;
            for (var di = 0; di < curList.length; di += 1) {
              if (di !== tIdx && cartItemKey(curList[di]) === nextCartId) { dupIdx = di; break; }
            }
            if (dupIdx >= 0) {
              curList[dupIdx].qty = Math.max(1, Number(curList[dupIdx].qty || 1)) + Math.max(1, Number(tgt.qty || 1));
              curList.splice(tIdx, 1);
            } else {
              curList[tIdx] = Object.assign({}, tgt, {
                id: nextCartId,
                cartId: nextCartId,
                baseId: baseId,
                title: baseTitle + ' (' + nextFinish + ')',
                finish: nextFinish,
                size: varInfo.isSize ? cleanLbl.replace(/^size\\s+/i, '').trim() : (tgt.size || ''),
                price: Number(nextOpt.price) > 0 ? Number(nextOpt.price) : Number(tgt.price || 0),
                img: nextOpt.img || tgt.img || ''
              });
            }
            cartItems = curList;
            saveCart();
            if (typeof showPdpQuickToast === 'function') showPdpQuickToast('Updated to ' + nextOpt.label);
          }
        });
      }

      function updateItemQty(id, delta) {
        var items = readStoredCart();
        var removedSnap = null;
        var removedIdx = -1;
        for (var i = 0; i < items.length; i += 1) {
          if ((items[i].cartId || items[i].id) === id) {
            var nextQ = Number(items[i].qty || 1) + delta;
            if (nextQ <= 0) {
              removedSnap = Object.assign({}, items[i], { qty: Math.max(1, Number(items[i].qty || 1)) });
              removedIdx = i;
              items.splice(i, 1);
            } else {
              items[i].qty = nextQ;
            }
            break;
          }
        }
        cartItems = items;
        saveCart();
        if (removedSnap) showCartUndo(removedSnap, removedIdx);
      }

      function removeItem(id) {
        var items = readStoredCart();
        var idx = -1;
        for (var i = 0; i < items.length; i += 1) {
          if ((items[i].cartId || items[i].id) === id) { idx = i; break; }
        }
        if (idx < 0) return;
        var snap = Object.assign({}, items[idx]);
        items.splice(idx, 1);
        cartItems = items;
        saveCart();
        showCartUndo(snap, idx);
      }

      function openCartDrawer() {
        ensurePdpCatalogCache();
        renderCartDrawer();
        document.body.classList.add('cart-open');
        document.documentElement.classList.add('cart-open');
        var mainHeader = document.getElementById('main-header');
        if (mainHeader) mainHeader.classList.add('nav-collapsed');
        collapseNavDropdown();
        if (cartDrawerOverlay) {
          cartDrawerOverlay.removeAttribute('hidden');
          cartDrawerOverlay.style.display = 'flex';
        }
        updateBodyScrollLock();
      }

      function closeCartDrawer() {
        document.body.classList.remove('cart-open');
        document.documentElement.classList.remove('cart-open');
        var mainHeader = document.getElementById('main-header');
        if (mainHeader) mainHeader.classList.remove('nav-collapsed');
        if (cartDrawerOverlay) {
          cartDrawerOverlay.setAttribute('hidden', '');
          cartDrawerOverlay.style.display = 'none';
        }
        updateBodyScrollLock();
      }

      window.closeCartDrawer = closeCartDrawer;
      window.cartUpdateQty = updateItemQty;
      window.cartRemove = removeItem;
      window.cartUndoRemove = undoCartRemove;

      if (btnCartNav) {
        btnCartNav.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          openCartDrawer();
        });
      }

      if (btnCloseCart) btnCloseCart.addEventListener('click', closeCartDrawer);

      if (cartDrawerOverlay) {
        cartDrawerOverlay.addEventListener('click', function (e) {
          if (e.target === cartDrawerOverlay) closeCartDrawer();
        });
      }

      // Mobile Swipe-Down to Dismiss Cart Drawer
      var pdpDrawerEl = document.getElementById('cart-drawer');
      var pdpDragZone = document.getElementById('drawer-drag-zone') || (pdpDrawerEl ? pdpDrawerEl.querySelector('.drawer-header') : null);
      if (pdpDrawerEl && pdpDragZone) {
        var swStartY = 0, swStartX = 0, swStartT = 0, swDragging = false, swDy = 0;
        var swReset = function () {
          pdpDrawerEl.style.transition = 'transform 0.24s cubic-bezier(0.16, 1, 0.3, 1)';
          pdpDrawerEl.style.transform = '';
          setTimeout(function () { pdpDrawerEl.style.transition = ''; }, 250);
        };
        pdpDragZone.addEventListener('touchstart', function (e) {
          if (!e.touches || e.touches.length !== 1 || window.innerWidth > 768) return;
          if (e.target && e.target.closest && e.target.closest('button')) return;
          swStartY = e.touches[0].clientY;
          swStartX = e.touches[0].clientX;
          swStartT = Date.now();
          swDy = 0;
          swDragging = true;
          pdpDrawerEl.style.transition = 'none';
        }, { passive: true });
        pdpDragZone.addEventListener('touchmove', function (e) {
          if (!swDragging || !e.touches || e.touches.length !== 1) return;
          var dy = e.touches[0].clientY - swStartY;
          var dx = Math.abs(e.touches[0].clientX - swStartX);
          if (dy <= 0 || (swDy === 0 && dx > dy)) return;
          swDy = dy;
          if (e.cancelable) e.preventDefault();
          pdpDrawerEl.style.transform = 'translate3d(0, ' + Math.min(dy, 360) + 'px, 0)';
        }, { passive: false });
        pdpDragZone.addEventListener('touchend', function () {
          if (!swDragging) return;
          swDragging = false;
          var vel = swDy / Math.max(1, Date.now() - swStartT);
          if (swDy >= 85 || (swDy >= 45 && vel >= 0.45)) {
            pdpDrawerEl.style.transition = 'transform 0.2s ease-out';
            pdpDrawerEl.style.transform = 'translate3d(0, 100%, 0)';
            setTimeout(function () {
              pdpDrawerEl.style.transition = '';
              pdpDrawerEl.style.transform = '';
              closeCartDrawer();
            }, 190);
          } else if (swDy > 0) {
            swReset();
          } else {
            pdpDrawerEl.style.transition = '';
          }
          swDy = 0;
        }, { passive: true });
        pdpDragZone.addEventListener('touchcancel', function () {
          if (!swDragging) return;
          swDragging = false;
          swDy = 0;
          swReset();
        }, { passive: true });
      }

      if (btnToggleCartDetails && cartCollapsibleDetails) {
        btnToggleCartDetails.addEventListener('click', function () {
          var isExpanded = btnToggleCartDetails.getAttribute('aria-expanded') === 'true';
          if (isExpanded) {
            btnToggleCartDetails.setAttribute('aria-expanded', 'false');
            cartCollapsibleDetails.classList.remove('is-expanded');
            var hint = btnToggleCartDetails.querySelector('.collapse-toggle-hint');
            if (hint) hint.textContent = 'Tap to view';
          } else {
            btnToggleCartDetails.setAttribute('aria-expanded', 'true');
            cartCollapsibleDetails.classList.add('is-expanded');
            var hint = btnToggleCartDetails.querySelector('.collapse-toggle-hint');
            if (hint) hint.textContent = 'Tap to hide';
          }
        });
      }

      if (btnToggleGiftNote && giftNoteInputWrap) {
        var savedNote = localStorage.getItem('ttv_gift_note') || '';
        if (savedNote && giftNoteText) {
          giftNoteText.value = savedNote;
          giftNoteInputWrap.style.display = 'block';
          if (giftNoteToggleTxt) giftNoteToggleTxt.textContent = '✓ Added';
          if (giftNoteChars) giftNoteChars.textContent = savedNote.length + ' / 250';
          btnToggleGiftNote.setAttribute('aria-expanded', 'true');
        }

        btnToggleGiftNote.addEventListener('click', function (e) {
          e.preventDefault();
          var isHidden = giftNoteInputWrap.style.display === 'none' || !giftNoteInputWrap.style.display;
          if (isHidden) {
            giftNoteInputWrap.style.display = 'block';
            btnToggleGiftNote.setAttribute('aria-expanded', 'true');
            if (giftNoteText) giftNoteText.focus();
            if (giftNoteToggleTxt) giftNoteToggleTxt.textContent = giftNoteText && giftNoteText.value ? '✓ Added' : '- Close';
          } else {
            giftNoteInputWrap.style.display = 'none';
            btnToggleGiftNote.setAttribute('aria-expanded', 'false');
            if (giftNoteToggleTxt) giftNoteToggleTxt.textContent = giftNoteText && giftNoteText.value ? '✓ Added' : '+ Add';
          }
        });
      }

      if (giftNoteText && giftNoteChars) {
        giftNoteText.addEventListener('input', function () {
          var val = giftNoteText.value;
          try { localStorage.setItem('ttv_gift_note', val); } catch (err) {}
          giftNoteChars.textContent = val.length + ' / 250';
          if (giftNoteToggleTxt) giftNoteToggleTxt.textContent = val.trim() ? '✓ Added' : '+ Add';
        });
      }

      if (btnCheckout) {
        btnCheckout.addEventListener('click', function (e) {
          e.preventDefault();
          window.location.href = '/products.html?checkout=open';
        });
      }

      new MutationObserver(updateBodyScrollLock).observe(document.body, {
        attributes: true,
        subtree: true,
        attributeFilter: ['style', 'hidden', 'class']
      });

      renderCartDrawer();
      updateBodyScrollLock();

      // 5. Store Policies Modal Logic
      var policyModal = document.getElementById('policy-modal');
      var btnClosePolicy = document.getElementById('btn-close-policy');
      var policyTabs = Array.prototype.slice.call(document.querySelectorAll('.policy-tab'));
      var policyPanels = Array.prototype.slice.call(document.querySelectorAll('.policy-panel'));
      var policyTriggers = Array.prototype.slice.call(document.querySelectorAll('.policy-legal-link'));

      function openPolicy(tabKey) {
        if (!policyModal) return;
        var key = tabKey || 'terms';
        policyTabs.forEach(function (tab) {
          var isActive = tab.getAttribute('data-tab') === key;
          tab.classList.toggle('active', isActive);
          tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
        policyPanels.forEach(function (panel) {
          panel.classList.toggle('active', panel.id === 'policy-panel-' + key);
        });
        policyModal.removeAttribute('hidden');
        policyModal.style.display = 'flex';
      }

      function closePolicy() {
        if (!policyModal) return;
        policyModal.setAttribute('hidden', '');
        policyModal.style.display = 'none';
      }

      policyTriggers.forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          var tab = btn.getAttribute('data-policy') || 'terms';
          openPolicy(tab);
        });
      });

      if (btnClosePolicy) {
        btnClosePolicy.addEventListener('click', closePolicy);
      }

      if (policyModal) {
        policyModal.addEventListener('click', function (e) {
          if (e.target === policyModal) closePolicy();
        });
      }

      policyTabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
          openPolicy(tab.getAttribute('data-tab'));
        });
      });

      // Cookie consent
      (function initCookieConsent(){
        var key='ttv_cookie_consent';
        var banner=document.getElementById('cookie-consent-banner');
        if(!banner) return;
        var accept=document.getElementById('btn-cookie-accept');
        var decline=document.getElementById('btn-cookie-decline');
        var current='';
        try{ current=localStorage.getItem(key)||''; }catch(e){}
        if(current){ document.documentElement.dataset.cookieConsent=current; banner.hidden=true; banner.style.display='none'; return; }
        setTimeout(function(){ banner.hidden=false; banner.style.display='flex'; },900);
        function close(v){ try{ localStorage.setItem(key,v); }catch(e){} document.documentElement.dataset.cookieConsent=v; banner.hidden=true; banner.style.display='none'; }
        if(accept) accept.addEventListener('click', function(){ close('accepted'); });
        if(decline) decline.addEventListener('click', function(){ close('declined'); });
      })();

      // Auto-capitalize text inputs with autocapitalize="words" or "sentences"
      (function initPdpAutoCap() {
        function formatCap(e) {
          if (e && e.isComposing) return;
          var el = e && e.target;
          if (!el || (el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA')) return;
          if (el.readOnly || el.disabled) return;
          var mode = String(el.getAttribute('autocapitalize') || '').toLowerCase();
          if (mode !== 'words' && mode !== 'sentences') return;
          var prev = el.value;
          if (!prev) return;
          var next = mode === 'words'
            ? prev.replace(/(^|[\\s/(])([a-z])/g, function (_, s, c) { return s + c.toUpperCase(); })
            : prev.replace(/(^|(?:[.!?]\\s+|\\n+))([a-z])/g, function (_, p, c) { return p + c.toUpperCase(); });
          if (next === prev) return;
          var st = typeof el.selectionStart === 'number' ? el.selectionStart : null;
          var en = typeof el.selectionEnd === 'number' ? el.selectionEnd : null;
          el.value = next;
          if (st !== null && en !== null && document.activeElement === el) {
            try { el.setSelectionRange(st, en); } catch (err) {}
          }
        }
        document.addEventListener('input', formatCap);
        document.addEventListener('blur', formatCap, true);
      })();

      // PWA Install App trigger (footer + nav dropdown)
      var deferredInstallPrompt = null;
      window.addEventListener('beforeinstallprompt', function (e) {
        e.preventDefault();
        deferredInstallPrompt = e;
      });
      document.querySelectorAll('.btn-install-trigger').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (deferredInstallPrompt) {
            deferredInstallPrompt.prompt();
            deferredInstallPrompt.userChoice.finally(function () {
              deferredInstallPrompt = null;
            });
          } else {
            var isIos = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
            var msg = isIos ? 'Tap Share, then Add to Home Screen' : 'Open browser menu and tap Install App';
            var existingHint = document.getElementById('pdp-install-toast');
            if (existingHint) existingHint.remove();
            var hint = document.createElement('div');
            hint.id = 'pdp-install-toast';
            hint.textContent = msg;
            hint.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#0c0c0e;color:#ffffff;padding:10px 16px;border-radius:8px;font-size:12.5px;font-weight:600;z-index:99999;white-space:nowrap;pointer-events:none;box-shadow:0 8px 24px rgba(0,0,0,0.28);';
            document.body.appendChild(hint);
            setTimeout(function () { if (hint.parentNode) hint.remove(); }, 3200);
          }
        });
      });

      function showPdpQuickToast(msg) {
        var existing = document.getElementById('pdp-quick-toast');
        if (existing) existing.remove();
        var el = document.createElement('div');
        el.id = 'pdp-quick-toast';
        el.textContent = msg;
        el.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#0c0c0e;color:#ffffff;padding:10px 16px;border-radius:8px;font-size:12.5px;font-weight:600;z-index:99999;white-space:nowrap;pointer-events:none;box-shadow:0 8px 24px rgba(0,0,0,0.28);';
        document.body.appendChild(el);
        setTimeout(function () { if (el.parentNode) el.remove(); }, 2600);
      }

      // Copy Product Link button (next to Share on WhatsApp)
      var pdpCopyLinkBtn = document.getElementById('pdp-btn-copy-link');
      if (pdpCopyLinkBtn) {
        pdpCopyLinkBtn.addEventListener('click', function (e) {
          e.preventDefault();
          var urlToCopy = window.location.href || ${JSON.stringify(pageUrl)};
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(urlToCopy).then(function () {
              showPdpQuickToast('Link copied');
            }).catch(function () {
              showPdpQuickToast('Unable to copy link');
            });
          } else {
            try {
              var tmp = document.createElement('input');
              tmp.value = urlToCopy;
              document.body.appendChild(tmp);
              tmp.select();
              document.execCommand('copy');
              document.body.removeChild(tmp);
              showPdpQuickToast('Link copied');
            } catch (err) {
              showPdpQuickToast('Unable to copy link');
            }
          }
        });
      }

      function readWishlistIds() {
        try {
          var raw = JSON.parse(localStorage.getItem('ttv_wishlist_ids') || '[]');
          return Array.isArray(raw) ? raw.filter(Boolean) : [];
        } catch (e) { return []; }
      }
      function syncNavSavedCount() {
        var list = readWishlistIds();
        var count = list.length;
        var badgeEl = document.getElementById('nav-saved-count');
        var linkEl = document.getElementById('nav-saved-link');
        if (badgeEl) {
          badgeEl.textContent = String(count);
          badgeEl.classList.toggle('is-empty', count === 0);
        }
        if (linkEl) linkEl.classList.toggle('has-items', count > 0);
        var heartBtn = document.getElementById('pdp-btn-wishlist');
        if (heartBtn && product && product.id) {
          var isSaved = list.indexOf(product.id) !== -1;
          heartBtn.classList.toggle('is-saved', isSaved);
          heartBtn.setAttribute('aria-pressed', String(isSaved));
          heartBtn.title = isSaved ? 'Remove from saved' : 'Save for later';
        }
      }
      syncNavSavedCount();

      var pdpWishlistBtn = document.getElementById('pdp-btn-wishlist');
      if (pdpWishlistBtn && product && product.id) {
        pdpWishlistBtn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          var list = readWishlistIds();
          var idx = list.indexOf(product.id);
          if (idx !== -1) {
            list.splice(idx, 1);
            showPdpQuickToast('Removed from saved');
          } else {
            list.push(product.id);
            showPdpQuickToast('Saved for later');
          }
          try { localStorage.setItem('ttv_wishlist_ids', JSON.stringify(list)); } catch (err) {}
          syncNavSavedCount();
        });
      }

      // Private On-Device Recently Viewed (record current PDP + render strip excluding current)
      (function initPdpRecentlyViewed() {
        var KEY = 'ttv_recently_viewed';
        function readList() {
          try {
            var arr = JSON.parse(localStorage.getItem(KEY) || '[]');
            return Array.isArray(arr) ? arr.filter(function (x) { return x && x.id && x.title; }) : [];
          } catch (e) { return []; }
        }
        if (product && product.id && product.title) {
          var currentEntry = {
            id: String(product.id),
            title: String(product.title),
            price: Number(product.price) || 0,
            priceStr: String(product.priceStr || (Number(product.price) > 0 ? ('₦' + Number(product.price).toLocaleString()) : '')),
            img: String(product.image || '/assets/product-rose.webp')
          };
          var updated = [currentEntry].concat(readList().filter(function (x) { return x.id !== currentEntry.id; })).slice(0, 6);
          try { localStorage.setItem(KEY, JSON.stringify(updated)); } catch (e) {}
        }
        var section = document.getElementById('pdp-recently-viewed');
        var grid = document.getElementById('pdp-recently-viewed-grid');
        var clearBtn = document.getElementById('btn-pdp-clear-recent');
        function renderRecent() {
          if (!section || !grid) return;
          var others = readList().filter(function (x) { return !product || x.id !== product.id; }).slice(0, 6);
          if (!others.length) {
            section.setAttribute('hidden', '');
            section.style.display = 'none';
            grid.innerHTML = '';
            return;
          }
          var escR = function (s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
          grid.innerHTML = others.map(function (it) {
            var pTxt = it.priceStr || (Number(it.price) > 0 ? ('₦' + Number(it.price).toLocaleString()) : '');
            return '<a href="/products/' + encodeURIComponent(it.id) + '" class="pdp-recent-card">'
              + '<div class="pdp-recent-img-wrap"><img src="' + escR(it.img || '/assets/product-rose.webp') + '" alt="' + escR(it.title) + '" loading="lazy" decoding="async" /></div>'
              + '<div class="pdp-recent-meta"><div class="pdp-recent-name">' + escR(it.title) + '</div>'
              + (pTxt ? '<div class="pdp-recent-price">' + escR(pTxt) + '</div>' : '')
              + '</div></a>';
          }).join('');
          section.removeAttribute('hidden');
          section.style.display = 'block';
        }
        if (clearBtn) {
          clearBtn.addEventListener('click', function () {
            try { localStorage.removeItem(KEY); } catch (e) {}
            renderRecent();
            showPdpQuickToast('Recently viewed cleared');
          });
        }
        renderRecent();
      })();

      // No-Download Fullscreen Photo Lightbox
      var lbOverlay = document.getElementById('pdp-lightbox');
      var lbImg = document.getElementById('pdp-lightbox-img');
      var lbShield = document.getElementById('pdp-lightbox-shield');
      var lbCounter = document.getElementById('pdp-lightbox-counter');
      var lbPrev = document.getElementById('btn-pdp-lb-prev');
      var lbNext = document.getElementById('btn-pdp-lb-next');
      var lbZoomBtn = document.getElementById('btn-pdp-lb-zoom');
      var lbCloseBtn = document.getElementById('btn-pdp-lb-close');
      var lbOpenBtn = document.getElementById('btn-pdp-zoom-open');
      var lbCaption = document.getElementById('pdp-lightbox-caption');
      var lbImages = [];
      var lbIndex = 0;
      var lbZoomed = false;
      var lbPanX = 0;
      var lbPanY = 0;
      var LB_ZOOM_SCALE = 2.25;

      function normalizeMediaSrc(u) {
        if (!u) return '';
        try {
          var parsed = new URL(u, window.location.origin);
          return parsed.origin === window.location.origin ? (parsed.pathname + parsed.search) : parsed.href;
        } catch (err) {
          return String(u);
        }
      }

      function collectGallerySources() {
        var srcs = [];
        var seen = {};
        document.querySelectorAll('.thumb-btn').forEach(function (t) {
          var s = t.getAttribute('data-gallery-src');
          var key = normalizeMediaSrc(s);
          if (s && key && !seen[key]) {
            seen[key] = true;
            srcs.push(s);
          }
        });
        var mainRaw = mainImg ? (mainImg.getAttribute('src') || mainImg.src || '') : '';
        var mainKey = normalizeMediaSrc(mainRaw);
        if (mainRaw && mainKey && !seen[mainKey]) {
          seen[mainKey] = true;
          srcs.unshift(mainRaw);
        }
        return srcs.length ? srcs : (mainRaw ? [mainRaw] : []);
      }

      function clampLightboxPan(px, py) {
        var box = lbShield ? lbShield.getBoundingClientRect() : null;
        var imgBox = lbImg ? lbImg.getBoundingClientRect() : null;
        var w = (box && box.width > 20 ? box.width : 0) || (imgBox && imgBox.width > 20 ? imgBox.width : 0) || 320;
        var h = (box && box.height > 20 ? box.height : 0) || (imgBox && imgBox.height > 20 ? imgBox.height : 0) || 320;
        var maxX = Math.max(0, (w * (LB_ZOOM_SCALE - 1)) / 2);
        var maxY = Math.max(0, (h * (LB_ZOOM_SCALE - 1)) / 2);
        return {
          x: Math.max(-maxX, Math.min(maxX, px)),
          y: Math.max(-maxY, Math.min(maxY, py))
        };
      }

      function applyLightboxTransform() {
        if (!lbImg) return;
        if (!lbZoomed) {
          lbImg.style.transform = '';
        } else {
          lbImg.style.transform = 'translate3d(' + lbPanX + 'px, ' + lbPanY + 'px, 0) scale(' + LB_ZOOM_SCALE + ')';
        }
      }

      function setLightboxZoom(zoomed, px, py) {
        lbZoomed = Boolean(zoomed);
        if (!lbZoomed) {
          lbPanX = 0;
          lbPanY = 0;
          if (lbImg) lbImg.classList.remove('is-panning');
          if (lbShield) lbShield.classList.remove('is-panning');
        } else if (typeof px === 'number' && typeof py === 'number') {
          var clamped = clampLightboxPan(px, py);
          lbPanX = clamped.x;
          lbPanY = clamped.y;
        }
        if (lbImg) lbImg.classList.toggle('is-zoomed', lbZoomed);
        if (lbShield) lbShield.classList.toggle('is-zoomed', lbZoomed);
        if (lbZoomBtn) lbZoomBtn.textContent = lbZoomed ? 'Reset' : 'Zoom';
        if (lbCaption) {
          lbCaption.textContent = lbZoomed
            ? 'Drag to move around & inspect · Tap to reset'
            : 'Tap photo to zoom · Drag to inspect when zoomed';
        }
        applyLightboxTransform();
      }

      function renderLightboxFrame(startZoomed, initPanX, initPanY) {
        if (!lbImg || !lbImages.length) return;
        lbIndex = (lbIndex + lbImages.length) % lbImages.length;
        lbImg.src = lbImages[lbIndex];
        setLightboxZoom(Boolean(startZoomed), typeof initPanX === 'number' ? initPanX : 0, typeof initPanY === 'number' ? initPanY : 0);
        if (lbCounter) lbCounter.textContent = (lbIndex + 1) + ' / ' + lbImages.length;
        var hasMulti = lbImages.length > 1;
        if (lbPrev) lbPrev.hidden = !hasMulti;
        if (lbNext) lbNext.hidden = !hasMulti;
      }

      function openLightbox(startZoomed, tapNormX, tapNormY) {
        if (!lbOverlay) return;
        lbImages = collectGallerySources();
        if (!lbImages.length) return;
        var curKey = normalizeMediaSrc(mainImg ? (mainImg.getAttribute('src') || mainImg.src || '') : '');
        var found = -1;
        for (var k = 0; k < lbImages.length; k += 1) {
          if (normalizeMediaSrc(lbImages[k]) === curKey) { found = k; break; }
        }
        lbIndex = found >= 0 ? found : 0;
        lbOverlay.removeAttribute('hidden');
        lbOverlay.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        var initX = 0;
        var initY = 0;
        if (startZoomed && typeof tapNormX === 'number' && typeof tapNormY === 'number') {
          var box = lbShield ? lbShield.getBoundingClientRect() : null;
          var bw = (box && box.width > 20 ? box.width : 360);
          var bh = (box && box.height > 20 ? box.height : 360);
          initX = -tapNormX * bw * (LB_ZOOM_SCALE - 1);
          initY = -tapNormY * bh * (LB_ZOOM_SCALE - 1);
        }
        renderLightboxFrame(Boolean(startZoomed), initX, initY);
      }

      function closeLightbox() {
        if (!lbOverlay) return;
        lbOverlay.setAttribute('hidden', '');
        lbOverlay.style.display = 'none';
        setLightboxZoom(false);
        document.body.style.overflow = '';
      }

      if (mainImgCard) {
        mainImgCard.addEventListener('click', function (e) {
          if (e.target && e.target.closest && e.target.closest('#pdp-btn-wishlist')) return;
          if (pdpDidSwipeMain) { pdpDidSwipeMain = false; return; }
          e.preventDefault();
          var rect = mainImgCard.getBoundingClientRect();
          var normX = rect && rect.width ? ((e.clientX - rect.left) / rect.width - 0.5) : 0;
          var normY = rect && rect.height ? ((e.clientY - rect.top) / rect.height - 0.5) : 0;
          openLightbox(true, normX, normY);
        });
        mainImgCard.addEventListener('contextmenu', function (e) { e.preventDefault(); return false; });
      }
      if (lbOpenBtn) {
        lbOpenBtn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          openLightbox(true, 0, 0);
        });
      }
      if (lbCloseBtn) lbCloseBtn.addEventListener('click', closeLightbox);
      if (lbZoomBtn) lbZoomBtn.addEventListener('click', function () { setLightboxZoom(!lbZoomed, 0, 0); });
      if (lbShield) {
        var lbPanStartX = 0;
        var lbPanStartY = 0;
        var lbBasePanX = 0;
        var lbBasePanY = 0;
        var lbDraggingTouch = false;
        var lbDraggingMouse = false;
        var lbDidDrag = false;

        lbShield.addEventListener('touchstart', function (e) {
          if (!e.touches || e.touches.length !== 1) return;
          lbPanStartX = e.touches[0].clientX;
          lbPanStartY = e.touches[0].clientY;
          lbBasePanX = lbPanX;
          lbBasePanY = lbPanY;
          lbDraggingTouch = true;
          lbDidDrag = false;
          if (lbZoomed) {
            if (lbImg) lbImg.classList.add('is-panning');
            lbShield.classList.add('is-panning');
          }
        }, { passive: true });

        lbShield.addEventListener('touchmove', function (e) {
          if (!lbDraggingTouch || !lbZoomed || !e.touches || e.touches.length !== 1) return;
          var dx = e.touches[0].clientX - lbPanStartX;
          var dy = e.touches[0].clientY - lbPanStartY;
          if (Math.sqrt(dx * dx + dy * dy) > 6) lbDidDrag = true;
          if (e.cancelable) e.preventDefault();
          var clamped = clampLightboxPan(lbBasePanX + dx, lbBasePanY + dy);
          lbPanX = clamped.x;
          lbPanY = clamped.y;
          applyLightboxTransform();
        }, { passive: false });

        lbShield.addEventListener('touchend', function () {
          if (!lbDraggingTouch) return;
          lbDraggingTouch = false;
          if (lbImg) lbImg.classList.remove('is-panning');
          lbShield.classList.remove('is-panning');
        }, { passive: true });

        lbShield.addEventListener('mousedown', function (e) {
          if (e.button !== 0 || !lbZoomed) return;
          e.preventDefault();
          lbPanStartX = e.clientX;
          lbPanStartY = e.clientY;
          lbBasePanX = lbPanX;
          lbBasePanY = lbPanY;
          lbDraggingMouse = true;
          lbDidDrag = false;
          if (lbImg) lbImg.classList.add('is-panning');
          lbShield.classList.add('is-panning');
        });

        window.addEventListener('mousemove', function (e) {
          if (!lbDraggingMouse || !lbZoomed) return;
          var dx = e.clientX - lbPanStartX;
          var dy = e.clientY - lbPanStartY;
          if (Math.sqrt(dx * dx + dy * dy) > 6) lbDidDrag = true;
          var clamped = clampLightboxPan(lbBasePanX + dx, lbBasePanY + dy);
          lbPanX = clamped.x;
          lbPanY = clamped.y;
          applyLightboxTransform();
        });

        window.addEventListener('mouseup', function () {
          if (!lbDraggingMouse) return;
          lbDraggingMouse = false;
          if (lbImg) lbImg.classList.remove('is-panning');
          lbShield.classList.remove('is-panning');
        });

        lbShield.addEventListener('click', function (e) {
          if (lbDidDrag) {
            lbDidDrag = false;
            return;
          }
          if (!lbZoomed) {
            var rect = lbShield.getBoundingClientRect();
            var relX = rect.width ? (rect.left + rect.width / 2 - e.clientX) * (LB_ZOOM_SCALE - 1) : 0;
            var relY = rect.height ? (rect.top + rect.height / 2 - e.clientY) * (LB_ZOOM_SCALE - 1) : 0;
            setLightboxZoom(true, relX, relY);
          } else {
            setLightboxZoom(false, 0, 0);
          }
        });
        lbShield.addEventListener('contextmenu', function (e) { e.preventDefault(); return false; });
        lbShield.addEventListener('dragstart', function (e) { e.preventDefault(); return false; });
      }
      // Sitewide anti-download protection on PDP images
      document.addEventListener('contextmenu', function (e) {
        if (e.target && (e.target.tagName === 'IMG' || (e.target.closest && e.target.closest('.main-img-card, #pdp-lightbox, img, picture')))) {
          e.preventDefault();
          return false;
        }
      }, true);
      document.addEventListener('dragstart', function (e) {
        if (e.target && (e.target.tagName === 'IMG' || (e.target.closest && e.target.closest('.main-img-card, #pdp-lightbox, img')))) {
          e.preventDefault();
          return false;
        }
      }, true);
      if (lbPrev) lbPrev.addEventListener('click', function () { lbIndex -= 1; renderLightboxFrame(); });
      if (lbNext) lbNext.addEventListener('click', function () { lbIndex += 1; renderLightboxFrame(); });
      if (lbOverlay) {
        lbOverlay.addEventListener('click', function (e) {
          if (e.target === lbOverlay) closeLightbox();
        });
        lbOverlay.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        var lbTouchStartX = 0;
        lbOverlay.addEventListener('touchstart', function (e) {
          if (e.touches && e.touches.length === 1) lbTouchStartX = e.touches[0].clientX;
        }, { passive: true });
        lbOverlay.addEventListener('touchend', function (e) {
          if (lbZoomed || lbImages.length <= 1 || !e.changedTouches || !e.changedTouches.length) return;
          var dx = e.changedTouches[0].clientX - lbTouchStartX;
          if (Math.abs(dx) > 45) {
            lbIndex += dx < 0 ? 1 : -1;
            renderLightboxFrame();
          }
        }, { passive: true });
      }

      document.addEventListener('keydown', function (e) {
        var lbOpen = lbOverlay && !lbOverlay.hasAttribute('hidden');
        if (lbOpen && (e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
          e.preventDefault();
          return;
        }
        if (lbOpen && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
          lbIndex += e.key === 'ArrowRight' ? 1 : -1;
          renderLightboxFrame();
          return;
        }
        if (e.key === 'Escape') {
          if (lbOpen) {
            closeLightbox();
          } else if (cartDrawerOverlay && !cartDrawerOverlay.hasAttribute('hidden') && cartDrawerOverlay.style.display !== 'none' && !isStealthActive) {
            closeCartDrawer();
          } else if (policyModal && !policyModal.hasAttribute('hidden') && policyModal.style.display !== 'none' && !isStealthActive) {
            closePolicy();
          } else {
            toggleStealth();
          }
        } else if (e.altKey && (e.key === 's' || e.key === 'S')) {
          e.preventDefault();
          toggleStealth();
        }
      });
    })();
  </script>
</body>
</html>`;
}

export function renderProductNotFoundPage(siteUrl = 'https://www.thetoysvirago.shop') {
  const base = String(siteUrl).replace(/\/+$/, '');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, follow" />
  <title>Product Not Found | TheToysVirago</title>
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&family=Plus+Jakarta+Sans:wght@400;600&display=swap" rel="stylesheet" />
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      background: #ffffff;
      color: var(--ink);
      font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
      text-align: center;
      padding: 24px;
    }
    h1 {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 36px;
      font-weight: 600;
      margin: 0 0 12px;
    }
    p {
      color: var(--muted);
      margin: 0 0 24px;
      font-size: 15px;
    }
    a {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 12px 24px;
      border-radius: 8px !important;
      background: var(--black);
      color: #ffffff;
      text-decoration: none;
      font-weight: 600;
      font-size: 13px;
      letter-spacing: 0.04em;
      transition: background 0.2s;
    }
    a:hover {
      background: var(--ruby);
    }
  </style>
</head>
<body>
  <main>
    <h1>Product Not Found</h1>
    <p>This pleasure piece may have been moved or is temporarily unavailable.</p>
    <a href="${base}/products.html">&larr; Return to Shop</a>
  </main>
</body>
</html>`;
}

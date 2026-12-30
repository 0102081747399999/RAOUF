/**
 * RAOUF Store — Main Luxury Storefront Controller (index.html)
 * Live-synced with Firebase: Products, Categories, Scheduled Offers, Design Settings, Reviews & Contact
 */
import {
  subscribeToProducts,
  subscribeToCategories,
  subscribeToOffers,
  subscribeToSettings,
  subscribeToDesignSettings,
  subscribeToReviews,
  submitCustomerMessageToFirebase,
  addItemToCart,
  getCachedSettings,
  getCachedDesignSettings,
  computeEffectivePricing,
  isOfferCurrentlyActive,
  toEgyptWhatsAppNumber
} from "./data-service.js";
import { OWNER_WHATSAPP_INTL } from "./seed-data.js";
import {
  initSharedCartAndTracking,
  formatPriceEGP,
  formatPriceHTML,
  calculateRecommendedSize,
  showToast
} from "./cart-drawer.js";
import { trackEvent } from "./firebase-config.js";

let allProducts = [];
let allCategories = [];
let allOffers = [];
let activeFilter = "all";
let globalRecommendedSize = null;
let storeSettings = getCachedSettings();
let designSettings = getCachedDesignSettings();
let cartController = null;

const cardSelections = new Map();

document.addEventListener("DOMContentLoaded", () => {
  cartController = initSharedCartAndTracking();
  initCategoryFilterControls();
  initSizeFinderWidget();
  initMacroZoomShowcase();
  initQuickViewModal();
  initReviewsAndContactSection();

  subscribeToSettings((settings) => {
    storeSettings = settings;
    const waTarget = toEgyptWhatsAppNumber(settings.whatsappNumber || OWNER_WHATSAPP_INTL);
    const heroWaLink = document.getElementById("hero-wa-link");
    if (heroWaLink) heroWaLink.href = `https://wa.me/${waTarget}`;
    renderCompleteTheLookBanner();
  });

  subscribeToDesignSettings((design) => {
    designSettings = design;
    applyLiveDesignSettings(design);
  });

  subscribeToCategories((categories) => {
    allCategories = categories;
    renderDynamicCategoryNavAndFilters();
    renderAllProductSections();
  });

  subscribeToOffers((offers) => {
    allOffers = offers;
    renderActiveOffersSection();
    renderAllProductSections();
    renderCompleteTheLookBanner();
  });

  subscribeToProducts((products) => {
    allProducts = products.filter((p) => p.active !== false);
    renderActiveOffersSection();
    renderAllProductSections();
    renderCompleteTheLookBanner();
  });
});

/* ============================================================================
   1. LIVE DESIGN & BANNER CONTENT APPLIER (From Firestore `settings/design`)
   ============================================================================ */

function setElText(id, val) {
  const el = document.getElementById(id);
  if (el && val !== undefined && val !== null && String(val).trim() !== "") {
    el.textContent = String(val);
  }
}

function setElImg(id, src) {
  const el = document.getElementById(id);
  if (el && src && String(src).trim() !== "") {
    el.src = String(src);
  }
}

function applyLiveDesignSettings(d) {
  if (!d) return;
  // Hero
  setElText("hero-badge-text", d.heroBadge);
  setElText("hero-title-text", d.heroTitle);
  setElText("hero-tag-1", d.heroTag1);
  setElText("hero-tag-2", d.heroTag2);
  setElText("hero-tag-3", d.heroTag3);
  setElText("hero-delivery-text", d.heroDeliveryLine);
  setElText("hero-cta-text", d.heroCtaText);
  setElText("hero-wa-text", d.heroWhatsappText);
  setElImg("hero-banner-img", d.heroImage);
  setElText("hero-caption-right", d.heroCaptionRight);
  setElText("hero-caption-left", d.heroCaptionLeft);
  setElText("hero-stat-1-val", d.heroStat1Val);
  setElText("hero-stat-1-label", d.heroStat1Label);
  setElText("hero-stat-2-val", d.heroStat2Val);
  setElText("hero-stat-2-label", d.heroStat2Label);
  setElText("hero-stat-3-val", d.heroStat3Val);
  setElText("hero-stat-3-label", d.heroStat3Label);

  // Main section headings & shorts zoom banner
  setElText("offers-section-badge", d.offersBadge);
  setElText("offers-section-title", d.offersTitle);
  setElText("offers-section-subtitle", d.offersSubtitle);

  setElText("tees-section-badge", d.teesBadge);
  setElText("tees-section-title", d.teesTitle);
  setElText("tees-section-subtitle", d.teesSubtitle);

  setElText("shorts-section-badge", d.shortsBadge);
  setElText("shorts-section-title", d.shortsTitle);
  setElText("shorts-section-subtitle", d.shortsSubtitle);
  setElImg("shorts-zoom-img", d.shortsZoomImage);
  setElText("shorts-zoom-caption", d.shortsZoomCaption);

  setElText("leggings-section-badge", d.leggingsBadge);
  setElText("leggings-section-title", d.leggingsTitle);
  setElText("leggings-section-subtitle", d.leggingsSubtitle);

  // About & Rating
  setElText("about-rating-score", d.ratingScore);
  setElText("about-rating-label", d.ratingLabel);
  setElText("about-reviews-title", d.reviewsTitle);
  setElText("about-box-title", d.aboutTitle);
  setElText("about-box-subtitle", d.aboutSubtitle);
  setElText("about-box-description", d.aboutDescription);
}

/* ============================================================================
   2. DYNAMIC CATEGORIES NAV & FILTER STRIP
   ============================================================================ */

function renderDynamicCategoryNavAndFilters() {
  const activeCats = allCategories.filter((c) => c.active !== false);
  const customCats = activeCats.filter(
    (c) => !["tees", "shorts", "leggings"].includes(c.id) && c.showOnHome !== false
  );

  // Header Nav Pills (keep built-in links + append custom categories cleanly)
  const navContainer = document.getElementById("header-nav-pills");
  if (navContainer) {
    const customLinks = customCats
      .map(
        (c) =>
          `<a href="#cat-section-${encodeURIComponent(c.id)}" class="px-3 py-1.5 rounded-full bg-charcoal-slate border border-outline-dark hover:border-bronze-gold font-extrabold text-[11px] sm:text-xs text-pure-white">${c.name}</a>`
      )
      .join("");

    navContainer.innerHTML = `
      <a href="#mens-tees" class="px-3 py-1.5 rounded-full bg-charcoal-slate border border-outline-dark hover:border-bronze-gold font-extrabold text-[11px] sm:text-xs text-pure-white">تيشيرتات</a>
      <a href="#striped-shorts" class="px-3 py-1.5 rounded-full bg-charcoal-slate border border-outline-dark hover:border-bronze-gold font-extrabold text-[11px] sm:text-xs text-pure-white">شورتات</a>
      <a href="#womens-compression" class="px-3 py-1.5 rounded-full bg-charcoal-slate border border-outline-dark hover:border-bronze-gold font-extrabold text-[11px] sm:text-xs text-pure-white">استريتشات</a>
      ${customLinks}
      <a href="#about-contact" class="px-3 py-1.5 rounded-full bg-charcoal-slate border border-outline-dark hover:border-bronze-gold font-extrabold text-[11px] sm:text-xs text-pure-white">تواصل معنا</a>
      <a href="login.html" class="px-3 py-1.5 rounded-full bg-bronze-gold/15 border border-bronze-gold/50 font-black text-[11px] sm:text-xs text-bronze-gold">Dashboard</a>
    `;
  }

  // Filter Bar Pills
  const filterContainer = document.getElementById("filter-pills-container");
  if (filterContainer) {
    const baseBtns = [
      { id: "all", label: "الكل" },
      { id: "offers", label: "العروض والخصومات" },
      { id: "mens", label: "رجالي / شبابي" },
      { id: "womens", label: "حريمي" },
      { id: "tees", label: "تيشيرتات" },
      { id: "shorts", label: "شورتات مخططة" },
      { id: "leggings", label: "استريتشات" },
      ...customCats.map((c) => ({ id: c.id, label: c.name })),
      { id: "new", label: "وصلنا حديثاً" }
    ];

    filterContainer.innerHTML = baseBtns
      .map((btn) => {
        const active = activeFilter === btn.id;
        const cls = active
          ? "filter-pill-btn shrink-0 px-4 py-2 rounded-full gold-gradient-btn font-extrabold text-xs"
          : btn.id === "offers"
          ? "filter-pill-btn shrink-0 px-4 py-2 rounded-full bg-crimson-accent/20 text-pure-white border border-crimson-accent font-extrabold text-xs"
          : "filter-pill-btn shrink-0 px-4 py-2 rounded-full bg-charcoal-slate text-pure-white border border-outline-dark font-bold text-xs";
        return `<button type="button" data-filter-cat="${btn.id}" class="${cls}">${btn.label}</button>`;
      })
      .join("");
  }
}

function initCategoryFilterControls() {
  const searchInput = document.getElementById("catalog-search-input");

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter-cat]");
    if (!btn) return;
    activeFilter = btn.dataset.filterCat;
    renderDynamicCategoryNavAndFilters();
    renderFilteredExplorerGrid(searchInput?.value || "");
    if (activeFilter !== "all") {
      document.getElementById("catalog-explorer")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      renderFilteredExplorerGrid(searchInput.value);
    });
  }
}

/* ============================================================================
   3. AUTOMATIC ACTIVE OFFERS & DISCOUNTS SECTION
   ============================================================================ */

function renderActiveOffersSection() {
  const section = document.getElementById("active-offers-section");
  const bannersEl = document.getElementById("active-offers-banners");
  const gridEl = document.getElementById("active-offers-products-grid");
  if (!section || !bannersEl || !gridEl) return;

  const activeOffers = allOffers.filter((o) => isOfferCurrentlyActive(o));
  const discountedProducts = allProducts.filter(
    (p) => computeEffectivePricing(p, allOffers).appliedOffer !== null
  );

  if (activeOffers.length === 0 && discountedProducts.length === 0) {
    section.hidden = true;
    return;
  }

  section.hidden = false;

  bannersEl.innerHTML = activeOffers
    .map((o) => {
      const valueTag =
        o.discountType === "percent"
          ? `خصم ${Number(o.discountValue)}%`
          : `خصم ${Number(o.discountValue)} EGP`;
      const endLabel = o.endDate
        ? `ساري حتى: ${new Date(o.endDate).toLocaleDateString("ar-EG")}`
        : "لفترة محدودة";
      return `
        <div class="rounded-2xl overflow-hidden bg-obsidian border border-crimson-accent/60 p-4 flex items-center justify-between gap-4">
          ${
            o.bannerImage
              ? `<img src="${o.bannerImage}" alt="${o.title}" class="w-20 h-20 rounded-xl object-cover shrink-0 border border-outline-dark">`
              : `<div class="w-16 h-16 rounded-xl bg-crimson-accent text-pure-white flex items-center justify-center font-black text-sm shrink-0">${valueTag}</div>`
          }
          <div class="flex-1 text-right">
            <div class="flex flex-wrap items-center gap-2 mb-1">
              <span class="px-2.5 py-0.5 rounded-full bg-crimson-accent text-pure-white font-black text-[11px]">${valueTag}</span>
              <span class="text-[11px] font-bold text-bronze-gold">${endLabel}</span>
            </div>
            <h3 class="font-black text-lg text-pure-white">${o.title}</h3>
            ${o.description ? `<p class="font-bold text-xs text-muted-on-dark mt-0.5">${o.description}</p>` : ""}
          </div>
        </div>
      `;
    })
    .join("");

  gridEl.innerHTML = discountedProducts.map((p) => buildProductCardHTML(p, "dark")).join("");
}

/* ============================================================================
   4. PRODUCT CARDS RENDERING (Auto-applies Active Offer Discounts!)
   ============================================================================ */

function getSelectionForProduct(product) {
  if (!cardSelections.has(product.id)) {
    const firstColor = product.colors?.[0] || {
      name: "أسود فحمي",
      image: product.image,
      imgVariantClass: ""
    };
    cardSelections.set(product.id, {
      colorName: firstColor.name,
      image: firstColor.image || product.image,
      imgVariantClass: firstColor.imgVariantClass || "",
      size:
        globalRecommendedSize && product.sizes?.includes(globalRecommendedSize)
          ? globalRecommendedSize
          : product.defaultSize || product.sizes?.[0] || "M"
    });
  }
  return cardSelections.get(product.id);
}

function buildProductCardHTML(product, theme = "light") {
  const sel = getSelectionForProduct(product);
  const pricing = computeEffectivePricing(product, allOffers);
  const isDark = theme === "dark";
  const stockNum = Number(product.stock ?? 20);
  const isOutOfStock = stockNum <= 0;

  const cardSurface = isDark
    ? "bg-charcoal-slate text-pure-white border-outline-dark product-card-dark"
    : "bg-pure-white text-obsidian border-outline-light product-card-light";
  const imgBg = isDark ? "bg-obsidian" : "bg-surface-soft";
  const mutedText = isDark ? "text-muted-on-dark" : "text-muted-on-light";
  const badgeStyle =
    pricing.appliedOffer
      ? "bg-crimson-accent text-pure-white"
      : product.badgeTone === "olive"
      ? "bg-olive-badge text-pure-white"
      : "bg-crimson-accent text-pure-white";

  const displayBadge = pricing.discountLabel
    ? `${pricing.appliedOffer ? "عرض " : ""}${pricing.discountLabel}`
    : product.badge || "";

  const swatchesHTML = (product.colors || [])
    .map((c) => {
      const isSelected = c.name === sel.colorName;
      const activeRing = isSelected
        ? isDark
          ? "is-active-dark"
          : "is-active-light"
        : isDark
        ? "border border-outline-dark"
        : "border border-outline-light";
      return `
        <button
          type="button"
          data-swatch-product="${product.id}"
          data-color-name="${c.name}"
          data-color-image="${c.image || product.image}"
          data-color-variant="${c.imgVariantClass || ""}"
          aria-label="${c.name}"
          title="${c.name}"
          class="swatch-btn w-7 h-7 rounded-full ${c.swatchClass || ""} ${activeRing}"
          style="${!c.swatchClass && c.hex ? `background-color:${c.hex}` : ""}"
        ></button>
      `;
    })
    .join("");

  const sizesHTML = (product.sizes || ["S", "M", "L", "XL"])
    .map((sz) => {
      const isSelected = sz === sel.size;
      const activeClass = isSelected
        ? isDark
          ? "is-selected-dark"
          : "is-selected-light"
        : isDark
        ? "bg-obsidian text-muted-on-dark border-outline-dark hover:border-bronze-gold"
        : "bg-surface-soft text-obsidian border-outline-light hover:border-obsidian";
      return `
        <button
          type="button"
          data-size-product="${product.id}"
          data-size-val="${sz}"
          dir="ltr"
          class="size-pill-btn min-w-9 h-8 px-2.5 rounded-lg border text-xs ${activeClass}"
        >${sz}</button>
      `;
    })
    .join("");

  const ctaClasses = isOutOfStock
    ? "bg-outline-dark text-muted-on-dark cursor-not-allowed font-bold"
    : isDark
    ? "gold-gradient-btn"
    : "bg-obsidian text-pure-white hover:bg-bronze-gold hover:text-obsidian font-extrabold";

  return `
    <article
      data-product-card="${product.id}"
      data-theme="${theme}"
      class="product-card h-full ${cardSurface} border p-4 flex flex-col justify-between gap-4"
    >
      <div class="flex flex-col gap-3.5">
        <div class="product-img-wrap relative ${imgBg}">
          <a href="product.html?id=${encodeURIComponent(product.id)}" class="block">
            <img
              data-card-img="${product.id}"
              src="${sel.image || product.image}"
              alt="${product.name}"
              class="w-full h-72 sm:h-80 object-cover ${sel.imgVariantClass} ${isOutOfStock ? "opacity-55 grayscale" : ""}"
              loading="lazy"
            >
          </a>
          <button
            type="button"
            data-quick-view="${product.id}"
            aria-label="معاينة سريعة"
            class="absolute top-3 left-3 w-9 h-9 rounded-full bg-obsidian/80 text-pure-white hover:bg-bronze-gold hover:text-obsidian flex items-center justify-center transition-colors"
          >
            <span class="material-symbols-outlined text-lg">visibility</span>
          </button>
        </div>

        <div class="flex items-center justify-between gap-2">
          ${
            displayBadge
              ? `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full ${badgeStyle} font-extrabold text-[11px]">${displayBadge}</span>`
              : `<span></span>`
          }
          <span class="inline-flex items-center gap-1 font-bold text-[11px] ${
            isOutOfStock
              ? "text-crimson-accent"
              : isDark
              ? "text-bronze-gold"
              : "text-olive-badge"
          }">
            <span class="material-symbols-outlined text-sm">${isOutOfStock ? "block" : "local_shipping"}</span>
            <span>${isOutOfStock ? "نفد المخزون" : stockNum <= 5 ? `متبقي ${stockNum} فقط` : "توصيل لباب البيت"}</span>
          </span>
        </div>

        <header class="flex flex-col gap-1">
          <div class="flex items-start justify-between gap-3">
            <a href="product.html?id=${encodeURIComponent(product.id)}" class="hover:text-bronze-gold transition-colors text-right">
              <h3 class="font-extrabold text-lg leading-snug">${product.name}</h3>
            </a>
            <div class="text-left shrink-0 flex flex-col items-end">
              <div class="text-lg ${isDark ? "text-bronze-gold" : "text-crimson-accent"}">
                ${formatPriceHTML(pricing.effectivePrice)}
              </div>
              ${
                pricing.hasDiscount
                  ? `<span dir="ltr" class="text-[11px] font-bold line-through ${mutedText}">${formatPriceEGP(pricing.originalPrice)}</span>`
                  : ""
              }
            </div>
          </div>
          <p class="font-semibold text-xs ${mutedText} text-right">${product.subtitle || ""}</p>
        </header>

        <div class="flex items-center justify-between gap-2 pt-1 border-t ${isDark ? "border-outline-dark" : "border-outline-light"}">
          <div class="flex items-center gap-2" role="group" aria-label="اختيار اللون">
            ${swatchesHTML}
          </div>
          <span data-card-color-label="${product.id}" class="font-bold text-xs ${mutedText}">${sel.colorName}</span>
        </div>

        <div class="flex items-center justify-between gap-2">
          <span class="font-extrabold text-xs ${mutedText}">المقاس:</span>
          <div class="flex flex-wrap items-center justify-end gap-1.5">
            ${sizesHTML}
          </div>
        </div>
      </div>

      <footer class="flex items-center gap-2 pt-1">
        <button
          type="button"
          data-quick-add="${product.id}"
          ${isOutOfStock ? "disabled" : ""}
          class="inline-flex items-center justify-center gap-2 flex-1 px-4 py-3 rounded-xl ${ctaClasses} text-sm transition-all"
        >
          <span class="material-symbols-outlined text-lg" aria-hidden="true">${isOutOfStock ? "inventory_2" : "add_shopping_cart"}</span>
          <span>${isOutOfStock ? "نفد المخزون" : "أضف للسلة"}</span>
        </button>
        <a
          href="product.html?id=${encodeURIComponent(product.id)}"
          class="inline-flex items-center justify-center px-3.5 py-3 rounded-xl border ${
            isDark
              ? "border-outline-dark text-pure-white hover:border-bronze-gold"
              : "border-outline-light text-obsidian hover:border-obsidian"
          } font-extrabold text-xs transition-colors"
        >
          التفاصيل
        </a>
      </footer>
    </article>
  `;
}

function renderAllProductSections() {
  const teesGrid = document.getElementById("tees-products-grid");
  const shortsGrid = document.getElementById("shorts-products-grid");
  const leggingsGrid = document.getElementById("leggings-products-grid");
  const customContainer = document.getElementById("custom-categories-sections");

  const tees = allProducts.filter((p) => p.category === "tees");
  const shorts = allProducts.filter((p) => p.category === "shorts");
  const leggings = allProducts.filter((p) => p.category === "leggings");

  if (teesGrid) teesGrid.innerHTML = tees.map((p) => buildProductCardHTML(p, "light")).join("");
  if (shortsGrid) shortsGrid.innerHTML = shorts.map((p) => buildProductCardHTML(p, "light")).join("");
  if (leggingsGrid) leggingsGrid.innerHTML = leggings.map((p) => buildProductCardHTML(p, "dark")).join("");

  // Render any custom categories added from Dashboard (e.g., أحذية رياضية، أطقم، إكسسوارات)
  if (customContainer) {
    const customCats = allCategories.filter(
      (c) => c.active !== false && c.showOnHome !== false && !["tees", "shorts", "leggings"].includes(c.id)
    );

    customContainer.innerHTML = customCats
      .map((cat) => {
        const catProducts = allProducts.filter((p) => p.category === cat.id);
        const theme = cat.sectionTheme || "light";
        const isDark = theme === "dark";
        const bgClass =
          theme === "dark"
            ? "bg-obsidian text-pure-white border-t border-outline-dark"
            : theme === "sand"
            ? "bg-warm-sand text-obsidian"
            : "bg-pure-white text-obsidian";
        const badgeClass =
          theme === "dark"
            ? "bg-charcoal-slate luxury-gold-border text-bronze-gold"
            : theme === "sand"
            ? "bg-pure-white text-crimson-accent"
            : "bg-warm-sand text-crimson-accent";
        const mutedClass = isDark ? "text-muted-on-dark" : "text-muted-on-light";

        return `
          <section id="cat-section-${encodeURIComponent(cat.id)}" class="${bgClass} py-12 sm:py-16">
            <div class="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col gap-8">
              <div class="text-center max-w-xl mx-auto flex flex-col items-center gap-2">
                <span class="px-3.5 py-1 rounded-full ${badgeClass} font-extrabold text-xs">${cat.badgeText || cat.name}</span>
                <h2 class="font-black text-2xl sm:text-4xl">${cat.name}</h2>
                ${cat.description ? `<p class="font-bold text-xs sm:text-sm ${mutedClass}">${cat.description}</p>` : ""}
              </div>
              ${
                catProducts.length > 0
                  ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">${catProducts
                      .map((p) => buildProductCardHTML(p, isDark ? "dark" : "light"))
                      .join("")}</div>`
                  : `<div class="rounded-2xl ${isDark ? "bg-charcoal-slate border-outline-dark" : "bg-surface-soft border-outline-light"} border p-8 text-center">
                      ${cat.image ? `<img src="${cat.image}" alt="${cat.name}" class="w-32 h-32 mx-auto rounded-2xl object-cover mb-3 border border-outline-dark/30">` : ""}
                      <p class="font-extrabold text-base">قريباً سيتم إضافة منتجات قسم ${cat.name}</p>
                    </div>`
              }
            </div>
          </section>
        `;
      })
      .join("");
  }

  renderFilteredExplorerGrid(document.getElementById("catalog-search-input")?.value || "");
}

function renderFilteredExplorerGrid(searchQuery = "") {
  const explorerWrap = document.getElementById("catalog-explorer-results-wrap");
  const explorerGrid = document.getElementById("catalog-explorer-grid");
  const explorerCount = document.getElementById("catalog-explorer-count");
  if (!explorerWrap || !explorerGrid) return;

  const q = searchQuery.trim().toLowerCase();
  const shouldShowExplorer = activeFilter !== "all" || q.length > 0;

  if (!shouldShowExplorer) {
    explorerWrap.hidden = true;
    return;
  }

  const filtered = allProducts.filter((p) => {
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.subtitle || "").toLowerCase().includes(q) ||
      (p.colors || []).some((c) => c.name.toLowerCase().includes(q));

    if (!matchesSearch) return false;
    if (activeFilter === "all") return true;
    if (activeFilter === "offers") return computeEffectivePricing(p, allOffers).hasDiscount;
    if (activeFilter === "mens") return p.gender === "mens";
    if (activeFilter === "womens") return p.gender === "womens";
    if (activeFilter === "new") return Boolean(p.isNew);
    return p.category === activeFilter;
  });

  explorerWrap.hidden = false;
  if (explorerCount) explorerCount.textContent = `${filtered.length} قطعة متاحة`;

  if (filtered.length === 0) {
    explorerGrid.innerHTML = `
      <div class="col-span-full rounded-2xl bg-charcoal-slate border border-outline-dark p-8 text-center">
        <p class="font-extrabold text-lg text-pure-white">لا توجد قطع مطابقة لبحثك حالياً</p>
        <p class="font-semibold text-sm text-muted-on-dark mt-1">جرب اختيار قسم آخر أو مسح كلمة البحث.</p>
      </div>
    `;
  } else {
    explorerGrid.innerHTML = filtered.map((p) => buildProductCardHTML(p, "dark")).join("");
  }
}

// Global Click Delegation
document.addEventListener("click", (e) => {
  const swatchBtn = e.target.closest("[data-swatch-product]");
  if (swatchBtn) {
    const prodId = swatchBtn.dataset.swatchProduct;
    const product = allProducts.find((p) => p.id === prodId);
    if (!product) return;

    const sel = getSelectionForProduct(product);
    sel.colorName = swatchBtn.dataset.colorName;
    sel.image = swatchBtn.dataset.colorImage || product.image;
    sel.imgVariantClass = swatchBtn.dataset.colorVariant || "";

    document.querySelectorAll(`[data-product-card="${prodId}"]`).forEach((card) => {
      const isDark = card.dataset.theme === "dark";
      const img = card.querySelector(`[data-card-img="${prodId}"]`);
      if (img) {
        img.src = sel.image;
        img.className = `w-full h-72 sm:h-80 object-cover ${sel.imgVariantClass}`;
      }
      const label = card.querySelector(`[data-card-color-label="${prodId}"]`);
      if (label) label.textContent = sel.colorName;

      card.querySelectorAll("[data-swatch-product]").forEach((s) => {
        s.classList.remove("is-active-light", "is-active-dark", "border", "border-outline-light", "border-outline-dark");
        if (s.dataset.colorName === sel.colorName) {
          s.classList.add(isDark ? "is-active-dark" : "is-active-light");
        } else {
          s.classList.add("border", isDark ? "border-outline-dark" : "border-outline-light");
        }
      });
    });
    return;
  }

  const sizeBtn = e.target.closest("[data-size-product]");
  if (sizeBtn) {
    const prodId = sizeBtn.dataset.sizeProduct;
    const product = allProducts.find((p) => p.id === prodId);
    if (!product) return;

    const sel = getSelectionForProduct(product);
    sel.size = sizeBtn.dataset.sizeVal;

    document.querySelectorAll(`[data-product-card="${prodId}"]`).forEach((card) => {
      const isDark = card.dataset.theme === "dark";
      card.querySelectorAll("[data-size-product]").forEach((b) => {
        const active = b.dataset.sizeVal === sel.size;
        b.className = `size-pill-btn min-w-9 h-8 px-2.5 rounded-lg border text-xs ${
          active
            ? isDark
              ? "is-selected-dark"
              : "is-selected-light"
            : isDark
            ? "bg-obsidian text-muted-on-dark border-outline-dark hover:border-bronze-gold"
            : "bg-surface-soft text-obsidian border-outline-light hover:border-obsidian"
        }`;
      });
    });
    return;
  }

  const addBtn = e.target.closest("[data-quick-add]");
  if (addBtn && !addBtn.disabled) {
    const prodId = addBtn.dataset.quickAdd;
    const product = allProducts.find((p) => p.id === prodId);
    if (!product) return;
    const sel = getSelectionForProduct(product);
    const pricing = computeEffectivePricing(product, allOffers);

    addItemToCart({
      productId: product.id,
      name: product.name,
      price: pricing.effectivePrice,
      color: sel.colorName,
      size: sel.size,
      image: sel.image || product.image,
      qty: 1
    });

    showToast(`تمت إضافة "${product.name}" (${sel.size}) للسلة`);
    cartController?.openCartDrawer();
    return;
  }

  const qvBtn = e.target.closest("[data-quick-view]");
  if (qvBtn) {
    const prodId = qvBtn.dataset.quickView;
    const product = allProducts.find((p) => p.id === prodId);
    if (product) openQuickViewModal(product);
  }
});

/* ============================================================================
   5. SIZE FINDER & COMPLETE THE LOOK BUNDLE
   ============================================================================ */

function initSizeFinderWidget() {
  const heightInput = document.getElementById("height-input");
  const weightInput = document.getElementById("weight-input");
  const heightVal = document.getElementById("height-val");
  const weightVal = document.getElementById("weight-val");
  const sizePill = document.getElementById("recommended-size-pill");
  const applySizeBtn = document.getElementById("apply-recommended-size-btn");

  if (!heightInput || !weightInput || !sizePill) return;

  function updateCalc() {
    const h = Number(heightInput.value);
    const w = Number(weightInput.value);
    if (heightVal) heightVal.textContent = `${h} cm`;
    if (weightVal) weightVal.textContent = `${w} kg`;
    const rec = calculateRecommendedSize(h, w);
    sizePill.dataset.recommendedSize = rec;
    sizePill.innerHTML = `المقاس المقترح: <strong dir="ltr">${rec}</strong>`;
  }

  heightInput.addEventListener("input", updateCalc);
  weightInput.addEventListener("input", updateCalc);
  updateCalc();

  applySizeBtn?.addEventListener("click", () => {
    const rec = sizePill.dataset.recommendedSize || "M";
    globalRecommendedSize = rec;
    allProducts.forEach((p) => {
      if (p.sizes?.includes(rec)) {
        getSelectionForProduct(p).size = rec;
      }
    });
    renderAllProductSections();
    showToast(`تم اختيار المقاس ${rec} تلقائياً على جميع المنتجات`);
  });
}

function renderCompleteTheLookBanner() {
  const container = document.getElementById("complete-the-look-card");
  if (!container || allProducts.length === 0) return;

  const tee = allProducts.find((p) => p.id === "sand-street-tee") || allProducts[0];
  const shorts =
    allProducts.find((p) => p.id === "arkan-striped-white") ||
    allProducts.find((p) => p.category === "shorts") ||
    allProducts[1];

  if (!tee || !shorts) return;

  const p1 = computeEffectivePricing(tee, allOffers).effectivePrice;
  const p2 = computeEffectivePricing(shorts, allOffers).effectivePrice;
  const discountPct = Number(storeSettings.bundleDiscountPercent || 15);
  const originalSum = p1 + p2;
  const bundlePrice = Math.round(originalSum * (1 - discountPct / 100));
  const selectedSize = globalRecommendedSize || "M";

  container.innerHTML = `
    <div class="flex flex-col gap-2 text-center sm:text-right">
      <span class="font-extrabold text-xs text-crimson-accent">عرض أكمل الإطلالة · خصم ${discountPct}% + توصيل سريع</span>
      <h3 class="font-black text-xl text-obsidian">${tee.name} + ${shorts.name}</h3>
      <p class="font-bold text-sm text-muted-on-light">
        احصل على الطقم الكامل معاً بسعر
        <strong dir="ltr" class="text-crimson-accent font-black">${formatPriceEGP(bundlePrice)}</strong>
        بدلاً من <span dir="ltr" class="line-through">${formatPriceEGP(originalSum)}</span>
      </p>
    </div>
    <button
      type="button"
      id="add-complete-bundle-btn"
      class="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-obsidian text-pure-white font-extrabold text-sm hover:bg-crimson-accent transition-colors"
    >
      <span class="material-symbols-outlined text-lg">local_mall</span>
      <span>اطلب الطقم ·</span>
      <span dir="ltr" class="font-black text-bronze-gold">${formatPriceEGP(bundlePrice)}</span>
    </button>
  `;

  document.getElementById("add-complete-bundle-btn")?.addEventListener("click", () => {
    const discountedTee = Math.round(p1 * (1 - discountPct / 100));
    const discountedShorts = bundlePrice - discountedTee;

    addItemToCart({
      productId: tee.id,
      name: `${tee.name} (عرض الطقم)`,
      price: discountedTee,
      color: tee.colors?.[0]?.name || "بيج رملي",
      size: selectedSize,
      image: tee.image,
      qty: 1
    });
    addItemToCart({
      productId: shorts.id,
      name: `${shorts.name} (عرض الطقم)`,
      price: discountedShorts,
      color: shorts.colors?.[0]?.name || "أسود / خط أبيض",
      size: selectedSize,
      image: shorts.image,
      qty: 1
    });

    showToast(`تمت إضافة الطقم الكامل بخصم ${discountPct}% إلى السلة`);
    cartController?.openCartDrawer();
  });
}

/* ============================================================================
   6. REVIEWS & CUSTOMER CONTACT SECTION
   ============================================================================ */

function initReviewsAndContactSection() {
  const reviewsGrid = document.getElementById("store-reviews-grid");
  if (reviewsGrid) {
    subscribeToReviews((reviews) => {
      reviewsGrid.innerHTML = reviews
        .map(
          (r) => `
          <div class="rounded-2xl bg-charcoal-slate border border-outline-dark p-5 flex flex-col justify-between gap-3 text-right">
            <div class="flex flex-col gap-2">
              <div class="flex items-center justify-between">
                <span class="text-bronze-gold text-base tracking-wider">${"★".repeat(Math.min(5, Number(r.rating || 5)))}</span>
                <span class="px-2.5 py-0.5 rounded-full bg-obsidian border border-outline-dark text-[11px] font-bold text-warm-sand">عميل موثق</span>
              </div>
              <p class="font-bold text-sm text-pure-white leading-relaxed">"${r.comment}"</p>
            </div>
            <div class="border-t border-outline-dark pt-2.5 flex items-center justify-between text-xs">
              <strong class="font-extrabold text-bronze-gold">${r.name}</strong>
              <span class="text-muted-on-dark font-semibold">${r.itemBought || ""}</span>
            </div>
          </div>
        `
        )
        .join("");
    });
  }

  const contactForm = document.getElementById("customer-contact-form");
  if (contactForm) {
    contactForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("contact-name")?.value?.trim() || "";
      const phone = document.getElementById("contact-phone")?.value?.trim() || "";
      const message = document.getElementById("contact-message")?.value?.trim() || "";

      if (name.length < 2 || phone.length < 10 || message.length < 3) {
        showToast("يرجى ملء الاسم ورقم الموبايل والرسالة", "error");
        return;
      }

      const submitBtn = document.getElementById("contact-submit-btn");
      if (submitBtn) submitBtn.disabled = true;

      try {
        await submitCustomerMessageToFirebase({
          name,
          phone,
          subject: "رسالة من صفحة المتجر",
          message
        });

        const waTarget = toEgyptWhatsAppNumber(storeSettings.whatsappNumber || OWNER_WHATSAPP_INTL);
        const waText = `*رسالة جديدة لمتجر RAOUF Store*\n*الاسم:* ${name}\n*الموبايل:* ${phone}\n*الرسالة:* ${message}`;
        contactForm.reset();
        showToast("تم إرسال رسالتك إلى لوحة التحكم، وجاري فتح واتساب للتواصل الفوري!");
        window.open(`https://wa.me/${waTarget}?text=${encodeURIComponent(waText)}`, "_blank", "noopener");
      } catch (_) {
        showToast("حدث خطأ بسيط، يمكنك مراسلتنا مباشرة عبر زر واتساب", "error");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }
}

/* ============================================================================
   7. MACRO ZOOM & QUICK-VIEW MODAL
   ============================================================================ */

function initMacroZoomShowcase() {
  const zoomWrap = document.getElementById("shorts-zoom-showcase");
  zoomWrap?.addEventListener("click", () => zoomWrap.classList.toggle("is-zoomed"));
}

function initQuickViewModal() {
  const modal = document.getElementById("quick-view-modal");
  const closeBtn = document.getElementById("close-quick-view-btn");
  if (!modal) return;

  function close() {
    modal.classList.remove("is-open");
    setTimeout(() => {
      if (!modal.classList.contains("is-open")) modal.hidden = true;
    }, 200);
  }

  closeBtn?.addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
}

function openQuickViewModal(product) {
  const modal = document.getElementById("quick-view-modal");
  const body = document.getElementById("quick-view-body");
  if (!modal || !body) return;

  const pricing = computeEffectivePricing(product, allOffers);

  trackEvent("view_item", {
    currency: "EGP",
    value: pricing.effectivePrice,
    items: [{ item_id: product.id, item_name: product.name }]
  });

  const sel = getSelectionForProduct(product);
  const qvState = {
    colorName: sel.colorName,
    image: sel.image || product.image,
    imgVariantClass: sel.imgVariantClass || "",
    size: sel.size
  };

  function renderModalContent() {
    body.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        <div class="md:col-span-6 rounded-2xl overflow-hidden bg-obsidian border border-outline-dark">
          <img src="${qvState.image}" alt="${product.name}" class="w-full h-72 sm:h-80 object-cover ${qvState.imgVariantClass}">
        </div>
        <div class="md:col-span-6 flex flex-col gap-3.5 text-right">
          <div class="flex items-center justify-between">
            <span class="inline-flex items-center gap-1 text-xs font-extrabold text-bronze-gold">
              <span class="material-symbols-outlined text-base">local_shipping</span>
              <span>توصيل سريع خلال 24-48 ساعة</span>
            </span>
            <span dir="ltr" class="font-mono text-xs text-muted-on-dark">${product.sku || ""}</span>
          </div>

          <h3 class="font-black text-2xl text-pure-white">${product.name}</h3>
          <div class="flex items-baseline gap-2.5">
            <div class="text-2xl text-bronze-gold">${formatPriceHTML(pricing.effectivePrice)}</div>
            ${pricing.hasDiscount ? `<span dir="ltr" class="text-sm font-bold line-through text-muted-on-dark">${formatPriceEGP(pricing.originalPrice)}</span>` : ""}
          </div>
          <p class="font-semibold text-sm text-muted-on-dark leading-relaxed">${product.description || product.subtitle || ""}</p>

          <div class="flex items-center justify-between border-t border-outline-dark pt-3">
            <span class="font-bold text-xs text-muted-on-dark">اللون: <strong class="text-pure-white">${qvState.colorName}</strong></span>
            <div class="flex items-center gap-2">
              ${(product.colors || [])
                .map(
                  (c) => `
                  <button
                    type="button"
                    data-qv-color="${c.name}"
                    data-qv-img="${c.image || product.image}"
                    data-qv-variant="${c.imgVariantClass || ""}"
                    class="swatch-btn w-7 h-7 rounded-full ${c.swatchClass || ""} ${
                    c.name === qvState.colorName ? "is-active-dark" : "border border-outline-dark"
                  }"
                    style="${!c.swatchClass && c.hex ? `background-color:${c.hex}` : ""}"
                  ></button>
                `
                )
                .join("")}
            </div>
          </div>

          <div class="flex items-center justify-between">
            <span class="font-bold text-xs text-muted-on-dark">المقاس:</span>
            <div class="flex flex-wrap gap-1.5" dir="ltr">
              ${(product.sizes || ["S", "M", "L", "XL"])
                .map(
                  (sz) => `
                  <button
                    type="button"
                    data-qv-size="${sz}"
                    class="size-pill-btn min-w-10 h-9 px-3 rounded-lg border text-xs ${
                      sz === qvState.size ? "is-selected-dark" : "bg-obsidian text-muted-on-dark border-outline-dark"
                    }"
                  >${sz}</button>
                `
                )
                .join("")}
            </div>
          </div>

          <div class="flex gap-2 pt-2">
            <button
              type="button"
              id="qv-add-to-cart-btn"
              class="flex-1 py-3.5 px-5 rounded-full gold-gradient-btn text-sm flex items-center justify-center gap-2"
            >
              <span class="material-symbols-outlined text-lg">add_shopping_cart</span>
              <span>أضف للسلة ·</span>
              <span dir="ltr">${formatPriceEGP(pricing.effectivePrice)}</span>
            </button>
          </div>
        </div>
      </div>
    `;

    body.querySelectorAll("[data-qv-color]").forEach((btn) => {
      btn.addEventListener("click", () => {
        qvState.colorName = btn.dataset.qvColor;
        qvState.image = btn.dataset.qvImg;
        qvState.imgVariantClass = btn.dataset.qvVariant || "";
        renderModalContent();
      });
    });

    body.querySelectorAll("[data-qv-size]").forEach((btn) => {
      btn.addEventListener("click", () => {
        qvState.size = btn.dataset.qvSize;
        renderModalContent();
      });
    });

    document.getElementById("qv-add-to-cart-btn")?.addEventListener("click", () => {
      addItemToCart({
        productId: product.id,
        name: product.name,
        price: pricing.effectivePrice,
        color: qvState.colorName,
        size: qvState.size,
        image: qvState.image,
        qty: 1
      });
      modal.classList.remove("is-open");
      modal.hidden = true;
      showToast(`تمت إضافة "${product.name}" إلى السلة`);
      cartController?.openCartDrawer();
    });
  }

  renderModalContent();
  modal.hidden = false;
  requestAnimationFrame(() => modal.classList.add("is-open"));
}

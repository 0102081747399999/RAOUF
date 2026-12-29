/**
 * ARKAN | أركان — Main Storefront Controller (index.html)
 * Renders live products from Firebase Firestore, interactive swatches, size finder,
 * Complete the Look bundle, category filtering, and quick-view product modal.
 */
import {
  subscribeToProducts,
  subscribeToSettings,
  subscribeToFirebaseStatus,
  addItemToCart,
  getCachedSettings
} from "./data-service.js";
import {
  initSharedCartAndTracking,
  formatPriceAr,
  calculateRecommendedSize,
  showToast
} from "./cart-drawer.js";
import { trackEvent } from "./firebase-config.js";

let allProducts = [];
let activeFilter = "all";
let globalRecommendedSize = null;
let storeSettings = getCachedSettings();
let cartController = null;

// Track currently selected color & size per product card
const cardSelections = new Map();

document.addEventListener("DOMContentLoaded", () => {
  cartController = initSharedCartAndTracking();
  initMobileNav();
  initFirebaseStatusIndicator();
  initCategoryFilterControls();
  initSizeFinderWidget();
  initMacroZoomShowcase();
  initQuickViewModal();

  subscribeToSettings((settings) => {
    storeSettings = settings;
    renderCompleteTheLookBanner();
  });

  subscribeToProducts((products) => {
    allProducts = products;
    renderAllProductSections();
    renderCompleteTheLookBanner();
  });
});

/* ============================================================================
   1. FIREBASE LIVE STATUS PILL & MOBILE MENU
   ============================================================================ */

function initFirebaseStatusIndicator() {
  const dot = document.getElementById("firebase-live-dot");
  const text = document.getElementById("firebase-live-text");
  if (!dot || !text) return;

  subscribeToFirebaseStatus(({ status }) => {
    if (status === "connected") {
      dot.className = "inline-block w-2 h-2 rounded-full bg-emerald-400";
      text.textContent = "متصل بـ Firebase";
    } else if (status === "rules_needed") {
      dot.className = "inline-block w-2 h-2 rounded-full bg-bronze-gold";
      text.textContent = "Firebase (تفعيل القواعد من الإدارة)";
    } else if (status === "connecting") {
      dot.className = "inline-block w-2 h-2 rounded-full bg-bronze-gold animate-pulse";
      text.textContent = "جاري الاتصال بـ Firebase...";
    } else {
      dot.className = "inline-block w-2 h-2 rounded-full bg-crimson-accent";
      text.textContent = "وضع عدم الاتصال";
    }
  });
}

function initMobileNav() {
  const toggleBtn = document.getElementById("mobile-menu-btn");
  const mobileMenu = document.getElementById("mobile-nav-panel");
  if (!toggleBtn || !mobileMenu) return;

  toggleBtn.addEventListener("click", () => {
    mobileMenu.hidden = !mobileMenu.hidden;
  });

  mobileMenu.querySelectorAll("a, button").forEach((el) => {
    el.addEventListener("click", () => {
      mobileMenu.hidden = true;
    });
  });
}

/* ============================================================================
   2. CATEGORY FILTER BAR & NAVIGATION
   ============================================================================ */

function initCategoryFilterControls() {
  const filterBtns = document.querySelectorAll("[data-filter-cat]");
  const searchInput = document.getElementById("catalog-search-input");

  function setFilter(cat) {
    activeFilter = cat;
    filterBtns.forEach((b) => {
      const isMatch = b.dataset.filterCat === cat;
      if (b.classList.contains("filter-pill-btn")) {
        b.className = isMatch
          ? "filter-pill-btn px-4 py-2 rounded-full bg-bronze-gold text-on-bronze-gold font-label text-xs transition-colors"
          : "filter-pill-btn px-4 py-2 rounded-full bg-charcoal-slate text-on-charcoal-slate border border-outline-dark hover:border-bronze-gold font-label text-xs transition-colors";
      }
    });
    renderFilteredExplorerGrid(searchInput?.value || "");
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.dataset.filterCat;
      setFilter(cat);
      if (cat !== "all") {
        document.getElementById("catalog-explorer")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      renderFilteredExplorerGrid(searchInput.value);
    });
  }
}

/* ============================================================================
   3. PRODUCT CARDS RENDERING (DARK & LIGHT HIGH-CONTRAST SECTIONS)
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
      size: globalRecommendedSize && product.sizes?.includes(globalRecommendedSize)
        ? globalRecommendedSize
        : product.defaultSize || product.sizes?.[0] || "M"
    });
  }
  return cardSelections.get(product.id);
}

function buildProductCardHTML(product, theme = "light") {
  const sel = getSelectionForProduct(product);
  const isDark = theme === "dark";

  const cardSurface = isDark
    ? "bg-charcoal-slate text-on-charcoal-slate border-outline-dark"
    : "bg-pure-white text-on-pure-white border-outline-light";
  const imgBg = isDark ? "bg-obsidian" : "bg-surface-soft";
  const mutedText = isDark ? "text-muted-on-dark" : "text-muted-on-light";
  const badgeBg =
    product.badgeTone === "olive"
      ? "bg-olive-badge text-on-olive-badge"
      : "bg-crimson-accent text-on-crimson-accent";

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
          class="swatch-btn w-6 h-6 rounded-full ${c.swatchClass || ""} ${activeRing}"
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
        : "bg-pure-white text-muted-on-light border-outline-light hover:border-obsidian";
      return `
        <button
          type="button"
          data-size-product="${product.id}"
          data-size-val="${sz}"
          class="size-pill-btn min-w-8 h-7 px-2 rounded border font-mono text-xs ${activeClass}"
        >${sz}</button>
      `;
    })
    .join("");

  const compressionInfoHTML = product.compressionLevel
    ? `
      <div class="flex items-center justify-between text-xs pt-1 ${mutedText}">
        <span>درجة الدعم: <strong class="${isDark ? "text-bronze-gold" : "text-obsidian"}">${product.compressionLevel}/٥</strong></span>
        <span>المرونة: <strong class="${isDark ? "text-bronze-gold" : "text-obsidian"}">${product.flexibilityLevel || 5}/٥</strong></span>
      </div>
    `
    : "";

  const ctaClasses = isDark
    ? "bg-bronze-gold text-on-bronze-gold hover:bg-warm-sand"
    : "bg-obsidian text-on-obsidian hover:bg-bronze-gold hover:text-on-bronze-gold";

  return `
    <article
      data-product-card="${product.id}"
      data-theme="${theme}"
      class="product-card h-full rounded-lg ${cardSurface} border overflow-hidden p-4 flex flex-col justify-between gap-4"
    >
      <div class="flex flex-col gap-3.5">
        <div class="product-img-wrap relative rounded-md overflow-hidden ${imgBg}">
          <a href="product.html?id=${encodeURIComponent(product.id)}" class="block">
            <img
              data-card-img="${product.id}"
              src="${sel.image}"
              alt="${product.name}"
              class="w-full h-72 object-cover ${sel.imgVariantClass}"
              loading="lazy"
            >
          </a>
          ${
            product.badge
              ? `<span class="absolute top-3 right-3 inline-flex items-center px-2.5 py-1 rounded-full ${badgeBg} font-label text-xs">${product.badge}</span>`
              : ""
          }
          <button
            type="button"
            data-quick-view="${product.id}"
            aria-label="معاينة سريعة للمنتج"
            title="معاينة سريعة"
            class="absolute top-3 left-3 w-9 h-9 rounded-full bg-obsidian/85 text-pure-white hover:bg-bronze-gold hover:text-obsidian flex items-center justify-center transition-colors"
          >
            <span class="material-symbols-outlined text-base">visibility</span>
          </button>
        </div>

        <header class="flex flex-col gap-1">
          <div class="flex items-start justify-between gap-2">
            <a href="product.html?id=${encodeURIComponent(product.id)}" class="hover:text-bronze-gold transition-colors">
              <h3 class="font-title text-lg leading-snug">${product.name}</h3>
            </a>
            <div class="text-left shrink-0">
              <span class="font-title text-base tabular-nums ${isDark ? "text-bronze-gold" : ""}">${formatPriceAr(product.price)}</span>
              ${
                product.oldPrice
                  ? `<span class="block font-body text-xs line-through ${mutedText} tabular-nums">${formatPriceAr(product.oldPrice)}</span>`
                  : ""
              }
            </div>
          </div>
          <p class="font-body text-xs ${mutedText}">${product.subtitle || ""}</p>
          ${compressionInfoHTML}
        </header>

        <!-- Color Swatches -->
        <div class="flex items-center justify-between gap-2 pt-1">
          <div class="flex items-center gap-2" role="group" aria-label="اختيار اللون">
            ${swatchesHTML}
          </div>
          <span data-card-color-label="${product.id}" class="font-label text-xs ${mutedText}">${sel.colorName}</span>
        </div>

        <!-- Quick Size Selector -->
        <div class="flex items-center justify-between gap-2">
          <span class="font-label text-xs ${mutedText}">المقاس:</span>
          <div class="flex flex-wrap items-center gap-1">
            ${sizesHTML}
          </div>
        </div>
      </div>

      <footer class="flex items-center gap-2 pt-1">
        <button
          type="button"
          data-quick-add="${product.id}"
          class="inline-flex items-center justify-center gap-2 flex-1 px-4 py-2.5 rounded-md ${ctaClasses} font-label text-sm transition-colors"
        >
          <span class="material-symbols-outlined text-lg" aria-hidden="true">add_shopping_cart</span>
          <span>إضافة سريعة</span>
        </button>
        <a
          href="product.html?id=${encodeURIComponent(product.id)}"
          class="inline-flex items-center justify-center px-3 py-2.5 rounded-md border ${
            isDark
              ? "border-outline-dark text-muted-on-dark hover:border-bronze-gold hover:text-pure-white"
              : "border-outline-light text-muted-on-light hover:border-obsidian hover:text-obsidian"
          } font-label text-xs transition-colors"
          title="صفحة المنتج الكاملة"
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

  const tees = allProducts.filter((p) => p.category === "tees");
  const shorts = allProducts.filter((p) => p.category === "shorts");
  const leggings = allProducts.filter((p) => p.category === "leggings");

  if (teesGrid) {
    teesGrid.innerHTML = tees.map((p) => buildProductCardHTML(p, "light")).join("");
  }
  if (shortsGrid) {
    shortsGrid.innerHTML = shorts.map((p) => buildProductCardHTML(p, "light")).join("");
  }
  if (leggingsGrid) {
    leggingsGrid.innerHTML = leggings.map((p) => buildProductCardHTML(p, "dark")).join("");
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
    if (activeFilter === "mens") return p.gender === "mens";
    if (activeFilter === "womens") return p.gender === "womens";
    if (activeFilter === "new") return Boolean(p.isNew);
    return p.category === activeFilter;
  });

  explorerWrap.hidden = false;
  if (explorerCount) {
    explorerCount.textContent = `${filtered.length.toLocaleString("ar-EG")} منتج`;
  }

  if (filtered.length === 0) {
    explorerGrid.innerHTML = `
      <div class="col-span-full rounded-lg bg-charcoal-slate border border-outline-dark p-8 text-center">
        <p class="font-title text-lg text-pure-white">لا توجد قطع مطابقة لبحثك حالياً</p>
        <p class="font-body text-sm text-muted-on-dark mt-1">جرب اختيار قسم آخر أو مسح كلمة البحث.</p>
      </div>
    `;
  } else {
    explorerGrid.innerHTML = filtered.map((p) => buildProductCardHTML(p, "dark")).join("");
  }
}

// Global Event Delegation for Swatches, Sizes, Quick-Add & Quick-View across all sections
document.addEventListener("click", (e) => {
  // 1. Color Swatch Click -> Instant Image & Label Update
  const swatchBtn = e.target.closest("[data-swatch-product]");
  if (swatchBtn) {
    const prodId = swatchBtn.dataset.swatchProduct;
    const product = allProducts.find((p) => p.id === prodId);
    if (!product) return;

    const sel = getSelectionForProduct(product);
    sel.colorName = swatchBtn.dataset.colorName;
    sel.image = swatchBtn.dataset.colorImage || product.image;
    sel.imgVariantClass = swatchBtn.dataset.colorVariant || "";

    // Update all rendered instances of this product card on page
    document.querySelectorAll(`[data-product-card="${prodId}"]`).forEach((card) => {
      const isDark = card.dataset.theme === "dark";
      const img = card.querySelector(`[data-card-img="${prodId}"]`);
      if (img) {
        img.src = sel.image;
        img.className = `w-full h-72 object-cover ${sel.imgVariantClass}`;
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

  // 2. Size Pill Click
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
        b.className = `size-pill-btn min-w-8 h-7 px-2 rounded border font-mono text-xs ${
          active
            ? isDark
              ? "is-selected-dark"
              : "is-selected-light"
            : isDark
            ? "bg-obsidian text-muted-on-dark border-outline-dark hover:border-bronze-gold"
            : "bg-pure-white text-muted-on-light border-outline-light hover:border-obsidian"
        }`;
      });
    });
    return;
  }

  // 3. Quick Add to Cart
  const addBtn = e.target.closest("[data-quick-add]");
  if (addBtn) {
    const prodId = addBtn.dataset.quickAdd;
    const product = allProducts.find((p) => p.id === prodId);
    if (!product) return;
    const sel = getSelectionForProduct(product);

    addItemToCart({
      productId: product.id,
      name: product.name,
      price: product.price,
      color: sel.colorName,
      size: sel.size,
      image: sel.image || product.image,
      qty: 1
    });

    showToast(`تمت إضافة "${product.name}" (${sel.colorName} · ${sel.size}) إلى السلة`);
    cartController?.openCartDrawer();
    return;
  }

  // 4. Quick View Modal
  const qvBtn = e.target.closest("[data-quick-view]");
  if (qvBtn) {
    const prodId = qvBtn.dataset.quickView;
    const product = allProducts.find((p) => p.id === prodId);
    if (product) openQuickViewModal(product);
  }
});

/* ============================================================================
   4. INTERACTIVE HEIGHT & WEIGHT SIZE FINDER + COMPLETE THE LOOK BUNDLE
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
    if (heightVal) heightVal.textContent = h.toLocaleString("ar-EG");
    if (weightVal) weightVal.textContent = w.toLocaleString("ar-EG");
    const rec = calculateRecommendedSize(h, w);
    sizePill.dataset.recommendedSize = rec;
    sizePill.textContent = `المقاس المقترح: ${rec}`;
  }

  heightInput.addEventListener("input", updateCalc);
  weightInput.addEventListener("input", updateCalc);
  updateCalc();

  if (applySizeBtn) {
    applySizeBtn.addEventListener("click", () => {
      const rec = sizePill.dataset.recommendedSize || "M";
      globalRecommendedSize = rec;
      allProducts.forEach((p) => {
        if (p.sizes?.includes(rec)) {
          const sel = getSelectionForProduct(p);
          sel.size = rec;
        }
      });
      renderAllProductSections();
      showToast(`تم ضبط المقاس ${rec} تلقائياً على جميع القطع المناسبة لك`);
    });
  }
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

  const discountPct = Number(storeSettings.bundleDiscountPercent || 15);
  const originalSum = Number(tee.price) + Number(shorts.price);
  const bundlePrice = Math.round(originalSum * (1 - discountPct / 100));
  const selectedSize = globalRecommendedSize || "M";

  container.innerHTML = `
    <div class="flex flex-col gap-1.5">
      <span class="font-label text-xs text-crimson-accent">أكمل الإطلالة · تنسيق مقترح بخصم ${discountPct.toLocaleString("ar-EG")}٪</span>
      <h3 class="font-title text-xl text-on-warm-sand">${tee.name} + ${shorts.name}</h3>
      <p class="font-body text-sm text-muted-on-light">
        احصل على الطقم المتناسق لونياً معاً بسعر <strong class="text-obsidian">${formatPriceAr(bundlePrice)}</strong> بدلاً من <span class="line-through">${formatPriceAr(originalSum)}</span>.
      </p>
    </div>
    <button
      type="button"
      id="add-complete-bundle-btn"
      class="shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-obsidian text-on-obsidian font-label text-sm transition-colors hover:bg-bronze-gold hover:text-on-bronze-gold"
    >
      <span class="material-symbols-outlined text-lg">style</span>
      <span>أضف الطقم · ${formatPriceAr(bundlePrice)}</span>
    </button>
  `;

  document.getElementById("add-complete-bundle-btn")?.addEventListener("click", () => {
    const discountedTee = Math.round(tee.price * (1 - discountPct / 100));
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

    showToast("تمت إضافة الطقم المتناسق بالكامل بخصم ١٥٪ إلى السلة");
    cartController?.openCartDrawer();
  });
}

/* ============================================================================
   5. MACRO ZOOM-IN STITCHING SHOWCASE & QUICK-VIEW PRODUCT MODAL
   ============================================================================ */

function initMacroZoomShowcase() {
  const zoomWrap = document.getElementById("shorts-zoom-showcase");
  if (!zoomWrap) return;

  zoomWrap.addEventListener("click", () => {
    zoomWrap.classList.toggle("is-zoomed");
  });

  zoomWrap.addEventListener("mousemove", (e) => {
    if (!zoomWrap.classList.contains("is-zoomed")) return;
    const rect = zoomWrap.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    const img = zoomWrap.querySelector("img");
    if (img) img.style.transformOrigin = `${xPct}% ${yPct}%`;
  });
}

let qvState = null;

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

  trackEvent("view_item", {
    currency: "EGP",
    value: product.price,
    items: [{ item_id: product.id, item_name: product.name }]
  });

  const sel = getSelectionForProduct(product);
  const companion =
    allProducts.find((p) => p.id === product.completeLookId) ||
    allProducts.find((p) => p.category !== product.category);

  qvState = {
    product,
    colorName: sel.colorName,
    image: sel.image || product.image,
    imgVariantClass: sel.imgVariantClass || "",
    size: sel.size
  };

  function renderModalContent() {
    const gallery = Array.from(
      new Set([qvState.image, ...(product.gallery || []), product.image].filter(Boolean))
    );

    body.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <!-- Gallery Column -->
        <div class="md:col-span-6 flex flex-col gap-3">
          <div class="rounded-lg overflow-hidden bg-obsidian border border-outline-dark">
            <img id="qv-main-img" src="${qvState.image}" alt="${product.name}" class="w-full h-80 sm:h-96 object-cover ${qvState.imgVariantClass}">
          </div>
          <div class="flex items-center gap-2 overflow-x-auto pb-1">
            ${gallery
              .map(
                (imgSrc) => `
                <button type="button" data-qv-thumb="${imgSrc}" class="w-16 h-16 rounded-md overflow-hidden border-2 ${
                  imgSrc === qvState.image ? "border-bronze-gold" : "border-outline-dark"
                } shrink-0">
                  <img src="${imgSrc}" alt="" class="w-full h-full object-cover">
                </button>
              `
              )
              .join("")}
          </div>
        </div>

        <!-- Product Info & Controls -->
        <div class="md:col-span-6 flex flex-col gap-4">
          <div class="flex items-center justify-between gap-2">
            <span class="font-mono text-xs text-bronze-gold">${product.sku || product.id.toUpperCase()}</span>
            ${
              product.badge
                ? `<span class="px-2.5 py-0.5 rounded-full bg-crimson-accent text-pure-white font-label text-xs">${product.badge}</span>`
                : ""
            }
          </div>

          <div>
            <h3 class="font-headline text-2xl text-pure-white">${product.name}</h3>
            <p class="font-title text-xl text-bronze-gold tabular-nums mt-1">${formatPriceAr(product.price)}</p>
          </div>

          <p class="font-body text-sm text-muted-on-dark leading-relaxed">${product.description || product.subtitle || ""}</p>

          <div class="rounded-md bg-obsidian border border-outline-dark p-3 text-xs flex flex-col gap-1 text-muted-on-dark">
            <p><strong class="text-pure-white">الخامة:</strong> ${product.fabric || "نسيج رياضي تقني فائق التهوية"}</p>
            <p><strong class="text-pure-white">القصة:</strong> ${product.fitType || "قصة رياضية مدروسة"}</p>
          </div>

          <!-- Color Selector -->
          <div class="flex flex-col gap-2">
            <span class="font-label text-xs text-muted-on-dark">اللون المختار: <strong class="text-pure-white">${qvState.colorName}</strong></span>
            <div class="flex items-center gap-2.5">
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
                  ></button>
                `
                )
                .join("")}
            </div>
          </div>

          <!-- Size Selector -->
          <div class="flex flex-col gap-2">
            <span class="font-label text-xs text-muted-on-dark">المقاس:</span>
            <div class="flex flex-wrap gap-2">
              ${(product.sizes || ["S", "M", "L", "XL"])
                .map(
                  (sz) => `
                  <button
                    type="button"
                    data-qv-size="${sz}"
                    class="size-pill-btn min-w-10 h-9 px-3 rounded-md border font-mono text-xs ${
                      sz === qvState.size
                        ? "is-selected-dark"
                        : "bg-obsidian text-muted-on-dark border-outline-dark hover:border-bronze-gold"
                    }"
                  >${sz}</button>
                `
                )
                .join("")}
            </div>
          </div>

          <div class="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              id="qv-add-to-cart-btn"
              class="flex-1 py-3 px-5 rounded-full bg-bronze-gold text-obsidian font-label text-sm hover:bg-warm-sand transition-colors flex items-center justify-center gap-2"
            >
              <span class="material-symbols-outlined text-lg">add_shopping_cart</span>
              <span>أضف إلى السلة</span>
            </button>
            <a
              href="product.html?id=${encodeURIComponent(product.id)}"
              class="py-3 px-4 rounded-full border border-outline-dark text-pure-white hover:border-bronze-gold font-label text-xs flex items-center gap-1"
            >
              <span>صفحة المنتج</span>
              <span class="material-symbols-outlined text-sm">open_in_new</span>
            </a>
          </div>

          ${
            companion
              ? `
              <div class="rounded-lg bg-warm-sand text-on-warm-sand p-3.5 flex items-center justify-between gap-3 mt-1">
                <div class="flex items-center gap-3 min-w-0">
                  <img src="${companion.image}" alt="${companion.name}" class="w-12 h-14 rounded object-cover border border-outline-light shrink-0">
                  <div class="min-w-0">
                    <span class="font-label text-[11px] text-crimson-accent block">أكمل الإطلالة مع</span>
                    <p class="font-title text-xs truncate">${companion.name}</p>
                    <p class="font-title text-xs text-muted-on-light tabular-nums">${formatPriceAr(companion.price)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  id="qv-add-companion-btn"
                  class="shrink-0 px-3 py-2 rounded-full bg-obsidian text-pure-white font-label text-xs hover:bg-crimson-accent transition-colors"
                >+ أضف معها</button>
              </div>
            `
              : ""
          }
        </div>
      </div>
    `;

    // Wire events inside quick view
    body.querySelectorAll("[data-qv-thumb]").forEach((btn) => {
      btn.addEventListener("click", () => {
        qvState.image = btn.dataset.qvThumb;
        qvState.imgVariantClass = "";
        renderModalContent();
      });
    });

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
        price: product.price,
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

    document.getElementById("qv-add-companion-btn")?.addEventListener("click", () => {
      if (!companion) return;
      addItemToCart({
        productId: product.id,
        name: product.name,
        price: product.price,
        color: qvState.colorName,
        size: qvState.size,
        image: qvState.image,
        qty: 1
      });
      addItemToCart({
        productId: companion.id,
        name: companion.name,
        price: companion.price,
        color: companion.colors?.[0]?.name || "أسود / خط أبيض",
        size: qvState.size,
        image: companion.image,
        qty: 1
      });
      modal.classList.remove("is-open");
      modal.hidden = true;
      showToast("تمت إضافة القطعتين المتناسقتين إلى سلة التسوق");
      cartController?.openCartDrawer();
    });
  }

  renderModalContent();
  modal.hidden = false;
  requestAnimationFrame(() => modal.classList.add("is-open"));
}

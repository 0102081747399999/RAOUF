/**
 * RAOUF Store — Complete Professional Admin Dashboard Controller
 * Protected by Auth Guard -> Redirects unauthenticated visitors to login.html
 * Connected in real time to Firebase Firestore & Storage
 */
import {
  waitForAdminSession,
  logoutAdmin,
  changeAdminPassword,
  generateStrictFirestoreRulesSnippet
} from "./auth-service.js";
import {
  subscribeToProducts,
  subscribeToCategories,
  subscribeToOffers,
  subscribeToOrders,
  subscribeToMessages,
  subscribeToReviews,
  subscribeToSettings,
  subscribeToDesignSettings,
  subscribeToFirebaseStatus,
  saveProductToFirebase,
  deleteProductFromFirebase,
  saveCategoryToFirebase,
  deleteCategoryFromFirebase,
  saveOfferToFirebase,
  deleteOfferFromFirebase,
  updateOrderStatusInFirebase,
  deleteOrderFromFirebase,
  deleteMessageFromFirebase,
  saveReviewToFirebase,
  deleteReviewFromFirebase,
  updateStoreSettingsInFirebase,
  updateDesignSettingsInFirebase,
  seedDatabaseToFirebase,
  uploadImageSmart,
  computeEffectivePricing,
  getOfferStatus,
  buildOwnerToCustomerWhatsAppUrl,
  buildOrderToOwnerWhatsAppUrl,
  toEgyptWhatsAppNumber
} from "./data-service.js";
import { OWNER_PHONE_DISPLAY, OWNER_WHATSAPP_INTL, CATEGORY_PRESETS } from "./seed-data.js";
import { formatPriceEGP, formatPriceHTML, showToast } from "./cart-drawer.js";

// Live State
let currentAdminSession = null;
let adminProducts = [];
let adminCategories = [];
let adminOffers = [];
let adminOrders = [];
let adminMessages = [];
let adminReviews = [];
let activeOrderFilter = "all";
let currentEditorGallery = [];
let currentEditorColors = [];

const TAB_TITLES = {
  overview: "نظرة عامة",
  products: "إدارة المنتجات",
  offers: "العروض والخصومات",
  categories: "إدارة الأقسام",
  design: "الصور والتصميم",
  orders: "طلبات العملاء",
  messages: "الرسائل والتقييمات",
  settings: "الإعدادات والأمان"
};

const STANDARD_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];

/* ============================================================================
   0. STRICT AUTH GUARD BOOTSTRAP
   ============================================================================ */

document.addEventListener("DOMContentLoaded", async () => {
  const session = await waitForAdminSession();
  if (!session) {
    window.location.replace("login.html");
    return;
  }

  currentAdminSession = session;
  document.getElementById("auth-guard-screen").hidden = true;
  document.getElementById("admin-app-shell").hidden = false;

  const emailEl = document.getElementById("sidebar-admin-email");
  if (emailEl) emailEl.textContent = session.email || "admin";

  if (session.mode !== "firebase_auth") {
    const banner = document.getElementById("vault-mode-banner");
    if (banner) banner.hidden = false;
  }

  const rulesCode = document.getElementById("firestore-rules-code");
  if (rulesCode) {
    rulesCode.textContent = generateStrictFirestoreRulesSnippet(session.email || "admin@raoufstore.com");
  }

  // Boot all dashboard modules
  initNavigationAndLogout();
  initGenericImageUploadInputs();
  initProductEditor();
  initOfferEditor();
  initCategoryEditor();
  initDesignForm();
  initOrderFiltersAndSearch();
  initReviewsManager();
  initSettingsAndSecurityForms();
  initReceiptLightbox();

  // Firebase status indicator
  subscribeToFirebaseStatus(({ status }) => {
    const badge = document.getElementById("admin-fb-status-badge");
    if (!badge) return;
    if (status === "connected") {
      badge.className = "hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/90 border border-emerald-500/40 text-emerald-300 font-extrabold text-[11px]";
      badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span>متصل بـ Firebase`;
    } else if (status === "rules_needed") {
      badge.className = "hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-950/90 border border-bronze-gold text-bronze-gold font-extrabold text-[11px]";
      badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-bronze-gold"></span>مراجعة Rules`;
    }
  });

  // Live Firestore Subscriptions
  subscribeToCategories((cats) => {
    adminCategories = cats;
    populateCategorySelects();
    renderCategoriesTab();
    renderStatsAndOverview();
  });

  subscribeToOffers((offers) => {
    adminOffers = offers;
    renderOffersTab();
    renderProductsTab();
    renderStatsAndOverview();
  });

  subscribeToProducts((products) => {
    adminProducts = products;
    renderProductsTab();
    renderStatsAndOverview();
  });

  subscribeToOrders((orders) => {
    adminOrders = orders;
    renderOrdersTab();
    renderStatsAndOverview();
  });

  subscribeToMessages((msgs) => {
    adminMessages = msgs;
    renderMessagesTab();
    renderStatsAndOverview();
  });

  subscribeToReviews((revs) => {
    adminReviews = revs;
    renderReviewsAdminList();
  });

  subscribeToSettings((settings) => {
    setInputVal("setting-wa-number", settings.storePhone || OWNER_PHONE_DISPLAY);
    setInputVal("setting-vf-number", settings.vodafoneCashNumber || OWNER_PHONE_DISPLAY);
    setInputVal("setting-shipping-fee", settings.shippingFee ?? 60);
    setInputVal("setting-free-threshold", settings.freeShippingThreshold ?? 1500);
    setInputVal("setting-bundle-discount", settings.bundleDiscountPercent ?? 15);
    setInputVal("setting-announcement", settings.announcementText || "");
  });

  subscribeToDesignSettings((d) => {
    setInputVal("design-hero-image", d.heroImage || "images/image_1.png");
    setImgSrc("design-hero-preview", d.heroImage || "images/image_1.png");
    setInputVal("design-hero-title", d.heroTitle || "");
    setInputVal("design-hero-badge", d.heroBadge || "");
    setInputVal("design-hero-delivery", d.heroDeliveryLine || "");
    setInputVal("design-hero-cta", d.heroCtaText || "");
    setInputVal("design-hero-wa", d.heroWhatsappText || "");
    setInputVal("design-hero-tag1", d.heroTag1 || "");
    setInputVal("design-hero-tag2", d.heroTag2 || "");
    setInputVal("design-hero-tag3", d.heroTag3 || "");
    setInputVal("design-tees-badge", d.teesBadge || "");
    setInputVal("design-tees-title", d.teesTitle || "");
    setInputVal("design-tees-subtitle", d.teesSubtitle || "");
    setInputVal("design-leggings-badge", d.leggingsBadge || "");
    setInputVal("design-leggings-title", d.leggingsTitle || "");
    setInputVal("design-leggings-subtitle", d.leggingsSubtitle || "");
    setInputVal("design-shorts-badge", d.shortsBadge || "");
    setInputVal("design-shorts-title", d.shortsTitle || "");
    setInputVal("design-shorts-subtitle", d.shortsSubtitle || "");
    setInputVal("design-shorts-img", d.shortsZoomImage || "images/image_5.png");
    setImgSrc("design-shorts-preview", d.shortsZoomImage || "images/image_5.png");
    setInputVal("design-rating-score", d.ratingScore || "");
    setInputVal("design-rating-label", d.ratingLabel || "");
    setInputVal("design-about-title", d.aboutTitle || "");
    setInputVal("design-about-subtitle", d.aboutSubtitle || "");
    setInputVal("design-about-desc", d.aboutDescription || "");
  });
});

function setInputVal(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val;
}
function setImgSrc(id, src) {
  const el = document.getElementById(id);
  if (el && src) el.src = src;
}
function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

/* ============================================================================
   1. NAVIGATION, LOGOUT & GENERIC IMAGE UPLOAD HANDLER
   ============================================================================ */

let currentTab = "overview";

function switchTab(target) {
  currentTab = target;
  setText("admin-page-heading", TAB_TITLES[target] || "لوحة التحكم");

  document.querySelectorAll("[data-admin-panel]").forEach((p) => {
    p.hidden = p.dataset.adminPanel !== target;
  });

  document.querySelectorAll(".admin-nav-btn").forEach((b) => {
    const active = b.dataset.adminTab === target;
    b.className = active
      ? "admin-nav-btn w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-black gold-gradient-btn"
      : "admin-nav-btn w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-extrabold text-muted-on-dark hover:bg-obsidian hover:text-pure-white transition-colors";
  });

  document.querySelectorAll(".mobile-tab-btn").forEach((b) => {
    const active = b.dataset.adminTab === target;
    b.className = active
      ? "mobile-tab-btn shrink-0 px-3.5 py-2 rounded-full text-xs font-black gold-gradient-btn"
      : "mobile-tab-btn shrink-0 px-3.5 py-2 rounded-full text-xs font-bold bg-obsidian border border-outline-dark text-pure-white";
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function initNavigationAndLogout() {
  switchTab("overview");

  document.addEventListener("click", (e) => {
    const tabBtn = e.target.closest("[data-admin-tab]");
    if (tabBtn) switchTab(tabBtn.dataset.adminTab);
  });

  document.querySelectorAll("[data-admin-logout]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("هل تريد تسجيل الخروج من لوحة التحكم؟")) return;
      await logoutAdmin();
      window.location.replace("login.html");
    });
  });

  document.getElementById("seed-firebase-btn")?.addEventListener("click", async () => {
    try {
      const res = await seedDatabaseToFirebase(false);
      showToast(res.seeded ? `تم رفع ${res.count} منتجات وإعدادات المتجر` : "قاعدة البيانات متزامنة ومحدّثة بالفعل!");
    } catch (_) {
      showToast("تعذر الاتصال — راجع إعدادات الأمان في Firebase", "error");
    }
  });

  // Quick action buttons on Overview
  document.getElementById("quick-add-product-btn")?.addEventListener("click", () => {
    switchTab("products");
    openProductEditor(null);
  });
  document.getElementById("quick-add-offer-btn")?.addEventListener("click", () => {
    switchTab("offers");
    openOfferEditor(null);
  });
  document.getElementById("quick-add-category-btn")?.addEventListener("click", () => {
    switchTab("categories");
    openCategoryEditor(null);
  });
}

function initGenericImageUploadInputs() {
  document.addEventListener("change", async (e) => {
    const input = e.target.closest("[data-upload-target]");
    if (!input) return;
    const file = input.files?.[0];
    if (!file) return;

    const targetId = input.dataset.uploadTarget;
    const previewId = input.dataset.uploadPreview;
    const folder = input.dataset.uploadFolder || "banners";

    showToast("جاري ضغط ورفع الصورة...");
    try {
      const { url } = await uploadImageSmart(file, folder);
      setInputVal(targetId, url);
      if (previewId) setImgSrc(previewId, url);
      showToast("تم رفع الصورة بنجاح — اضغط حفظ لتطبيقها على الموقع!");
    } catch (err) {
      showToast(err.message || "تعذر رفع الصورة", "error");
    } finally {
      input.value = "";
    }
  });
}

/* ============================================================================
   2. OVERVIEW STATS & ALERTS
   ============================================================================ */

function renderStatsAndOverview() {
  const validOrders = adminOrders.filter((o) => o.status !== "cancelled");
  const totalRevenue = validOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const pendingOrders = adminOrders.filter((o) => !o.status || o.status === "pending").length;
  const completedOrders = adminOrders.filter((o) => o.status === "delivered").length;
  const activeOffers = adminOffers.filter((o) => getOfferStatus(o) === "active").length;

  setText("stat-revenue-total", formatPriceEGP(totalRevenue));
  setText("stat-pending-count", String(pendingOrders));
  setText("stat-completed-count", String(completedOrders));
  setText("stat-active-offers-count", String(activeOffers));
  setText("stat-products-count", String(adminProducts.length));
  setText("stat-categories-count", String(adminCategories.length));
  setText("stat-orders-count", String(adminOrders.length));
  setText("stat-messages-count", String(adminMessages.length));

  setText("side-products-badge", String(adminProducts.length));
  setText("side-offers-badge", String(activeOffers));
  setText("side-cats-badge", String(adminCategories.length));
  setText("side-orders-badge", String(pendingOrders || adminOrders.length));
  setText("side-msgs-badge", String(adminMessages.length));

  // Low stock alert
  const lowBox = document.getElementById("low-stock-alert-box");
  const lowList = document.getElementById("low-stock-list");
  const lowItems = adminProducts.filter((p) => Number(p.stock ?? 0) <= 5);
  if (lowBox && lowList) {
    if (lowItems.length === 0) {
      lowBox.hidden = true;
    } else {
      lowBox.hidden = false;
      lowList.innerHTML = lowItems
        .map(
          (p) =>
            `<button type="button" data-quick-edit-prod="${p.id}" class="px-3 py-1 rounded-full bg-obsidian border border-crimson-accent/60 text-xs font-bold text-pure-white hover:border-bronze-gold">${p.name} (<strong class="text-crimson-accent">${Number(p.stock ?? 0)}</strong>)</button>`
        )
        .join("");
      lowList.querySelectorAll("[data-quick-edit-prod]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const prod = adminProducts.find((x) => x.id === btn.dataset.quickEditProd);
          if (prod) openProductEditor(prod);
        });
      });
    }
  }

  // Recent orders
  const recentWrap = document.getElementById("overview-recent-orders");
  if (recentWrap) {
    if (adminOrders.length === 0) {
      recentWrap.innerHTML = `<p class="text-xs font-bold text-muted-on-dark py-4 text-center">لا توجد طلبات حتى الآن.</p>`;
    } else {
      recentWrap.innerHTML = adminOrders
        .slice(0, 4)
        .map(
          (o) => `
          <div class="flex items-center justify-between gap-2 p-3 rounded-xl bg-obsidian border border-outline-dark text-xs">
            <div>
              <span dir="ltr" class="font-mono font-black text-bronze-gold">${o.orderNumber}</span>
              <span class="font-bold text-pure-white mr-2">${o.customerName}</span>
            </div>
            <div class="text-bronze-gold">${formatPriceHTML(o.total)}</div>
          </div>
        `
        )
        .join("");
    }
  }
}

/* ============================================================================
   3. PRODUCTS CRUD (WITH IMAGES, GALLERY, COLORS, SIZES, SALE PRICE & STOCK)
   ============================================================================ */

function populateCategorySelects() {
  const prodCat = document.getElementById("prod-category");
  const filterCat = document.getElementById("admin-prod-filter-cat");
  const offerCat = document.getElementById("offer-target-cat");

  const optsHtml = adminCategories
    .map((c) => `<option value="${c.id}">${c.name}</option>`)
    .join("");

  if (prodCat) {
    const prev = prodCat.value;
    prodCat.innerHTML = optsHtml;
    if (prev) prodCat.value = prev;
  }
  if (filterCat) {
    const prev = filterCat.value || "all";
    filterCat.innerHTML = `<option value="all">كل الأقسام</option>${optsHtml}`;
    filterCat.value = prev;
  }
  if (offerCat) {
    const prev = offerCat.value;
    offerCat.innerHTML = optsHtml;
    if (prev) offerCat.value = prev;
  }
}

function renderProductsTab() {
  const grid = document.getElementById("admin-products-grid");
  if (!grid) return;

  const q = (document.getElementById("admin-prod-search")?.value || "").trim().toLowerCase();
  const catFilter = document.getElementById("admin-prod-filter-cat")?.value || "all";
  const stockFilter = document.getElementById("admin-prod-filter-stock")?.value || "all";

  const filtered = adminProducts.filter((p) => {
    const pricing = computeEffectivePricing(p, adminOffers);
    if (q && !p.name.toLowerCase().includes(q) && !(p.sku || "").toLowerCase().includes(q)) return false;
    if (catFilter !== "all" && p.category !== catFilter) return false;
    if (stockFilter === "low" && Number(p.stock ?? 0) > 5) return false;
    if (stockFilter === "out" && Number(p.stock ?? 0) !== 0) return false;
    if (stockFilter === "discounted" && !pricing.hasDiscount) return false;
    return true;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="col-span-full rounded-2xl bg-charcoal-slate border border-outline-dark p-8 text-center text-sm font-bold text-muted-on-dark">لا توجد منتجات مطابقة للتصفية الحالية.</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((p) => {
      const pricing = computeEffectivePricing(p, adminOffers);
      const catName = adminCategories.find((c) => c.id === p.category)?.name || p.category;
      const stockNum = Number(p.stock ?? 0);
      const stockBadge =
        stockNum === 0
          ? `<span class="text-crimson-accent font-black">نفد (0)</span>`
          : stockNum <= 5
          ? `<span class="text-amber-400 font-black">منخفض (${stockNum})</span>`
          : `<span class="text-emerald-400 font-bold">متاح (${stockNum})</span>`;

      return `
        <article class="rounded-2xl bg-charcoal-slate border border-outline-dark p-4 flex flex-col justify-between gap-3 ${p.active === false ? "opacity-60" : ""}">
          <div class="flex items-start gap-3">
            <img src="${p.image}" alt="${p.name}" class="w-20 h-24 rounded-xl object-cover border border-outline-dark bg-obsidian shrink-0">
            <div class="flex-1 min-w-0 text-right flex flex-col gap-1">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] font-bold text-bronze-gold truncate">${catName}</span>
                ${p.active === false ? `<span class="px-2 py-0.5 rounded bg-obsidian text-[10px] font-bold text-muted-on-dark">مخفي</span>` : ""}
              </div>
              <h3 class="font-extrabold text-sm text-pure-white truncate">${p.name}</h3>
              <div class="flex items-baseline gap-2">
                <span class="text-sm text-bronze-gold">${formatPriceHTML(pricing.effectivePrice)}</span>
                ${pricing.hasDiscount ? `<span dir="ltr" class="text-[11px] line-through text-muted-on-dark">${formatPriceEGP(pricing.originalPrice)}</span>` : ""}
                ${pricing.appliedOffer ? `<span class="px-1.5 py-0.5 rounded bg-crimson-accent text-[10px] font-black">${pricing.discountLabel}</span>` : ""}
              </div>
              <div class="text-[11px] flex flex-wrap items-center gap-2 text-muted-on-dark">
                <span>المخزون: ${stockBadge}</span>
                <span>·</span>
                <span>ألوان: ${(p.colors || []).length}</span>
                <span>·</span>
                <span>مقاسات: ${(p.sizes || []).length}</span>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-2 border-t border-outline-dark pt-3">
            <button type="button" data-edit-prod="${p.id}" class="py-2 rounded-lg bg-obsidian border border-outline-dark hover:border-bronze-gold text-xs font-extrabold">تعديل</button>
            <button type="button" data-toggle-prod="${p.id}" class="py-2 rounded-lg bg-obsidian border border-outline-dark hover:border-bronze-gold text-xs font-bold">${p.active === false ? "إظهار" : "إخفاء"}</button>
            <button type="button" data-del-prod="${p.id}" class="py-2 rounded-lg bg-obsidian border border-outline-dark hover:border-crimson-accent text-crimson-accent text-xs font-extrabold">حذف</button>
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll("[data-edit-prod]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const prod = adminProducts.find((x) => x.id === btn.dataset.editProd);
      if (prod) openProductEditor(prod);
    });
  });

  grid.querySelectorAll("[data-toggle-prod]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const prod = adminProducts.find((x) => x.id === btn.dataset.toggleProd);
      if (!prod) return;
      await saveProductToFirebase({ ...prod, active: prod.active === false });
      showToast(prod.active === false ? "تم إظهار المنتج في المتجر" : "تم إخفاء المنتج عن العملاء");
    });
  });

  grid.querySelectorAll("[data-del-prod]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("هل أنت متأكد من حذف هذا المنتج نهائياً؟")) return;
      await deleteProductFromFirebase(btn.dataset.delProd);
      showToast("تم حذف المنتج نهائياً");
    });
  });
}

function initProductEditor() {
  document.getElementById("admin-prod-search")?.addEventListener("input", renderProductsTab);
  document.getElementById("admin-prod-filter-cat")?.addEventListener("change", renderProductsTab);
  document.getElementById("admin-prod-filter-stock")?.addEventListener("change", renderProductsTab);

  const modal = document.getElementById("product-editor-modal");
  document.getElementById("add-new-product-btn")?.addEventListener("click", () => openProductEditor(null));
  document.getElementById("close-product-editor")?.addEventListener("click", () => closeModal(modal));

  // Main product image upload
  document.getElementById("prod-main-file-input")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    showToast("جاري رفع صورة المنتج...");
    try {
      const { url } = await uploadImageSmart(file, "products");
      setInputVal("prod-image", url);
      setImgSrc("prod-img-preview", url);
      showToast("تم رفع الصورة بنجاح!");
    } catch (err) {
      showToast(err.message || "تعذر رفع الصورة", "error");
    } finally {
      e.target.value = "";
    }
  });

  // Update preview if user pastes a URL
  document.getElementById("prod-image")?.addEventListener("input", (e) => {
    if (e.target.value.trim()) setImgSrc("prod-img-preview", e.target.value.trim());
  });

  // Add gallery images
  document.getElementById("prod-gallery-file-input")?.addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    showToast(`جاري رفع ${files.length} صورة للمعرض...`);
    for (const file of files) {
      try {
        const { url } = await uploadImageSmart(file, "products");
        currentEditorGallery.push(url);
      } catch (_) {}
    }
    renderEditorGallery();
    showToast("تمت إضافة الصور إلى معرض المنتج");
    e.target.value = "";
  });

  // Add color row
  document.getElementById("add-prod-color-row-btn")?.addEventListener("click", () => {
    currentEditorColors.push({
      name: "لون جديد",
      hex: "#0B0D11",
      image: document.getElementById("prod-image").value || "images/image_2.png"
    });
    renderEditorColorsRows();
  });

  // Save product form
  document.getElementById("product-editor-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const saveBtn = document.getElementById("prod-save-btn");
    saveBtn.disabled = true;

    const id = document.getElementById("prod-id").value.trim();
    const existing = adminProducts.find((p) => p.id === id);

    // Collect sizes
    const checkedSizes = Array.from(
      document.querySelectorAll("#prod-sizes-checkboxes input[type='checkbox']:checked")
    ).map((i) => i.value);
    const customSizes = (document.getElementById("prod-custom-sizes").value || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const sizes = Array.from(new Set([...checkedSizes, ...customSizes]));

    // Collect valid colors
    const colors = currentEditorColors
      .filter((c) => c.name && c.name.trim())
      .map((c) => ({
        name: c.name.trim(),
        hex: c.hex || "#0B0D11",
        swatchClass: c.swatchClass || "",
        image: c.image || document.getElementById("prod-image").value.trim() || "images/image_2.png",
        imgVariantClass: c.imgVariantClass || ""
      }));

    const mainImage = document.getElementById("prod-image").value.trim() || "images/image_2.png";
    const oldPriceRaw = document.getElementById("prod-old-price").value.trim();
    const oldPriceNum = oldPriceRaw ? Number(oldPriceRaw) : null;

    const payload = {
      ...(existing || {}),
      id: id || undefined,
      sku: document.getElementById("prod-sku").value.trim() || existing?.sku || `RF-${Date.now().toString(36).toUpperCase().slice(-5)}`,
      name: document.getElementById("prod-name").value.trim(),
      subtitle: document.getElementById("prod-subtitle").value.trim(),
      description: document.getElementById("prod-description").value.trim(),
      price: Number(document.getElementById("prod-price").value),
      oldPrice: oldPriceNum && oldPriceNum > 0 ? oldPriceNum : null,
      stock: Number(document.getElementById("prod-stock").value || 0),
      category: document.getElementById("prod-category").value,
      gender: document.getElementById("prod-gender").value,
      badge: document.getElementById("prod-badge").value.trim(),
      badgeTone: existing?.badgeTone || "crimson",
      image: mainImage,
      gallery: Array.from(new Set([mainImage, ...currentEditorGallery])),
      sizes: sizes.length > 0 ? sizes : ["M", "L", "XL"],
      defaultSize: sizes.includes(existing?.defaultSize) ? existing.defaultSize : sizes[0] || "M",
      colors:
        colors.length > 0
          ? colors
          : [{ name: "أسود فحمي", hex: "#0B0D11", image: mainImage }],
      isNew: document.getElementById("prod-is-new").checked,
      active: document.getElementById("prod-is-active").checked,
      sortOrder: existing?.sortOrder ?? adminProducts.length + 1
    };

    try {
      await saveProductToFirebase(payload);
      showToast("تم حفظ المنتج ومزامنته مباشرة مع المتجر!");
      closeModal(modal);
    } catch (err) {
      showToast("تعذر حفظ المنتج: " + (err.message || "تأكد من الصلاحيات"), "error");
    } finally {
      saveBtn.disabled = false;
    }
  });
}

function openProductEditor(prod) {
  const modal = document.getElementById("product-editor-modal");
  setText("product-editor-title", prod ? `تعديل: ${prod.name}` : "إضافة منتج جديد");
  setInputVal("prod-id", prod?.id || "");
  setInputVal("prod-sku", prod?.sku || "");
  setInputVal("prod-name", prod?.name || "");
  setInputVal("prod-subtitle", prod?.subtitle || "");
  setInputVal("prod-description", prod?.description || "");
  setInputVal("prod-price", prod?.price ?? 850);
  setInputVal("prod-old-price", prod?.oldPrice || "");
  setInputVal("prod-stock", prod?.stock ?? 25);
  setInputVal("prod-category", prod?.category || adminCategories[0]?.id || "tees");
  setInputVal("prod-gender", prod?.gender || "mens");
  setInputVal("prod-badge", prod?.badge || "");
  setInputVal("prod-image", prod?.image || "images/image_2.png");
  setImgSrc("prod-img-preview", prod?.image || "images/image_2.png");
  document.getElementById("prod-is-new").checked = Boolean(prod?.isNew ?? true);
  document.getElementById("prod-is-active").checked = prod?.active !== false;

  // Sizes checkboxes
  const existingSizes = prod?.sizes || ["S", "M", "L", "XL"];
  const customOnly = existingSizes.filter((s) => !STANDARD_SIZES.includes(s));
  document.getElementById("prod-sizes-checkboxes").innerHTML = STANDARD_SIZES.map(
    (sz) => `
      <label class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-charcoal-slate border border-outline-dark cursor-pointer">
        <input type="checkbox" value="${sz}" ${existingSizes.includes(sz) ? "checked" : ""} class="rounded bg-obsidian border-outline-dark text-bronze-gold">
        <span dir="ltr" class="font-mono font-bold text-xs">${sz}</span>
      </label>
    `
  ).join("");
  setInputVal("prod-custom-sizes", customOnly.join(", "));

  // Gallery
  currentEditorGallery = Array.isArray(prod?.gallery) ? [...prod.gallery] : [];
  renderEditorGallery();

  // Colors
  currentEditorColors = Array.isArray(prod?.colors) && prod.colors.length > 0
    ? prod.colors.map((c) => ({ ...c }))
    : [{ name: "أسود فحمي", hex: "#0B0D11", image: prod?.image || "images/image_2.png" }];
  renderEditorColorsRows();

  openModal(modal);
}

function renderEditorGallery() {
  const wrap = document.getElementById("prod-gallery-list");
  if (!wrap) return;
  if (currentEditorGallery.length === 0) {
    wrap.innerHTML = `<span class="text-[11px] text-muted-on-dark">لا توجد صور إضافية حالياً</span>`;
    return;
  }
  wrap.innerHTML = currentEditorGallery
    .map(
      (src, idx) => `
      <div class="relative w-16 h-16 rounded-lg overflow-hidden border border-outline-dark">
        <img src="${src}" class="w-full h-full object-cover">
        <button type="button" data-del-gal="${idx}" class="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-crimson-accent text-pure-white text-[10px] font-black">×</button>
      </div>
    `
    )
    .join("");
  wrap.querySelectorAll("[data-del-gal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentEditorGallery.splice(Number(btn.dataset.delGal), 1);
      renderEditorGallery();
    });
  });
}

function renderEditorColorsRows() {
  const wrap = document.getElementById("prod-colors-rows");
  if (!wrap) return;
  wrap.innerHTML = currentEditorColors
    .map(
      (c, idx) => `
      <div class="flex flex-wrap sm:flex-nowrap items-center gap-2 p-2 rounded-lg bg-charcoal-slate border border-outline-dark">
        <input type="color" data-c-hex="${idx}" value="${c.hex || "#0B0D11"}" class="w-9 h-9 rounded cursor-pointer border-0 bg-transparent shrink-0">
        <input type="text" data-c-name="${idx}" value="${c.name || ""}" placeholder="اسم اللون (مثال: أحمر داكن)" class="flex-1 min-w-[120px] rounded-lg bg-obsidian border border-outline-dark px-2.5 py-1.5 text-xs font-bold text-pure-white">
        <label class="px-2.5 py-1.5 rounded-lg border border-bronze-gold/60 text-bronze-gold font-bold text-[11px] cursor-pointer shrink-0">
          صورة اللون
          <input type="file" accept="image/*" data-c-file="${idx}" class="sr-only">
        </label>
        ${c.image ? `<img src="${c.image}" class="w-8 h-8 rounded object-cover border border-outline-dark shrink-0">` : ""}
        <button type="button" data-c-del="${idx}" class="w-8 h-8 rounded-lg bg-obsidian text-crimson-accent font-black shrink-0">×</button>
      </div>
    `
    )
    .join("");

  wrap.querySelectorAll("[data-c-hex]").forEach((el) => {
    el.addEventListener("input", () => {
      currentEditorColors[Number(el.dataset.cHex)].hex = el.value;
      currentEditorColors[Number(el.dataset.cHex)].swatchClass = "";
    });
  });
  wrap.querySelectorAll("[data-c-name]").forEach((el) => {
    el.addEventListener("input", () => {
      currentEditorColors[Number(el.dataset.cName)].name = el.value;
    });
  });
  wrap.querySelectorAll("[data-c-del]").forEach((el) => {
    el.addEventListener("click", () => {
      currentEditorColors.splice(Number(el.dataset.cDel), 1);
      renderEditorColorsRows();
    });
  });
  wrap.querySelectorAll("[data-c-file]").forEach((el) => {
    el.addEventListener("change", async () => {
      const file = el.files?.[0];
      if (!file) return;
      showToast("جاري رفع صورة اللون...");
      try {
        const { url } = await uploadImageSmart(file, "products");
        currentEditorColors[Number(el.dataset.cFile)].image = url;
        currentEditorColors[Number(el.dataset.cFile)].imgVariantClass = "";
        renderEditorColorsRows();
        showToast("تم ربط الصورة بهذا اللون!");
      } catch (err) {
        showToast(err.message || "تعذر رفع الصورة", "error");
      }
    });
  });
}

/* ============================================================================
   4. OFFERS & DISCOUNTS MANAGER
   ============================================================================ */

function renderOffersTab() {
  const grid = document.getElementById("admin-offers-grid");
  if (!grid) return;

  if (adminOffers.length === 0) {
    grid.innerHTML = `<div class="col-span-full rounded-2xl bg-charcoal-slate border border-outline-dark p-8 text-center text-sm font-bold text-muted-on-dark">لا توجد عروض مسجلة بعد — اضغط "إنشاء عرض جديد" لتطبيق خصم تلقائي على الموقع فوراً.</div>`;
    return;
  }

  const statusMeta = {
    active: { label: "نشط الآن", cls: "bg-emerald-950 border-emerald-500/40 text-emerald-300" },
    scheduled: { label: "مجدول", cls: "bg-amber-950 border-bronze-gold text-bronze-gold" },
    expired: { label: "منتهي", cls: "bg-obsidian border-outline-dark text-muted-on-dark" },
    paused: { label: "متوقف", cls: "bg-crimson-accent/15 border-crimson-accent text-crimson-accent" }
  };

  grid.innerHTML = adminOffers
    .map((o) => {
      const st = getOfferStatus(o);
      const sm = statusMeta[st] || statusMeta.paused;
      const valText =
        o.discountType === "percent" ? `${Number(o.discountValue)}%` : `${Number(o.discountValue)} EGP`;
      const scopeText =
        o.scope === "all"
          ? "جميع المنتجات"
          : o.scope === "category"
          ? `قسم: ${adminCategories.find((c) => c.id === o.targetCategoryId)?.name || o.targetCategoryId}`
          : `${(o.targetProductIds || []).length} منتجات محددة`;

      return `
        <article class="rounded-2xl bg-charcoal-slate border border-outline-dark p-4 flex flex-col justify-between gap-3">
          <div class="flex flex-col gap-2 text-right">
            <div class="flex items-center justify-between gap-2">
              <span class="px-2.5 py-0.5 rounded-full border text-[11px] font-extrabold ${sm.cls}">${sm.label}</span>
              <span dir="ltr" class="px-2.5 py-0.5 rounded-full bg-crimson-accent text-pure-white font-black text-xs">-${valText}</span>
            </div>
            <h3 class="font-black text-base text-pure-white">${o.title}</h3>
            ${o.description ? `<p class="text-xs font-semibold text-muted-on-dark">${o.description}</p>` : ""}
            <div class="text-[11px] font-bold text-warm-sand flex flex-wrap gap-x-3 gap-y-1">
              <span>النطاق: ${scopeText}</span>
              ${o.startDate ? `<span>من: ${new Date(o.startDate).toLocaleDateString("ar-EG")}</span>` : ""}
              ${o.endDate ? `<span>إلى: ${new Date(o.endDate).toLocaleDateString("ar-EG")}</span>` : ""}
            </div>
          </div>

          <div class="grid grid-cols-3 gap-2 border-t border-outline-dark pt-3">
            <button type="button" data-edit-offer="${o.id}" class="py-2 rounded-lg bg-obsidian border border-outline-dark hover:border-bronze-gold text-xs font-extrabold">تعديل</button>
            <button type="button" data-toggle-offer="${o.id}" class="py-2 rounded-lg bg-obsidian border border-outline-dark hover:border-bronze-gold text-xs font-bold">${o.active === false ? "تفعيل" : "إيقاف"}</button>
            <button type="button" data-del-offer="${o.id}" class="py-2 rounded-lg bg-obsidian border border-outline-dark hover:border-crimson-accent text-crimson-accent text-xs font-extrabold">حذف</button>
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll("[data-edit-offer]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const o = adminOffers.find((x) => x.id === btn.dataset.editOffer);
      if (o) openOfferEditor(o);
    });
  });
  grid.querySelectorAll("[data-toggle-offer]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const o = adminOffers.find((x) => x.id === btn.dataset.toggleOffer);
      if (!o) return;
      await saveOfferToFirebase({ ...o, active: o.active === false });
      showToast(o.active === false ? "تم تفعيل العرض على الموقع فوراً!" : "تم إيقاف العرض");
    });
  });
  grid.querySelectorAll("[data-del-offer]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("هل تريد حذف هذا العرض وإرجاع الأسعار لأصلها؟")) return;
      await deleteOfferFromFirebase(btn.dataset.delOffer);
      showToast("تم حذف العرض وتحديث الأسعار تلقائياً");
    });
  });
}

function initOfferEditor() {
  const modal = document.getElementById("offer-editor-modal");
  const scopeSelect = document.getElementById("offer-scope");

  document.getElementById("add-new-offer-btn")?.addEventListener("click", () => openOfferEditor(null));
  document.getElementById("close-offer-editor")?.addEventListener("click", () => closeModal(modal));

  scopeSelect?.addEventListener("change", () => updateOfferScopeVisibility(scopeSelect.value));

  document.getElementById("offer-editor-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("offer-id").value.trim();
    const scope = document.getElementById("offer-scope").value;
    const selectedProductIds = Array.from(
      document.querySelectorAll("#offer-prods-wrap input[type='checkbox']:checked")
    ).map((i) => i.value);

    const payload = {
      id: id || undefined,
      title: document.getElementById("offer-title").value.trim(),
      description: document.getElementById("offer-desc").value.trim(),
      discountType: document.getElementById("offer-type").value,
      discountValue: Number(document.getElementById("offer-value").value),
      startDate: document.getElementById("offer-start").value || "",
      endDate: document.getElementById("offer-end").value || "",
      scope,
      targetCategoryId: scope === "category" ? document.getElementById("offer-target-cat").value : "",
      targetProductIds: scope === "products" ? selectedProductIds : [],
      bannerImage: document.getElementById("offer-banner").value || "",
      active: document.getElementById("offer-active").checked
    };

    try {
      await saveOfferToFirebase(payload);
      showToast("تم حفظ العرض وتطبيق الخصومات تلقائياً على الموقع!");
      closeModal(modal);
    } catch (err) {
      showToast("تعذر حفظ العرض: " + (err.message || ""), "error");
    }
  });
}

function updateOfferScopeVisibility(scope) {
  document.getElementById("offer-cat-wrap").hidden = scope !== "category";
  document.getElementById("offer-prods-wrap").hidden = scope !== "products";
}

function openOfferEditor(offer) {
  const modal = document.getElementById("offer-editor-modal");
  setText("offer-editor-title", offer ? `تعديل العرض: ${offer.title}` : "إنشاء عرض جديد");
  setInputVal("offer-id", offer?.id || "");
  setInputVal("offer-title", offer?.title || "");
  setInputVal("offer-desc", offer?.description || "");
  setInputVal("offer-type", offer?.discountType || "percent");
  setInputVal("offer-value", offer?.discountValue ?? 15);
  setInputVal("offer-start", offer?.startDate || "");
  setInputVal("offer-end", offer?.endDate || "");
  setInputVal("offer-scope", offer?.scope || "all");
  setInputVal("offer-banner", offer?.bannerImage || "");
  document.getElementById("offer-active").checked = offer?.active !== false;

  populateCategorySelects();
  if (offer?.targetCategoryId) setInputVal("offer-target-cat", offer.targetCategoryId);

  const selectedIds = new Set(offer?.targetProductIds || []);
  document.getElementById("offer-prods-wrap").innerHTML = adminProducts
    .map(
      (p) => `
      <label class="flex items-center gap-2 text-xs font-bold cursor-pointer">
        <input type="checkbox" value="${p.id}" ${selectedIds.has(p.id) ? "checked" : ""} class="rounded bg-charcoal-slate border-outline-dark text-bronze-gold">
        <span class="truncate">${p.name}</span>
      </label>
    `
    )
    .join("");

  updateOfferScopeVisibility(offer?.scope || "all");
  openModal(modal);
}

/* ============================================================================
   5. CATEGORIES CRUD + 1-TAP PRESETS
   ============================================================================ */

function renderCategoriesTab() {
  const presetsBar = document.getElementById("category-presets-bar");
  if (presetsBar) {
    presetsBar.innerHTML = CATEGORY_PRESETS.map((pr) => {
      const exists = adminCategories.some((c) => c.id === pr.id || c.name === pr.name);
      return `
        <button
          type="button"
          data-add-preset="${pr.id}"
          ${exists ? "disabled" : ""}
          class="px-3 py-1.5 rounded-full text-xs font-extrabold border ${
            exists
              ? "bg-obsidian/50 border-outline-dark text-muted-on-dark cursor-default"
              : "bg-obsidian border-bronze-gold/60 text-bronze-gold hover:bg-bronze-gold hover:text-obsidian transition-colors"
          }"
        >${exists ? `✓ ${pr.name}` : `+ ${pr.name}`}</button>
      `;
    }).join("");

    presetsBar.querySelectorAll("[data-add-preset]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const preset = CATEGORY_PRESETS.find((x) => x.id === btn.dataset.addPreset);
        if (!preset) return;
        await saveCategoryToFirebase({
          ...preset,
          badgeText: preset.name,
          active: true,
          showOnHome: true,
          sortOrder: adminCategories.length + 1
        });
        showToast(`تمت إضافة قسم "${preset.name}" إلى المتجر!`);
      });
    });
  }

  const grid = document.getElementById("admin-categories-grid");
  if (!grid) return;

  grid.innerHTML = adminCategories
    .map((cat) => {
      const count = adminProducts.filter((p) => p.category === cat.id).length;
      const themeLabel = cat.sectionTheme === "dark" ? "داكن" : cat.sectionTheme === "sand" ? "بيج" : "أبيض";
      return `
        <article class="rounded-2xl bg-charcoal-slate border border-outline-dark p-4 flex flex-col justify-between gap-3">
          <div class="flex items-center gap-3">
            <img src="${cat.image || "images/image_1.png"}" alt="${cat.name}" class="w-16 h-16 rounded-xl object-cover border border-outline-dark shrink-0">
            <div class="min-w-0 text-right">
              <h3 class="font-extrabold text-sm text-pure-white truncate">${cat.name}</h3>
              <p class="text-[11px] font-bold text-muted-on-dark">${count} منتجات · خلفية: ${themeLabel}</p>
              <span class="text-[10px] font-bold ${cat.active === false ? "text-crimson-accent" : "text-emerald-400"}">${cat.active === false ? "مخفي" : "ظاهر بالموقع"}</span>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2 border-t border-outline-dark pt-2.5">
            <button type="button" data-edit-cat="${cat.id}" class="py-2 rounded-lg bg-obsidian border border-outline-dark hover:border-bronze-gold text-xs font-extrabold">تعديل</button>
            <button type="button" data-del-cat="${cat.id}" class="py-2 rounded-lg bg-obsidian border border-outline-dark hover:border-crimson-accent text-crimson-accent text-xs font-extrabold">حذف</button>
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll("[data-edit-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const c = adminCategories.find((x) => x.id === btn.dataset.editCat);
      if (c) openCategoryEditor(c);
    });
  });

  grid.querySelectorAll("[data-del-cat]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("هل تريد حذف هذا القسم؟ (المنتجات بداخله لن تُحذف ويمكن نقلها لقسم آخر)")) return;
      await deleteCategoryFromFirebase(btn.dataset.delCat);
      showToast("تم حذف القسم");
    });
  });
}

function initCategoryEditor() {
  const modal = document.getElementById("category-editor-modal");
  document.getElementById("add-new-category-btn")?.addEventListener("click", () => openCategoryEditor(null));
  document.getElementById("close-cat-editor")?.addEventListener("click", () => closeModal(modal));

  document.getElementById("cat-image")?.addEventListener("input", (e) => {
    if (e.target.value.trim()) setImgSrc("cat-img-preview", e.target.value.trim());
  });

  document.getElementById("category-editor-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("cat-id").value.trim();
    const payload = {
      id: id || undefined,
      name: document.getElementById("cat-name").value.trim(),
      description: document.getElementById("cat-desc").value.trim(),
      image: document.getElementById("cat-image").value.trim() || "images/image_1.png",
      sectionTheme: document.getElementById("cat-theme").value,
      sortOrder: Number(document.getElementById("cat-order").value || 10),
      active: document.getElementById("cat-active").checked,
      showOnHome: true,
      badgeText: document.getElementById("cat-name").value.trim()
    };

    try {
      await saveCategoryToFirebase(payload);
      showToast("تم حفظ القسم وإظهاره على المتجر فوراً!");
      closeModal(modal);
    } catch (err) {
      showToast("تعذر حفظ القسم: " + (err.message || ""), "error");
    }
  });
}

function openCategoryEditor(cat) {
  const modal = document.getElementById("category-editor-modal");
  setText("cat-editor-title", cat ? `تعديل قسم: ${cat.name}` : "إضافة قسم جديد");
  setInputVal("cat-id", cat?.id || "");
  setInputVal("cat-name", cat?.name || "");
  setInputVal("cat-desc", cat?.description || "");
  setInputVal("cat-image", cat?.image || "images/image_1.png");
  setImgSrc("cat-img-preview", cat?.image || "images/image_1.png");
  setInputVal("cat-theme", cat?.sectionTheme || "light");
  setInputVal("cat-order", cat?.sortOrder ?? adminCategories.length + 1);
  document.getElementById("cat-active").checked = cat?.active !== false;
  openModal(modal);
}

/* ============================================================================
   6. DESIGN & BANNERS FORM
   ============================================================================ */

function initDesignForm() {
  document.getElementById("admin-design-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const payload = {
      heroImage: document.getElementById("design-hero-image").value.trim() || "images/image_1.png",
      heroTitle: document.getElementById("design-hero-title").value.trim(),
      heroBadge: document.getElementById("design-hero-badge").value.trim(),
      heroDeliveryLine: document.getElementById("design-hero-delivery").value.trim(),
      heroCtaText: document.getElementById("design-hero-cta").value.trim(),
      heroWhatsappText: document.getElementById("design-hero-wa").value.trim(),
      heroTag1: document.getElementById("design-hero-tag1").value.trim(),
      heroTag2: document.getElementById("design-hero-tag2").value.trim(),
      heroTag3: document.getElementById("design-hero-tag3").value.trim(),
      teesBadge: document.getElementById("design-tees-badge").value.trim(),
      teesTitle: document.getElementById("design-tees-title").value.trim(),
      teesSubtitle: document.getElementById("design-tees-subtitle").value.trim(),
      leggingsBadge: document.getElementById("design-leggings-badge").value.trim(),
      leggingsTitle: document.getElementById("design-leggings-title").value.trim(),
      leggingsSubtitle: document.getElementById("design-leggings-subtitle").value.trim(),
      shortsBadge: document.getElementById("design-shorts-badge").value.trim(),
      shortsTitle: document.getElementById("design-shorts-title").value.trim(),
      shortsSubtitle: document.getElementById("design-shorts-subtitle").value.trim(),
      shortsZoomImage: document.getElementById("design-shorts-img").value.trim() || "images/image_5.png",
      ratingScore: document.getElementById("design-rating-score").value.trim(),
      ratingLabel: document.getElementById("design-rating-label").value.trim(),
      aboutTitle: document.getElementById("design-about-title").value.trim(),
      aboutSubtitle: document.getElementById("design-about-subtitle").value.trim(),
      aboutDescription: document.getElementById("design-about-desc").value.trim()
    };

    try {
      await updateDesignSettingsInFirebase(payload);
      showToast("تم تحديث تصميم وصور ونصوص المتجر مباشرة!");
    } catch (err) {
      showToast("تعذر حفظ التصميم: " + (err.message || ""), "error");
    }
  });
}

/* ============================================================================
   7. ORDERS MANAGEMENT (SEARCH, STATUS FILTERS, WHATSAPP, DELETE)
   ============================================================================ */

function initOrderFiltersAndSearch() {
  document.getElementById("admin-order-search")?.addEventListener("input", renderOrdersTab);
  document.querySelectorAll(".ord-filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeOrderFilter = btn.dataset.ordFilter;
      document.querySelectorAll(".ord-filter-btn").forEach((b) => {
        b.className =
          b.dataset.ordFilter === activeOrderFilter
            ? "ord-filter-btn shrink-0 px-3 py-2 rounded-full text-xs font-black gold-gradient-btn"
            : "ord-filter-btn shrink-0 px-3 py-2 rounded-full text-xs font-bold bg-charcoal-slate border border-outline-dark text-pure-white";
      });
      renderOrdersTab();
    });
  });
}

function renderOrdersTab() {
  const container = document.getElementById("admin-orders-container");
  if (!container) return;

  const q = (document.getElementById("admin-order-search")?.value || "").trim().toLowerCase();
  const filtered = adminOrders.filter((o) => {
    if (activeOrderFilter !== "all" && (o.status || "pending") !== activeOrderFilter) return false;
    if (
      q &&
      !(o.orderNumber || "").toLowerCase().includes(q) &&
      !(o.customerName || "").toLowerCase().includes(q) &&
      !(o.customerPhone || "").includes(q)
    ) {
      return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = `<div class="rounded-2xl bg-charcoal-slate border border-outline-dark p-8 text-center text-sm font-bold text-muted-on-dark">لا توجد طلبات مطابقة حالياً.</div>`;
    return;
  }

  container.innerHTML = filtered
    .map((order) => {
      const receiptImg = order.receiptUrl || order.receiptPreview || null;
      const waToCustomer = buildOwnerToCustomerWhatsAppUrl(order);
      const waToOwnerSelf = buildOrderToOwnerWhatsAppUrl(order, OWNER_WHATSAPP_INTL);

      const itemsHtml = (order.items || [])
        .map(
          (item) => `
          <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-obsidian border border-outline-dark text-xs">
            <div class="font-bold text-pure-white">
              ${item.name}
              <span class="text-muted-on-dark">(${item.color} · <span dir="ltr">${item.size}</span>)</span>
            </div>
            <div dir="ltr" class="font-black text-bronze-gold shrink-0">${item.qty} × ${Number(item.price).toLocaleString("en-US")} EGP</div>
          </div>
        `
        )
        .join("");

      return `
        <article class="rounded-2xl bg-charcoal-slate border border-outline-dark p-4 sm:p-5 flex flex-col gap-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-outline-dark pb-3">
            <div class="flex items-center gap-2">
              <span dir="ltr" class="font-mono font-black text-base text-bronze-gold">${order.orderNumber}</span>
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                order.paymentMethod === "vodafone_cash" ? "bg-crimson-accent text-pure-white" : "bg-warm-sand text-obsidian"
              }">
                ${order.paymentMethod === "vodafone_cash" ? "فودافون كاش" : "الدفع عند الاستلام"}
              </span>
            </div>
            <div class="text-lg text-bronze-gold">${formatPriceHTML(order.total)}</div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="flex flex-col gap-1 text-xs sm:text-sm text-right">
              <p><span class="text-muted-on-dark font-bold">العميل:</span> <strong class="font-extrabold text-pure-white">${order.customerName}</strong></p>
              <p><span class="text-muted-on-dark font-bold">الموبايل:</span> <strong dir="ltr" class="font-mono text-pure-white">${order.customerPhone}</strong></p>
              <p><span class="text-muted-on-dark font-bold">العنوان:</span> <span class="font-bold text-warm-sand">${order.governorate} — ${order.address}</span></p>
              ${order.notes ? `<p><span class="text-muted-on-dark font-bold">ملاحظات:</span> ${order.notes}</p>` : ""}
            </div>
            <div class="flex flex-col gap-1.5">
              <span class="font-extrabold text-xs text-muted-on-dark">المنتجات المطلوبة:</span>
              ${itemsHtml}
            </div>
          </div>

          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-t border-outline-dark pt-3">
            <div class="flex items-center gap-2">
              <select data-order-status-select="${order.orderNumber}" class="rounded-xl bg-obsidian border border-outline-dark text-pure-white font-extrabold text-xs px-3 py-2">
                <option value="pending" ${order.status === "pending" ? "selected" : ""}>جديد / قيد المراجعة</option>
                <option value="confirmed" ${order.status === "confirmed" ? "selected" : ""}>تم التأكيد</option>
                <option value="shipped" ${order.status === "shipped" ? "selected" : ""}>خرج للتوصيل</option>
                <option value="delivered" ${order.status === "delivered" ? "selected" : ""}>مكتمل / تم التسليم</option>
                <option value="cancelled" ${order.status === "cancelled" ? "selected" : ""}>ملغي</option>
              </select>
              ${receiptImg ? `<button type="button" data-view-receipt="${receiptImg}" class="px-3 py-2 rounded-xl bg-obsidian border border-bronze-gold text-bronze-gold font-extrabold text-xs">الإيصال</button>` : ""}
              <button type="button" data-del-order="${order.orderNumber}" class="px-2.5 py-2 rounded-xl bg-obsidian border border-outline-dark text-crimson-accent hover:border-crimson-accent text-xs font-extrabold" title="حذف الطلب">حذف</button>
            </div>
            <div class="grid grid-cols-2 sm:flex items-center gap-2">
              <a href="${waToCustomer}" target="_blank" rel="noopener" class="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-[#25D366] text-obsidian font-black text-xs">واتساب العميل</a>
              <a href="tel:${order.customerPhone}" class="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-obsidian border border-outline-dark text-pure-white font-extrabold text-xs">اتصال</a>
              <a href="${waToOwnerSelf}" target="_blank" rel="noopener" class="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-obsidian border border-bronze-gold/50 text-bronze-gold font-extrabold text-xs">إرسال لـ ${OWNER_PHONE_DISPLAY}</a>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  container.querySelectorAll("[data-order-status-select]").forEach((sel) => {
    sel.addEventListener("change", async () => {
      await updateOrderStatusInFirebase(sel.dataset.orderStatusSelect, sel.value);
      showToast(`تم تحديث حالة الطلب ${sel.dataset.orderStatusSelect}`);
    });
  });

  container.querySelectorAll("[data-del-order]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("هل تريد حذف هذا الطلب من السجل؟")) return;
      await deleteOrderFromFirebase(btn.dataset.delOrder);
      showToast("تم حذف الطلب");
    });
  });

  container.querySelectorAll("[data-view-receipt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setImgSrc("receipt-lightbox-img", btn.dataset.viewReceipt);
      openModal(document.getElementById("receipt-lightbox-modal"));
    });
  });
}

/* ============================================================================
   8. MESSAGES & REVIEWS
   ============================================================================ */

function renderMessagesTab() {
  const container = document.getElementById("admin-messages-container");
  if (!container) return;
  if (adminMessages.length === 0) {
    container.innerHTML = `<div class="rounded-2xl bg-charcoal-slate border border-outline-dark p-6 text-center text-xs font-bold text-muted-on-dark">لا توجد رسائل عملاء بعد.</div>`;
    return;
  }

  container.innerHTML = adminMessages
    .map((m) => {
      const custWa = toEgyptWhatsAppNumber(m.phone);
      const replyUrl = `https://wa.me/${custWa}?text=${encodeURIComponent(`مرحباً ${m.name}، معك RAOUF Store (${OWNER_PHONE_DISPLAY}) بخصوص رسالتك: "${m.message}"`)}`;
      return `
        <div class="rounded-2xl bg-charcoal-slate border border-outline-dark p-4 flex flex-col gap-2.5">
          <div class="flex items-center justify-between border-b border-outline-dark pb-2">
            <strong class="font-extrabold text-sm text-pure-white">${m.name}</strong>
            <span dir="ltr" class="font-mono text-xs text-bronze-gold font-bold">${m.phone}</span>
          </div>
          <p class="font-semibold text-sm text-warm-sand">${m.message}</p>
          <div class="flex flex-wrap items-center gap-2">
            <a href="${replyUrl}" target="_blank" rel="noopener" class="px-4 py-2 rounded-xl bg-[#25D366] text-obsidian font-black text-xs">الرد واتساب</a>
            <a href="tel:${m.phone}" class="px-4 py-2 rounded-xl bg-obsidian border border-outline-dark text-pure-white font-extrabold text-xs">اتصال</a>
            <button type="button" data-del-msg="${m.id}" class="px-3 py-2 rounded-xl bg-obsidian border border-outline-dark text-crimson-accent text-xs font-extrabold">حذف</button>
          </div>
        </div>
      `;
    })
    .join("");

  container.querySelectorAll("[data-del-msg]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await deleteMessageFromFirebase(btn.dataset.delMsg);
      showToast("تم حذف الرسالة");
    });
  });
}

function initReviewsManager() {
  document.getElementById("admin-review-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    await saveReviewToFirebase({
      name: document.getElementById("rev-name").value,
      itemBought: document.getElementById("rev-item").value,
      rating: document.getElementById("rev-rating").value,
      comment: document.getElementById("rev-comment").value
    });
    e.target.reset();
    showToast("تمت إضافة التقييم وظهوره على الصفحة الرئيسية!");
  });
}

function renderReviewsAdminList() {
  const wrap = document.getElementById("admin-reviews-list");
  if (!wrap) return;
  wrap.innerHTML = adminReviews
    .map(
      (r) => `
      <div class="rounded-xl bg-charcoal-slate border border-outline-dark p-3.5 flex flex-col justify-between gap-2 text-xs">
        <div>
          <span class="text-bronze-gold">${"★".repeat(Number(r.rating || 5))}</span>
          <p class="font-bold text-pure-white mt-1">"${r.comment}"</p>
        </div>
        <div class="flex items-center justify-between border-t border-outline-dark pt-2">
          <strong class="text-bronze-gold">${r.name}</strong>
          <button type="button" data-del-rev="${r.id}" class="text-crimson-accent font-extrabold">حذف</button>
        </div>
      </div>
    `
    )
    .join("");

  wrap.querySelectorAll("[data-del-rev]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("حذف هذا التقييم؟")) return;
      await deleteReviewFromFirebase(btn.dataset.delRev);
      showToast("تم حذف التقييم");
    });
  });
}

/* ============================================================================
   9. STORE SETTINGS, PASSWORD CHANGE & RULES COPY
   ============================================================================ */

function initSettingsAndSecurityForms() {
  document.getElementById("admin-settings-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const storePhone = document.getElementById("setting-wa-number").value.trim() || OWNER_PHONE_DISPLAY;
    await updateStoreSettingsInFirebase({
      storePhone,
      whatsappNumber: toEgyptWhatsAppNumber(storePhone),
      vodafoneCashNumber: document.getElementById("setting-vf-number").value.trim() || OWNER_PHONE_DISPLAY,
      shippingFee: Number(document.getElementById("setting-shipping-fee").value),
      freeShippingThreshold: Number(document.getElementById("setting-free-threshold").value),
      bundleDiscountPercent: Number(document.getElementById("setting-bundle-discount").value),
      announcementText: document.getElementById("setting-announcement").value.trim()
    });
    showToast("تم حفظ إعدادات المتجر والواتساب بنجاح!");
  });

  document.getElementById("admin-password-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const curr = document.getElementById("pass-current").value;
    const nw = document.getElementById("pass-new").value;
    const cnf = document.getElementById("pass-confirm").value;
    if (nw !== cnf) {
      showToast("كلمتا المرور الجديدتان غير متطابقتين", "error");
      return;
    }
    try {
      await changeAdminPassword(curr, nw);
      e.target.reset();
      showToast("تم تغيير كلمة مرور المدير بنجاح!");
    } catch (err) {
      showToast(err.message || "تعذر تغيير كلمة المرور", "error");
    }
  });

  document.getElementById("copy-rules-btn")?.addEventListener("click", async () => {
    const code = document.getElementById("firestore-rules-code")?.textContent || "";
    try {
      await navigator.clipboard.writeText(code);
      showToast("تم نسخ قواعد الحماية الصارمة — الصقها في Firestore Rules واضغط Publish");
    } catch (_) {
      showToast("انسخ النص من المربع مباشرة", "error");
    }
  });
}

function initReceiptLightbox() {
  const modal = document.getElementById("receipt-lightbox-modal");
  document.getElementById("close-receipt-lightbox")?.addEventListener("click", () => closeModal(modal));
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeModal(modal);
  });
}

function openModal(modal) {
  if (!modal) return;
  modal.hidden = false;
  requestAnimationFrame(() => modal.classList.add("is-open"));
}

function closeModal(modal) {
  if (!modal) return;
  modal.classList.remove("is-open");
  setTimeout(() => {
    if (!modal.classList.contains("is-open")) modal.hidden = true;
  }, 200);
}

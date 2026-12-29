/**
 * ARKAN | أركان — Dedicated Product Page Controller (product.html)
 * Connects directly to Firebase Firestore (`products` & `settings/store`)
 */
import {
  subscribeToProducts,
  subscribeToSettings,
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
let currentProduct = null;
let storeSettings = getCachedSettings();
let cartController = null;

const state = {
  colorName: "",
  image: "",
  imgVariantClass: "",
  size: "M",
  qty: 1
};

document.addEventListener("DOMContentLoaded", () => {
  cartController = initSharedCartAndTracking();
  initInlineSizeCalculator();

  const params = new URLSearchParams(window.location.search);
  const requestedId = params.get("id") || "arkan-pro-tee";

  subscribeToSettings((s) => {
    storeSettings = s;
    if (currentProduct) renderCompleteTheLookSection();
  });

  subscribeToProducts((products) => {
    allProducts = products;
    const found = products.find((p) => p.id === requestedId) || products[0];
    if (!found) return;

    const isFirstLoad = !currentProduct || currentProduct.id !== found.id;
    currentProduct = found;

    if (isFirstLoad) {
      const firstColor = found.colors?.[0] || {
        name: "أسود فحمي",
        image: found.image,
        imgVariantClass: ""
      };
      state.colorName = firstColor.name;
      state.image = firstColor.image || found.image;
      state.imgVariantClass = firstColor.imgVariantClass || "";
      state.size = found.defaultSize || found.sizes?.[0] || "M";
      state.qty = 1;

      document.title = `${found.name} — ARKAN | أركان`;
      trackEvent("view_item", {
        currency: "EGP",
        value: found.price,
        items: [{ item_id: found.id, item_name: found.name }]
      });
    }

    renderProductDetailView();
    renderCompleteTheLookSection();
    renderRelatedProducts();
  });
});

function renderProductDetailView() {
  if (!currentProduct) return;
  const p = currentProduct;

  const breadcrumbName = document.getElementById("pd-breadcrumb-name");
  if (breadcrumbName) breadcrumbName.textContent = p.name;

  // Main Image & Gallery
  const mainImg = document.getElementById("pd-main-image");
  if (mainImg) {
    mainImg.src = state.image || p.image;
    mainImg.alt = p.name;
    mainImg.className = `w-full h-[460px] md:h-[540px] object-cover ${state.imgVariantClass}`;
  }

  const badgeEl = document.getElementById("pd-badge");
  if (badgeEl) {
    if (p.badge) {
      badgeEl.hidden = false;
      badgeEl.textContent = p.badge;
      badgeEl.className = `absolute top-4 right-4 px-3 py-1 rounded-full font-label text-xs ${
        p.badgeTone === "olive"
          ? "bg-olive-badge text-on-olive-badge"
          : "bg-crimson-accent text-on-crimson-accent"
      }`;
    } else {
      badgeEl.hidden = true;
    }
  }

  const thumbsWrap = document.getElementById("pd-gallery-thumbs");
  if (thumbsWrap) {
    const colorImages = (p.colors || []).map((c) => c.image).filter(Boolean);
    const allImgs = Array.from(
      new Set([p.image, ...(p.gallery || []), ...colorImages].filter(Boolean))
    );
    thumbsWrap.innerHTML = allImgs
      .map(
        (src) => `
        <button
          type="button"
          data-pd-thumb="${src}"
          class="w-20 h-20 rounded-md overflow-hidden border-2 ${
            src === state.image ? "border-bronze-gold" : "border-outline-dark hover:border-warm-sand"
          } bg-charcoal-slate shrink-0 transition-colors"
        >
          <img src="${src}" alt="" class="w-full h-full object-cover">
        </button>
      `
      )
      .join("");

    thumbsWrap.querySelectorAll("[data-pd-thumb]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.image = btn.dataset.pdThumb;
        state.imgVariantClass = "";
        renderProductDetailView();
      });
    });
  }

  // Texts & Pricing
  const skuEl = document.getElementById("pd-sku");
  if (skuEl) skuEl.textContent = p.sku || p.id.toUpperCase();

  const stockEl = document.getElementById("pd-stock");
  if (stockEl) {
    const st = Number(p.stock ?? 20);
    stockEl.textContent = st > 0 ? `متوفر بالمخزن (${st.toLocaleString("ar-EG")} قطعة)` : "نفد حالياً";
  }

  const titleEl = document.getElementById("pd-title");
  if (titleEl) titleEl.textContent = p.name;

  const priceEl = document.getElementById("pd-price");
  if (priceEl) priceEl.textContent = formatPriceAr(p.price);

  const oldPriceEl = document.getElementById("pd-old-price");
  if (oldPriceEl) {
    if (p.oldPrice) {
      oldPriceEl.hidden = false;
      oldPriceEl.textContent = formatPriceAr(p.oldPrice);
    } else {
      oldPriceEl.hidden = true;
    }
  }

  const descEl = document.getElementById("pd-description");
  if (descEl) descEl.textContent = p.description || p.subtitle || "";

  const fabricEl = document.getElementById("pd-fabric");
  if (fabricEl) fabricEl.textContent = p.fabric || "نسيج تقني رياضي عالي الأداء";

  const fitEl = document.getElementById("pd-fit");
  if (fitEl) fitEl.textContent = p.fitType || "Athletic Fit";

  // Compression & Elasticity Meters (if applicable)
  const compWrap = document.getElementById("pd-compression-meters");
  if (compWrap) {
    if (p.compressionLevel) {
      compWrap.hidden = false;
      const cPct = Math.min(100, (Number(p.compressionLevel) / 5) * 100);
      const fPct = Math.min(100, (Number(p.flexibilityLevel || 5) / 5) * 100);
      compWrap.innerHTML = `
        <div class="grid grid-cols-2 gap-4 rounded-lg bg-charcoal-slate border border-outline-dark p-4">
          <div class="flex flex-col gap-1.5">
            <div class="flex justify-between text-xs font-label">
              <span class="text-muted-on-dark">درجة الدعم الضاغط</span>
              <span class="text-bronze-gold">${p.compressionLevel}/٥</span>
            </div>
            <div class="h-2 rounded-full bg-obsidian overflow-hidden">
              <div class="h-full bg-bronze-gold rounded-full" style="width:${cPct}%"></div>
            </div>
          </div>
          <div class="flex flex-col gap-1.5">
            <div class="flex justify-between text-xs font-label">
              <span class="text-muted-on-dark">المرونة الرباعية</span>
              <span class="text-bronze-gold">${p.flexibilityLevel || 5}/٥</span>
            </div>
            <div class="h-2 rounded-full bg-obsidian overflow-hidden">
              <div class="h-full bg-bronze-gold rounded-full" style="width:${fPct}%"></div>
            </div>
          </div>
        </div>
      `;
    } else {
      compWrap.hidden = true;
    }
  }

  // Color Swatches
  const colorLabel = document.getElementById("pd-selected-color");
  if (colorLabel) colorLabel.textContent = state.colorName;

  const swatchesContainer = document.getElementById("pd-swatches");
  if (swatchesContainer) {
    swatchesContainer.innerHTML = (p.colors || [])
      .map(
        (c) => `
        <button
          type="button"
          data-pd-color="${c.name}"
          data-pd-cimg="${c.image || p.image}"
          data-pd-cvar="${c.imgVariantClass || ""}"
          aria-label="${c.name}"
          title="${c.name}"
          class="swatch-btn w-8 h-8 rounded-full ${c.swatchClass || ""} ${
          c.name === state.colorName ? "is-active-dark" : "border border-outline-dark"
        }"
          style="${!c.swatchClass && c.hex ? `background-color:${c.hex}` : ""}"
        ></button>
      `
      )
      .join("");

    swatchesContainer.querySelectorAll("[data-pd-color]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.colorName = btn.dataset.pdColor;
        state.image = btn.dataset.pdCimg;
        state.imgVariantClass = btn.dataset.pdCvar || "";
        renderProductDetailView();
      });
    });
  }

  // Sizes
  const sizesContainer = document.getElementById("pd-sizes");
  if (sizesContainer) {
    sizesContainer.innerHTML = (p.sizes || ["S", "M", "L", "XL"])
      .map(
        (sz) => `
        <button
          type="button"
          data-pd-size="${sz}"
          class="size-pill-btn min-w-12 h-11 px-4 rounded-md border font-mono text-sm ${
            sz === state.size
              ? "is-selected-dark"
              : "bg-charcoal-slate text-on-charcoal-slate border-outline-dark hover:border-bronze-gold"
          }"
        >${sz}</button>
      `
      )
      .join("");

    sizesContainer.querySelectorAll("[data-pd-size]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.size = btn.dataset.pdSize;
        renderProductDetailView();
      });
    });
  }

  // Quantity & Add to Cart
  const qtyValEl = document.getElementById("pd-qty-val");
  if (qtyValEl) qtyValEl.textContent = state.qty.toLocaleString("ar-EG");
}

// Wire Add to Cart & Qty buttons once
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("pd-qty-minus")?.addEventListener("click", () => {
    if (state.qty > 1) {
      state.qty -= 1;
      renderProductDetailView();
    }
  });

  document.getElementById("pd-qty-plus")?.addEventListener("click", () => {
    state.qty += 1;
    renderProductDetailView();
  });

  document.getElementById("pd-add-to-cart-btn")?.addEventListener("click", () => {
    if (!currentProduct) return;
    addItemToCart({
      productId: currentProduct.id,
      name: currentProduct.name,
      price: currentProduct.price,
      color: state.colorName,
      size: state.size,
      image: state.image || currentProduct.image,
      qty: state.qty
    });
    showToast(`تمت إضافة "${currentProduct.name}" (${state.colorName} · ${state.size}) إلى السلة`);
    cartController?.openCartDrawer();
  });

  // Toggle zoom on main image
  const zoomContainer = document.getElementById("pd-zoom-wrap");
  zoomContainer?.addEventListener("click", () => {
    zoomContainer.classList.toggle("is-zoomed");
  });
});

function initInlineSizeCalculator() {
  const hInput = document.getElementById("pd-height-input");
  const wInput = document.getElementById("pd-weight-input");
  const hVal = document.getElementById("pd-height-val");
  const wVal = document.getElementById("pd-weight-val");
  const recBadge = document.getElementById("pd-rec-size");
  const applyBtn = document.getElementById("pd-apply-rec-size");

  if (!hInput || !wInput || !recBadge) return;

  function update() {
    const h = Number(hInput.value);
    const w = Number(wInput.value);
    if (hVal) hVal.textContent = h.toLocaleString("ar-EG");
    if (wVal) wVal.textContent = w.toLocaleString("ar-EG");
    const rec = calculateRecommendedSize(h, w);
    recBadge.dataset.rec = rec;
    recBadge.textContent = rec;
  }

  hInput.addEventListener("input", update);
  wInput.addEventListener("input", update);
  update();

  applyBtn?.addEventListener("click", () => {
    const rec = recBadge.dataset.rec || "M";
    if (currentProduct?.sizes?.includes(rec)) {
      state.size = rec;
      renderProductDetailView();
      showToast(`تم اختيار المقاس المقترح (${rec}) لك`);
    } else {
      showToast(`أقرب مقاس متاح لهذه القطعة هو ${state.size}`);
    }
  });
}

function renderCompleteTheLookSection() {
  const wrap = document.getElementById("pd-complete-look-box");
  if (!wrap || !currentProduct || allProducts.length === 0) return;

  const companion =
    allProducts.find((p) => p.id === currentProduct.completeLookId) ||
    allProducts.find((p) => p.category !== currentProduct.category && p.id !== currentProduct.id);

  if (!companion) {
    wrap.hidden = true;
    return;
  }

  wrap.hidden = false;
  const discountPct = Number(storeSettings.bundleDiscountPercent || 15);
  const sum = Number(currentProduct.price) + Number(companion.price);
  const bundleTotal = Math.round(sum * (1 - discountPct / 100));

  wrap.innerHTML = `
    <div class="flex flex-col sm:flex-row items-center justify-between gap-4">
      <div class="flex items-center gap-4">
        <a href="product.html?id=${encodeURIComponent(companion.id)}" class="shrink-0">
          <img src="${companion.image}" alt="${companion.name}" class="w-20 h-24 rounded-md object-cover border border-outline-light bg-pure-white">
        </a>
        <div class="flex flex-col gap-1">
          <span class="font-label text-xs text-crimson-accent">أكمل الإطلالة · خصم ${discountPct.toLocaleString("ar-EG")}٪ على الطقم المتناسق</span>
          <a href="product.html?id=${encodeURIComponent(companion.id)}" class="font-title text-lg text-on-warm-sand hover:text-crimson-accent transition-colors">
            ${companion.name}
          </a>
          <p class="font-body text-xs text-muted-on-light">${companion.subtitle || ""}</p>
          <p class="font-title text-sm text-obsidian tabular-nums">
            الطقم معاً: <strong>${formatPriceAr(bundleTotal)}</strong>
            <span class="line-through text-muted-on-light text-xs mr-1">${formatPriceAr(sum)}</span>
          </p>
        </div>
      </div>

      <button
        type="button"
        id="pd-add-bundle-btn"
        class="w-full sm:w-auto shrink-0 px-5 py-3 rounded-full bg-obsidian text-pure-white font-label text-xs hover:bg-crimson-accent transition-colors flex items-center justify-center gap-1.5"
      >
        <span class="material-symbols-outlined text-base">add_shopping_cart</span>
        <span>أضف القطعتين بخصم ${discountPct.toLocaleString("ar-EG")}٪</span>
      </button>
    </div>
  `;

  document.getElementById("pd-add-bundle-btn")?.addEventListener("click", () => {
    const p1Price = Math.round(currentProduct.price * (1 - discountPct / 100));
    const p2Price = bundleTotal - p1Price;

    addItemToCart({
      productId: currentProduct.id,
      name: `${currentProduct.name} (طقم متكامل)`,
      price: p1Price,
      color: state.colorName,
      size: state.size,
      image: state.image || currentProduct.image,
      qty: 1
    });
    addItemToCart({
      productId: companion.id,
      name: `${companion.name} (طقم متكامل)`,
      price: p2Price,
      color: companion.colors?.[0]?.name || "أسود / خط أبيض",
      size: companion.sizes?.includes(state.size) ? state.size : companion.defaultSize || "M",
      image: companion.image,
      qty: 1
    });

    showToast("تمت إضافة الإطلالة الكاملة بخصم ١٥٪ إلى سلة التسوق");
    cartController?.openCartDrawer();
  });
}

function renderRelatedProducts() {
  const grid = document.getElementById("pd-related-grid");
  if (!grid || !currentProduct) return;

  const others = allProducts.filter((p) => p.id !== currentProduct.id).slice(0, 3);
  grid.innerHTML = others
    .map(
      (p) => `
      <a href="product.html?id=${encodeURIComponent(p.id)}" class="product-card rounded-lg bg-pure-white text-on-pure-white border border-outline-light p-4 flex flex-col justify-between gap-3">
        <div class="product-img-wrap rounded-md overflow-hidden bg-surface-soft relative">
          <img src="${p.image}" alt="${p.name}" class="w-full h-64 object-cover">
          ${
            p.badge
              ? `<span class="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-crimson-accent text-pure-white font-label text-xs">${p.badge}</span>`
              : ""
          }
        </div>
        <div>
          <div class="flex items-start justify-between gap-2">
            <h3 class="font-title text-base">${p.name}</h3>
            <span class="font-title text-sm text-crimson-accent tabular-nums shrink-0">${formatPriceAr(p.price)}</span>
          </div>
          <p class="font-body text-xs text-muted-on-light mt-1">${p.subtitle || ""}</p>
        </div>
      </a>
    `
    )
    .join("");
}

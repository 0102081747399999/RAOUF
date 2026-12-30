/**
 * RAOUF Store — Dedicated Product Page Controller (product.html)
 * Automatically applies active Firestore Offers & Discounts
 */
import {
  subscribeToProducts,
  subscribeToOffers,
  subscribeToSettings,
  addItemToCart,
  getCachedSettings,
  computeEffectivePricing,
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
let allOffers = [];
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

  subscribeToOffers((offers) => {
    allOffers = offers;
    if (currentProduct) {
      renderProductDetailView();
      renderCompleteTheLookSection();
      renderRelatedProducts();
    }
  });

  subscribeToProducts((products) => {
    allProducts = products.filter((p) => p.active !== false);
    const found = allProducts.find((p) => p.id === requestedId) || allProducts[0];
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

      document.title = `${found.name} — RAOUF Store`;
      const pricing = computeEffectivePricing(found, allOffers);
      trackEvent("view_item", {
        currency: "EGP",
        value: pricing.effectivePrice,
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
  const pricing = computeEffectivePricing(p, allOffers);

  const breadcrumbName = document.getElementById("pd-breadcrumb-name");
  if (breadcrumbName) breadcrumbName.textContent = p.name;

  const mainImg = document.getElementById("pd-main-image");
  if (mainImg) {
    mainImg.src = state.image || p.image;
    mainImg.alt = p.name;
    mainImg.className = `w-full h-[390px] md:h-[520px] object-cover ${state.imgVariantClass}`;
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
          class="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 ${
            src === state.image ? "border-bronze-gold" : "border-outline-dark"
          } bg-charcoal-slate shrink-0"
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

  const skuEl = document.getElementById("pd-sku");
  if (skuEl) skuEl.textContent = p.sku || p.id.toUpperCase();

  const titleEl = document.getElementById("pd-title");
  if (titleEl) titleEl.textContent = p.name;

  const priceEl = document.getElementById("pd-price");
  if (priceEl) priceEl.innerHTML = formatPriceHTML(pricing.effectivePrice);

  const oldPriceEl = document.getElementById("pd-old-price");
  if (oldPriceEl) {
    if (pricing.hasDiscount) {
      oldPriceEl.hidden = false;
      oldPriceEl.textContent = formatPriceEGP(pricing.originalPrice);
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

  const waBtn = document.getElementById("pd-whatsapp-order-btn");
  if (waBtn) {
    const waTarget = toEgyptWhatsAppNumber(storeSettings.whatsappNumber || OWNER_WHATSAPP_INTL);
    const msg = `مرحباً RAOUF Store، أريد طلب:\n*${p.name}*\nاللون: ${state.colorName}\nالمقاس: ${state.size}\nالعدد: ${state.qty}\nالسعر: ${formatPriceEGP(pricing.effectivePrice * state.qty)}`;
    waBtn.href = `https://wa.me/${waTarget}?text=${encodeURIComponent(msg)}`;
  }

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

  const sizesContainer = document.getElementById("pd-sizes");
  if (sizesContainer) {
    sizesContainer.innerHTML = (p.sizes || ["S", "M", "L", "XL"])
      .map(
        (sz) => `
        <button
          type="button"
          data-pd-size="${sz}"
          dir="ltr"
          class="size-pill-btn min-w-12 h-11 px-4 rounded-xl border text-sm ${
            sz === state.size
              ? "is-selected-dark"
              : "bg-charcoal-slate text-pure-white border-outline-dark hover:border-bronze-gold"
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

  const qtyValEl = document.getElementById("pd-qty-val");
  if (qtyValEl) qtyValEl.textContent = String(state.qty);
}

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
    const pricing = computeEffectivePricing(currentProduct, allOffers);
    addItemToCart({
      productId: currentProduct.id,
      name: currentProduct.name,
      price: pricing.effectivePrice,
      color: state.colorName,
      size: state.size,
      image: state.image || currentProduct.image,
      qty: state.qty
    });
    showToast(`تمت إضافة "${currentProduct.name}" إلى السلة`);
    cartController?.openCartDrawer();
  });

  const zoomContainer = document.getElementById("pd-zoom-wrap");
  zoomContainer?.addEventListener("click", () => zoomContainer.classList.toggle("is-zoomed"));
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
    if (hVal) hVal.textContent = `${h} cm`;
    if (wVal) wVal.textContent = `${w} kg`;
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
      showToast(`تم اختيار المقاس (${rec})`);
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
  const p1 = computeEffectivePricing(currentProduct, allOffers).effectivePrice;
  const p2 = computeEffectivePricing(companion, allOffers).effectivePrice;
  const discountPct = Number(storeSettings.bundleDiscountPercent || 15);
  const sum = p1 + p2;
  const bundleTotal = Math.round(sum * (1 - discountPct / 100));

  wrap.innerHTML = `
    <div class="flex flex-col sm:flex-row items-center justify-between gap-4">
      <div class="flex items-center gap-3.5 w-full sm:w-auto">
        <a href="product.html?id=${encodeURIComponent(companion.id)}" class="shrink-0">
          <img src="${companion.image}" alt="${companion.name}" class="w-20 h-24 rounded-xl object-cover border border-outline-light bg-pure-white">
        </a>
        <div class="flex flex-col gap-1 text-right">
          <span class="font-extrabold text-xs text-crimson-accent">أكمل الإطلالة · خصم ${discountPct}%</span>
          <a href="product.html?id=${encodeURIComponent(companion.id)}" class="font-black text-base text-obsidian hover:text-crimson-accent">
            ${companion.name}
          </a>
          <p class="font-bold text-xs text-obsidian">
            الطقم معاً: <strong dir="ltr" class="text-crimson-accent font-black">${formatPriceEGP(bundleTotal)}</strong>
            <span dir="ltr" class="line-through text-muted-on-light mr-1">${formatPriceEGP(sum)}</span>
          </p>
        </div>
      </div>

      <button
        type="button"
        id="pd-add-bundle-btn"
        class="w-full sm:w-auto shrink-0 px-5 py-3 rounded-full bg-obsidian text-pure-white font-extrabold text-xs hover:bg-crimson-accent transition-colors"
      >
        أضف القطعتين · <span dir="ltr">${formatPriceEGP(bundleTotal)}</span>
      </button>
    </div>
  `;

  document.getElementById("pd-add-bundle-btn")?.addEventListener("click", () => {
    const p1Price = Math.round(p1 * (1 - discountPct / 100));
    const p2Price = bundleTotal - p1Price;

    addItemToCart({
      productId: currentProduct.id,
      name: `${currentProduct.name} (طقم)`,
      price: p1Price,
      color: state.colorName,
      size: state.size,
      image: state.image || currentProduct.image,
      qty: 1
    });
    addItemToCart({
      productId: companion.id,
      name: `${companion.name} (طقم)`,
      price: p2Price,
      color: companion.colors?.[0]?.name || "أسود / خط أبيض",
      size: companion.sizes?.includes(state.size) ? state.size : companion.defaultSize || "M",
      image: companion.image,
      qty: 1
    });

    showToast(`تمت إضافة الطقم بخصم ${discountPct}% للسلة`);
    cartController?.openCartDrawer();
  });
}

function renderRelatedProducts() {
  const grid = document.getElementById("pd-related-grid");
  if (!grid || !currentProduct) return;

  const others = allProducts.filter((p) => p.id !== currentProduct.id).slice(0, 3);
  grid.innerHTML = others
    .map((p) => {
      const pr = computeEffectivePricing(p, allOffers);
      return `
        <a href="product.html?id=${encodeURIComponent(p.id)}" class="product-card rounded-2xl bg-pure-white text-obsidian border border-outline-light p-4 flex flex-col justify-between gap-3">
          <div class="product-img-wrap bg-surface-soft">
            <img src="${p.image}" alt="${p.name}" class="w-full h-64 object-cover">
          </div>
          <div>
            <div class="flex items-start justify-between gap-2">
              <h3 class="font-extrabold text-base text-right">${p.name}</h3>
              <div class="text-sm text-crimson-accent shrink-0">${formatPriceHTML(pr.effectivePrice)}</div>
            </div>
            <p class="font-semibold text-xs text-muted-on-light mt-1 text-right">${p.subtitle || ""}</p>
          </div>
        </a>
      `;
    })
    .join("");
}

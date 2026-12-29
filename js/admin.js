/**
 * ARKAN | أركان — Firebase Admin Dashboard Controller (admin.html)
 * Real-time Orders, Vodafone Cash Receipts, Products CRUD, Store Settings & Rules Setup Helper
 */
import {
  subscribeToProducts,
  subscribeToOrders,
  subscribeToSettings,
  subscribeToFirebaseStatus,
  saveProductToFirebase,
  deleteProductFromFirebase,
  updateOrderStatusInFirebase,
  updateStoreSettingsInFirebase,
  seedDatabaseToFirebase
} from "./data-service.js";
import { formatPriceAr, showToast } from "./cart-drawer.js";

let adminProducts = [];
let adminOrders = [];

const FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /products/{productId} { allow read, write: if true; }
    match /orders/{orderId} { allow read, write: if true; }
    match /carts/{cartId} { allow read, write: if true; }
    match /settings/{docId} { allow read, write: if true; }
  }
}`;

document.addEventListener("DOMContentLoaded", () => {
  initAdminTabs();
  initRulesHelper();
  initProductFormModal();
  initSettingsForm();
  initReceiptLightbox();

  // Firebase status banner
  subscribeToFirebaseStatus(({ status }) => {
    const badge = document.getElementById("admin-fb-status-badge");
    const rulesAlert = document.getElementById("admin-rules-alert");
    if (!badge) return;

    if (status === "connected") {
      badge.className =
        "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 font-label text-xs";
      badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span>متصل مباشرة بـ Firebase (raouf-662e3)</span>`;
      if (rulesAlert) rulesAlert.hidden = true;
    } else if (status === "rules_needed") {
      badge.className =
        "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-950/80 border border-bronze-gold text-bronze-gold font-label text-xs";
      badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-bronze-gold"></span><span>بانتظار تفعيل قواعد Firestore Rules</span>`;
      if (rulesAlert) rulesAlert.hidden = false;
    } else {
      badge.className =
        "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-charcoal-slate border border-outline-dark text-muted-on-dark font-label text-xs";
      badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-bronze-gold animate-pulse"></span><span>جاري فحص اتصال Firebase...</span>`;
    }
  });

  // Live Products subscription
  subscribeToProducts((products) => {
    adminProducts = products;
    renderAdminStats();
    renderAdminProductsTable();
  });

  // Live Orders subscription
  subscribeToOrders((orders) => {
    adminOrders = orders;
    renderAdminStats();
    renderAdminOrdersList();
  });

  // Live Store Settings subscription
  subscribeToSettings((settings) => {
    const vfInput = document.getElementById("setting-vf-number");
    const shipInput = document.getElementById("setting-shipping-fee");
    const freeInput = document.getElementById("setting-free-threshold");
    const bundleInput = document.getElementById("setting-bundle-discount");
    const annInput = document.getElementById("setting-announcement");

    if (vfInput) vfInput.value = settings.vodafoneCashNumber || "";
    if (shipInput) shipInput.value = settings.shippingFee ?? 65;
    if (freeInput) freeInput.value = settings.freeShippingThreshold ?? 1500;
    if (bundleInput) bundleInput.value = settings.bundleDiscountPercent ?? 15;
    if (annInput) annInput.value = settings.announcementText || "";
  });

  // Seed / Sync Catalog button
  document.getElementById("seed-firebase-btn")?.addEventListener("click", async () => {
    try {
      const res = await seedDatabaseToFirebase(true);
      showToast(`تمت مزامنة ورفع ${res.count} منتجات إلى Firebase بنجاح!`, "success");
    } catch (err) {
      showToast("تعذر الكتابة في Firestore — تأكد من تفعيل Firestore Rules المعروضة أعلاه", "error");
    }
  });
});

function initAdminTabs() {
  const tabBtns = document.querySelectorAll("[data-admin-tab]");
  const panels = document.querySelectorAll("[data-admin-panel]");

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.adminTab;
      tabBtns.forEach((b) => {
        const active = b.dataset.adminTab === target;
        b.className = active
          ? "px-5 py-2.5 rounded-full bg-bronze-gold text-obsidian font-label text-sm transition-colors"
          : "px-5 py-2.5 rounded-full bg-charcoal-slate text-pure-white border border-outline-dark hover:border-bronze-gold font-label text-sm transition-colors";
      });
      panels.forEach((p) => {
        p.hidden = p.dataset.adminPanel !== target;
      });
    });
  });
}

function initRulesHelper() {
  const codeBlock = document.getElementById("firestore-rules-code");
  if (codeBlock) codeBlock.textContent = FIRESTORE_RULES_SNIPPET;

  document.getElementById("copy-rules-btn")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(FIRESTORE_RULES_SNIPPET);
      showToast("تم نسخ قواعد Firestore Rules — الصقها في Firebase Console واضغط Publish");
    } catch (_) {
      showToast("انسخ النص من المربع مباشرة", "error");
    }
  });
}

function renderAdminStats() {
  const totalRevenue = adminOrders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + Number(o.total || 0), 0);
  const vfOrders = adminOrders.filter((o) => o.paymentMethod === "vodafone_cash").length;
  const pendingOrders = adminOrders.filter((o) => !o.status || o.status === "pending").length;

  const elProducts = document.getElementById("stat-products-count");
  const elOrders = document.getElementById("stat-orders-count");
  const elPending = document.getElementById("stat-pending-count");
  const elRevenue = document.getElementById("stat-revenue-total");
  const elVf = document.getElementById("stat-vf-count");

  if (elProducts) elProducts.textContent = adminProducts.length.toLocaleString("ar-EG");
  if (elOrders) elOrders.textContent = adminOrders.length.toLocaleString("ar-EG");
  if (elPending) elPending.textContent = pendingOrders.toLocaleString("ar-EG");
  if (elRevenue) elRevenue.textContent = formatPriceAr(totalRevenue);
  if (elVf) elVf.textContent = vfOrders.toLocaleString("ar-EG");
}

/* ============================================================================
   1. ORDERS LIST & VODAFONE CASH RECEIPT VIEWER
   ============================================================================ */

function renderAdminOrdersList() {
  const container = document.getElementById("admin-orders-container");
  if (!container) return;

  if (adminOrders.length === 0) {
    container.innerHTML = `
      <div class="rounded-lg bg-charcoal-slate border border-outline-dark p-10 text-center">
        <span class="material-symbols-outlined text-4xl text-muted-on-dark">receipt_long</span>
        <p class="font-title text-lg text-pure-white mt-2">لا توجد طلبات مسجلة حتى الآن</p>
        <p class="font-body text-sm text-muted-on-dark mt-1">عند إتمام أي عميل لطلب من المتجر سيظهر هنا في اللحظة نفسها من Firebase.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = adminOrders
    .map((order) => {
      const receiptImg = order.receiptUrl || order.receiptPreview || null;
      const itemsHtml = (order.items || [])
        .map(
          (item) => `
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-obsidian border border-outline-dark text-xs">
            <strong class="text-pure-white">${item.name}</strong>
            <span class="text-muted-on-dark">(${item.color} · ${item.size})</span>
            <span class="font-mono text-bronze-gold">×${item.qty}</span>
          </span>
        `
        )
        .join("");

      return `
        <div class="rounded-lg bg-charcoal-slate border border-outline-dark p-5 flex flex-col gap-4">
          <div class="flex flex-wrap items-center justify-between gap-3 border-b border-outline-dark pb-3">
            <div class="flex items-center gap-3">
              <span class="font-mono text-base text-bronze-gold font-bold">${order.orderNumber}</span>
              <span class="px-2.5 py-0.5 rounded-full text-xs font-label ${
                order.paymentMethod === "vodafone_cash"
                  ? "bg-crimson-accent text-pure-white"
                  : "bg-warm-sand text-on-warm-sand"
              }">
                ${order.paymentMethod === "vodafone_cash" ? "فودافون كاش" : "الدفع عند الاستلام"}
              </span>
            </div>

            <div class="flex items-center gap-2">
              <label class="font-label text-xs text-muted-on-dark">حالة الطلب:</label>
              <select
                data-order-status-select="${order.orderNumber}"
                class="rounded-md bg-obsidian border border-outline-dark text-pure-white font-label text-xs px-3 py-1.5 focus:border-bronze-gold"
              >
                <option value="pending" ${order.status === "pending" ? "selected" : ""}>قيد المراجعة</option>
                <option value="confirmed" ${order.status === "confirmed" ? "selected" : ""}>تم التأكيد</option>
                <option value="shipped" ${order.status === "shipped" ? "selected" : ""}>جاري الشحن</option>
                <option value="delivered" ${order.status === "delivered" ? "selected" : ""}>تم التسليم</option>
                <option value="cancelled" ${order.status === "cancelled" ? "selected" : ""}>ملغي</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
            <div class="md:col-span-5 text-sm flex flex-col gap-1">
              <p><span class="text-muted-on-dark">العميل:</span> <strong class="text-pure-white">${order.customerName}</strong></p>
              <p><span class="text-muted-on-dark">الهاتف:</span> <span class="font-mono text-pure-white">${order.customerPhone}</span></p>
              <p><span class="text-muted-on-dark">العنوان:</span> ${order.governorate} — ${order.address}</p>
              ${order.notes ? `<p><span class="text-muted-on-dark">ملاحظات:</span> ${order.notes}</p>` : ""}
            </div>

            <div class="md:col-span-5 flex flex-col gap-2">
              <span class="font-label text-xs text-muted-on-dark">القطع المطلوبة:</span>
              <div class="flex flex-wrap gap-1.5">${itemsHtml}</div>
            </div>

            <div class="md:col-span-2 flex flex-col items-end justify-between gap-2">
              <div class="text-left">
                <span class="text-xs text-muted-on-dark block">الإجمالي</span>
                <span class="font-title text-lg text-bronze-gold tabular-nums">${formatPriceAr(order.total)}</span>
              </div>
              ${
                receiptImg
                  ? `
                  <button
                    type="button"
                    data-view-receipt="${receiptImg}"
                    class="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-obsidian border border-bronze-gold text-bronze-gold font-label text-xs hover:bg-bronze-gold hover:text-obsidian transition-colors"
                  >
                    <span class="material-symbols-outlined text-sm">image</span>
                    <span>معاينة الإيصال</span>
                  </button>
                `
                  : ""
              }
            </div>
          </div>
        </div>
      `;
    })
    .join("");

  container.querySelectorAll("[data-order-status-select]").forEach((sel) => {
    sel.addEventListener("change", async () => {
      const orderNum = sel.dataset.orderStatusSelect;
      try {
        await updateOrderStatusInFirebase(orderNum, sel.value);
        showToast(`تم تحديث حالة الطلب ${orderNum} في Firebase`);
      } catch (_) {
        showToast("تعذر تحديث الحالة — تحقق من قواعد Firestore", "error");
      }
    });
  });

  container.querySelectorAll("[data-view-receipt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openReceiptLightbox(btn.dataset.viewReceipt);
    });
  });
}

function initReceiptLightbox() {
  const modal = document.getElementById("receipt-lightbox-modal");
  const closeBtn = document.getElementById("close-receipt-lightbox");
  closeBtn?.addEventListener("click", () => {
    if (modal) {
      modal.classList.remove("is-open");
      modal.hidden = true;
    }
  });
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) {
      modal.classList.remove("is-open");
      modal.hidden = true;
    }
  });
}

function openReceiptLightbox(imgUrl) {
  const modal = document.getElementById("receipt-lightbox-modal");
  const img = document.getElementById("receipt-lightbox-img");
  if (!modal || !img) return;
  img.src = imgUrl;
  modal.hidden = false;
  requestAnimationFrame(() => modal.classList.add("is-open"));
}

/* ============================================================================
   2. PRODUCTS CRUD IN FIREBASE FIRESTORE
   ============================================================================ */

function renderAdminProductsTable() {
  const tbody = document.getElementById("admin-products-tbody");
  if (!tbody) return;

  const categoryLabels = {
    tees: "تيشيرتات رياضية",
    shorts: "شورتات مخططة",
    leggings: "استريتشات ضاغطة"
  };

  tbody.innerHTML = adminProducts
    .map(
      (p) => `
      <tr class="border-b border-outline-dark hover:bg-obsidian/40">
        <td class="py-3 px-4">
          <div class="flex items-center gap-3">
            <img src="${p.image}" alt="${p.name}" class="w-12 h-14 rounded object-cover border border-outline-dark">
            <div>
              <p class="font-title text-sm text-pure-white">${p.name}</p>
              <span class="font-mono text-xs text-muted-on-dark">${p.sku || p.id}</span>
            </div>
          </div>
        </td>
        <td class="py-3 px-4 font-label text-xs text-muted-on-dark">${categoryLabels[p.category] || p.category}</td>
        <td class="py-3 px-4 font-title text-sm text-bronze-gold tabular-nums">${formatPriceAr(p.price)}</td>
        <td class="py-3 px-4 font-mono text-xs text-pure-white">${p.stock ?? 25}</td>
        <td class="py-3 px-4">
          ${
            p.badge
              ? `<span class="px-2.5 py-0.5 rounded-full bg-crimson-accent text-pure-white font-label text-xs">${p.badge}</span>`
              : `<span class="text-xs text-muted-on-dark">—</span>`
          }
        </td>
        <td class="py-3 px-4">
          <div class="flex items-center gap-2">
            <button type="button" data-edit-prod="${p.id}" class="px-3 py-1.5 rounded bg-obsidian border border-outline-dark hover:border-bronze-gold text-xs font-label">تعديل</button>
            <button type="button" data-del-prod="${p.id}" class="px-3 py-1.5 rounded bg-obsidian border border-outline-dark hover:border-crimson-accent text-crimson-accent text-xs font-label">حذف</button>
          </div>
        </td>
      </tr>
    `
    )
    .join("");

  tbody.querySelectorAll("[data-edit-prod]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const prod = adminProducts.find((x) => x.id === btn.dataset.editProd);
      if (prod) openProductEditor(prod);
    });
  });

  tbody.querySelectorAll("[data-del-prod]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const prodId = btn.dataset.delProd;
      if (!confirm("هل أنت متأكد من حذف هذا المنتج من Firebase؟")) return;
      try {
        await deleteProductFromFirebase(prodId);
        showToast("تم حذف المنتج من Firebase بنجاح");
      } catch (_) {
        showToast("تعذر حذف المنتج — تأكد من تفعيل قواعد Firestore", "error");
      }
    });
  });
}

function initProductFormModal() {
  const modal = document.getElementById("product-editor-modal");
  const openNewBtn = document.getElementById("add-new-product-btn");
  const closeBtn = document.getElementById("close-product-editor");
  const form = document.getElementById("product-editor-form");

  openNewBtn?.addEventListener("click", () => openProductEditor(null));
  closeBtn?.addEventListener("click", () => {
    if (modal) {
      modal.classList.remove("is-open");
      modal.hidden = true;
    }
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("prod-id").value.trim();
    const existing = adminProducts.find((p) => p.id === id);

    const name = document.getElementById("prod-name").value.trim();
    const subtitle = document.getElementById("prod-subtitle").value.trim();
    const price = Number(document.getElementById("prod-price").value);
    const category = document.getElementById("prod-category").value;
    const gender = document.getElementById("prod-gender").value;
    const stock = Number(document.getElementById("prod-stock").value || 25);
    const badge = document.getElementById("prod-badge").value.trim();
    const image = document.getElementById("prod-image").value.trim() || "images/image_2.png";
    const isNew = document.getElementById("prod-is-new").checked;

    const defaultColorsByCategory =
      category === "shorts"
        ? [
            { name: "أسود / خط أبيض", swatchClass: "swatch-striped-black-white", image },
            { name: "أسود / خط بيج", swatchClass: "swatch-striped-black-beige", image }
          ]
        : [
            { name: "أحمر داكن", swatchClass: "bg-crimson-accent", image },
            { name: "زيتي غامق", swatchClass: "bg-olive-badge", image: "images/image_4.png" },
            { name: "بيج رملي", swatchClass: "bg-warm-sand", image: "images/image_3.png" },
            { name: "أبيض نقي", swatchClass: "bg-pure-white", image: "images/image_3.png", imgVariantClass: "img-variant-white" }
          ];

    const payload = {
      ...(existing || {}),
      id: id || undefined,
      name,
      subtitle,
      price,
      category,
      gender,
      stock,
      badge,
      badgeTone: existing?.badgeTone || "crimson",
      image,
      isNew,
      sizes: existing?.sizes || ["S", "M", "L", "XL", "XXL"],
      colors: existing?.colors || defaultColorsByCategory,
      sortOrder: existing?.sortOrder ?? adminProducts.length + 1
    };

    try {
      await saveProductToFirebase(payload);
      showToast("تم حفظ المنتج ومزامنته مع Firebase بنجاح!", "success");
      if (modal) {
        modal.classList.remove("is-open");
        modal.hidden = true;
      }
    } catch (_) {
      showToast("تعذر حفظ المنتج — تأكد من نشر قواعد Firestore Rules", "error");
    }
  });
}

function openProductEditor(prod) {
  const modal = document.getElementById("product-editor-modal");
  const heading = document.getElementById("product-editor-title");
  if (!modal) return;

  if (heading) heading.textContent = prod ? `تعديل: ${prod.name}` : "إضافة منتج جديد إلى Firebase";
  document.getElementById("prod-id").value = prod?.id || "";
  document.getElementById("prod-name").value = prod?.name || "";
  document.getElementById("prod-subtitle").value = prod?.subtitle || "";
  document.getElementById("prod-price").value = prod?.price ?? 850;
  document.getElementById("prod-category").value = prod?.category || "tees";
  document.getElementById("prod-gender").value = prod?.gender || "mens";
  document.getElementById("prod-stock").value = prod?.stock ?? 30;
  document.getElementById("prod-badge").value = prod?.badge || "جديد";
  document.getElementById("prod-image").value = prod?.image || "images/image_2.png";
  document.getElementById("prod-is-new").checked = Boolean(prod?.isNew ?? true);

  modal.hidden = false;
  requestAnimationFrame(() => modal.classList.add("is-open"));
}

/* ============================================================================
   3. STORE SETTINGS FORM IN FIREBASE FIRESTORE
   ============================================================================ */

function initSettingsForm() {
  const form = document.getElementById("admin-settings-form");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await updateStoreSettingsInFirebase({
        vodafoneCashNumber: document.getElementById("setting-vf-number").value.trim(),
        shippingFee: Number(document.getElementById("setting-shipping-fee").value),
        freeShippingThreshold: Number(document.getElementById("setting-free-threshold").value),
        bundleDiscountPercent: Number(document.getElementById("setting-bundle-discount").value),
        announcementText: document.getElementById("setting-announcement").value.trim()
      });
      showToast("تم حفظ إعدادات المتجر في Firebase وتحديث الواجهة فوراً!", "success");
    } catch (_) {
      showToast("تعذر حفظ الإعدادات — تأكد من نشر قواعد Firestore Rules", "error");
    }
  });
}

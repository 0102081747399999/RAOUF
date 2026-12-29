/**
 * ARKAN | أركان — Mobile-First Dashboard Controller (dashboard.html & admin.html)
 * Real-time Customer Orders, WhatsApp 01023403147 Integration, Customer Messages, Products & Settings
 */
import {
  subscribeToProducts,
  subscribeToOrders,
  subscribeToMessages,
  subscribeToSettings,
  subscribeToFirebaseStatus,
  saveProductToFirebase,
  deleteProductFromFirebase,
  updateOrderStatusInFirebase,
  updateStoreSettingsInFirebase,
  seedDatabaseToFirebase,
  buildOwnerToCustomerWhatsAppUrl,
  buildOrderToOwnerWhatsAppUrl,
  toEgyptWhatsAppNumber
} from "./data-service.js";
import { OWNER_PHONE_DISPLAY, OWNER_WHATSAPP_INTL } from "./seed-data.js";
import { formatPriceEGP, formatPriceHTML, showToast } from "./cart-drawer.js";

let adminProducts = [];
let adminOrders = [];
let adminMessages = [];

const FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /products/{productId} { allow read, write: if true; }
    match /orders/{orderId} { allow read, write: if true; }
    match /carts/{cartId} { allow read, write: if true; }
    match /messages/{msgId} { allow read, write: if true; }
    match /reviews/{revId} { allow read, write: if true; }
    match /settings/{docId} { allow read, write: if true; }
  }
}`;

document.addEventListener("DOMContentLoaded", () => {
  initAdminTabs();
  initRulesHelper();
  initProductFormModal();
  initSettingsForm();
  initReceiptLightbox();

  subscribeToFirebaseStatus(({ status }) => {
    const badge = document.getElementById("admin-fb-status-badge");
    const rulesAlert = document.getElementById("admin-rules-alert");
    if (!badge) return;

    if (status === "connected") {
      badge.className =
        "inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/90 border border-emerald-500/40 text-emerald-300 font-extrabold text-xs";
      badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span>متصل بـ Firebase</span>`;
      if (rulesAlert) rulesAlert.hidden = true;
    } else if (status === "rules_needed") {
      badge.className =
        "inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-950/90 border border-bronze-gold text-bronze-gold font-extrabold text-xs";
      badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-bronze-gold"></span><span>تفعيل قواعد Firestore</span>`;
      if (rulesAlert) rulesAlert.hidden = false;
    } else {
      badge.className =
        "inline-flex items-center gap-2 px-3 py-1 rounded-full bg-charcoal-slate border border-outline-dark text-muted-on-dark font-bold text-xs";
      badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-bronze-gold animate-pulse"></span><span>جاري الاتصال...</span>`;
    }
  });

  subscribeToProducts((products) => {
    adminProducts = products;
    renderAdminStats();
    renderAdminProductsList();
  });

  subscribeToOrders((orders) => {
    adminOrders = orders;
    renderAdminStats();
    renderAdminOrdersList();
  });

  subscribeToMessages((messages) => {
    adminMessages = messages;
    renderAdminStats();
    renderAdminMessagesList();
  });

  subscribeToSettings((settings) => {
    const vfInput = document.getElementById("setting-vf-number");
    const waInput = document.getElementById("setting-wa-number");
    const shipInput = document.getElementById("setting-shipping-fee");
    const freeInput = document.getElementById("setting-free-threshold");
    const bundleInput = document.getElementById("setting-bundle-discount");
    const annInput = document.getElementById("setting-announcement");

    if (vfInput) vfInput.value = settings.vodafoneCashNumber || OWNER_PHONE_DISPLAY;
    if (waInput) waInput.value = settings.storePhone || OWNER_PHONE_DISPLAY;
    if (shipInput) shipInput.value = settings.shippingFee ?? 60;
    if (freeInput) freeInput.value = settings.freeShippingThreshold ?? 1500;
    if (bundleInput) bundleInput.value = settings.bundleDiscountPercent ?? 15;
    if (annInput) annInput.value = settings.announcementText || "";
  });

  document.getElementById("seed-firebase-btn")?.addEventListener("click", async () => {
    try {
      const res = await seedDatabaseToFirebase(true);
      showToast(`تمت مزامنة ${res.count} منتجات إلى Firebase بنجاح!`, "success");
    } catch (_) {
      showToast("يرجى لصق قواعد Firestore Rules المعروضة أولاً في Firebase Console", "error");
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
          ? "justify-center px-4 py-2.5 rounded-xl sm:rounded-full gold-gradient-btn font-extrabold text-xs sm:text-sm flex items-center gap-1.5"
          : "justify-center px-4 py-2.5 rounded-xl sm:rounded-full bg-charcoal-slate text-pure-white border border-outline-dark hover:border-bronze-gold font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-colors";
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
      showToast("تم نسخ قواعد Firestore — الصقها في Firebase Console واضغط Publish");
    } catch (_) {
      showToast("انسخ النص من المربع مباشرة", "error");
    }
  });
}

function renderAdminStats() {
  const totalRevenue = adminOrders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + Number(o.total || 0), 0);
  const pendingOrders = adminOrders.filter((o) => !o.status || o.status === "pending").length;

  const elProducts = document.getElementById("stat-products-count");
  const elOrders = document.getElementById("stat-orders-count");
  const elPending = document.getElementById("stat-pending-count");
  const elRevenue = document.getElementById("stat-revenue-total");
  const elMsgs = document.getElementById("stat-messages-count");
  const msgTabCount = document.getElementById("tab-messages-badge");
  const ordTabCount = document.getElementById("tab-orders-badge");

  if (elProducts) elProducts.textContent = String(adminProducts.length);
  if (elOrders) elOrders.textContent = String(adminOrders.length);
  if (elPending) elPending.textContent = String(pendingOrders);
  if (elRevenue) elRevenue.textContent = formatPriceEGP(totalRevenue);
  if (elMsgs) elMsgs.textContent = String(adminMessages.length);
  if (msgTabCount) msgTabCount.textContent = String(adminMessages.length);
  if (ordTabCount) ordTabCount.textContent = String(adminOrders.length);
}

/* ============================================================================
   1. CUSTOMER ORDERS + 1-TAP WHATSAPP (01023403147)
   ============================================================================ */

function renderAdminOrdersList() {
  const container = document.getElementById("admin-orders-container");
  if (!container) return;

  if (adminOrders.length === 0) {
    container.innerHTML = `
      <div class="rounded-2xl bg-charcoal-slate border border-outline-dark p-8 text-center flex flex-col items-center gap-2">
        <span class="material-symbols-outlined text-4xl text-bronze-gold">receipt_long</span>
        <p class="font-extrabold text-lg text-pure-white">لا توجد طلبات مسجلة حالياً</p>
        <p class="font-semibold text-xs text-muted-on-dark">بمجرد طلب أي عميل من الموقع سيظهر طلبه هنا فوراً مع زر التواصل عبر واتساب (${OWNER_PHONE_DISPLAY}).</p>
      </div>
    `;
    return;
  }

  container.innerHTML = adminOrders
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
            <div dir="ltr" class="font-black text-bronze-gold shrink-0">
              ${item.qty} × ${Number(item.price).toLocaleString("en-US")} EGP
            </div>
          </div>
        `
        )
        .join("");

      return `
        <article class="rounded-2xl bg-charcoal-slate border border-outline-dark p-4 sm:p-5 flex flex-col gap-4">
          <!-- Order Top Row -->
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-outline-dark pb-3">
            <div class="flex items-center gap-2">
              <span dir="ltr" class="font-mono font-black text-base text-bronze-gold">${order.orderNumber}</span>
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                order.paymentMethod === "vodafone_cash"
                  ? "bg-crimson-accent text-pure-white"
                  : "bg-warm-sand text-obsidian"
              }">
                ${order.paymentMethod === "vodafone_cash" ? "فودافون كاش" : "الدفع عند الاستلام"}
              </span>
            </div>

            <div class="text-lg text-bronze-gold">${formatPriceHTML(order.total)}</div>
          </div>

          <!-- Customer Info -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="flex flex-col gap-1.5 text-sm text-right">
              <p><span class="text-muted-on-dark font-bold">العميل:</span> <strong class="font-extrabold text-pure-white">${order.customerName}</strong></p>
              <p><span class="text-muted-on-dark font-bold">الموبايل:</span> <strong dir="ltr" class="font-mono text-pure-white">${order.customerPhone}</strong></p>
              <p><span class="text-muted-on-dark font-bold">عنوان التوصيل:</span> <span class="font-bold text-warm-sand">${order.governorate} — ${order.address}</span></p>
              ${order.notes ? `<p><span class="text-muted-on-dark font-bold">ملاحظات:</span> ${order.notes}</p>` : ""}
            </div>

            <!-- Ordered Items -->
            <div class="flex flex-col gap-1.5">
              <span class="font-extrabold text-xs text-muted-on-dark">المنتجات المطلوبة:</span>
              ${itemsHtml}
            </div>
          </div>

          <!-- Status Update + Mobile WhatsApp & Call Actions -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-outline-dark pt-3">
            <div class="flex items-center gap-2">
              <label class="font-extrabold text-xs text-muted-on-dark shrink-0">الحالة:</label>
              <select
                data-order-status-select="${order.orderNumber}"
                class="flex-1 sm:flex-initial rounded-xl bg-obsidian border border-outline-dark text-pure-white font-extrabold text-xs px-3 py-2 focus:border-bronze-gold"
              >
                <option value="pending" ${order.status === "pending" ? "selected" : ""}>قيد المراجعة</option>
                <option value="confirmed" ${order.status === "confirmed" ? "selected" : ""}>تم التأكيد</option>
                <option value="shipped" ${order.status === "shipped" ? "selected" : ""}>خرج للتوصيل</option>
                <option value="delivered" ${order.status === "delivered" ? "selected" : ""}>تم التسليم</option>
                <option value="cancelled" ${order.status === "cancelled" ? "selected" : ""}>ملغي</option>
              </select>

              ${
                receiptImg
                  ? `
                  <button
                    type="button"
                    data-view-receipt="${receiptImg}"
                    class="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-obsidian border border-bronze-gold text-bronze-gold font-extrabold text-xs"
                  >
                    <span class="material-symbols-outlined text-base">receipt</span>
                    <span>الإيصال</span>
                  </button>
                `
                  : ""
              }
            </div>

            <div class="grid grid-cols-2 sm:flex items-center gap-2">
              <a
                href="${waToCustomer}"
                target="_blank"
                rel="noopener"
                class="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#25D366] text-obsidian font-black text-xs hover:brightness-95"
              >
                <span class="material-symbols-outlined text-base">chat</span>
                <span>واتساب العميل</span>
              </a>
              <a
                href="tel:${order.customerPhone}"
                class="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-obsidian border border-outline-dark text-pure-white font-extrabold text-xs hover:border-bronze-gold"
              >
                <span class="material-symbols-outlined text-base">call</span>
                <span>اتصال بالعميل</span>
              </a>
              <a
                href="${waToOwnerSelf}"
                target="_blank"
                rel="noopener"
                class="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-obsidian border border-bronze-gold/50 text-bronze-gold font-extrabold text-xs"
              >
                <span class="material-symbols-outlined text-base">forward_to_inbox</span>
                <span>إرسال لواتسابي (${OWNER_PHONE_DISPLAY})</span>
              </a>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  container.querySelectorAll("[data-order-status-select]").forEach((sel) => {
    sel.addEventListener("change", async () => {
      const orderNum = sel.dataset.orderStatusSelect;
      try {
        await updateOrderStatusInFirebase(orderNum, sel.value);
        showToast(`تم تحديث حالة الطلب ${orderNum}`);
      } catch (_) {
        showToast("تم التحديث محلياً — فعّل قواعد Firestore للمزامنة السحابية");
      }
    });
  });

  container.querySelectorAll("[data-view-receipt]").forEach((btn) => {
    btn.addEventListener("click", () => openReceiptLightbox(btn.dataset.viewReceipt));
  });
}

/* ============================================================================
   2. CUSTOMER MESSAGES & INQUIRIES TAB
   ============================================================================ */

function renderAdminMessagesList() {
  const container = document.getElementById("admin-messages-container");
  if (!container) return;

  if (adminMessages.length === 0) {
    container.innerHTML = `
      <div class="rounded-2xl bg-charcoal-slate border border-outline-dark p-8 text-center flex flex-col items-center gap-2">
        <span class="material-symbols-outlined text-4xl text-bronze-gold">forum</span>
        <p class="font-extrabold text-lg text-pure-white">لا توجد رسائل عملاء بعد</p>
        <p class="font-semibold text-xs text-muted-on-dark">رسائل قسم "تواصل معنا" في أسفل المتجر تظهر هنا لترد عليها عبر واتساب بضغطة واحدة.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = adminMessages
    .map((m) => {
      const custWa = toEgyptWhatsAppNumber(m.phone);
      const replyUrl = `https://wa.me/${custWa}?text=${encodeURIComponent(
        `مرحباً ${m.name}، معك RAOUF Store (${OWNER_PHONE_DISPLAY}) بخصوص رسالتك: "${m.message}"`
      )}`;
      return `
        <div class="rounded-2xl bg-charcoal-slate border border-outline-dark p-4 flex flex-col gap-3">
          <div class="flex items-center justify-between border-b border-outline-dark pb-2">
            <strong class="font-extrabold text-base text-pure-white">${m.name}</strong>
            <span dir="ltr" class="font-mono text-xs text-bronze-gold font-bold">${m.phone}</span>
          </div>
          <p class="font-semibold text-sm text-warm-sand leading-relaxed">${m.message}</p>
          <div class="flex items-center gap-2 pt-1">
            <a href="${replyUrl}" target="_blank" rel="noopener" class="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#25D366] text-obsidian font-black text-xs">
              <span class="material-symbols-outlined text-base">chat</span>
              <span>الرد على واتساب</span>
            </a>
            <a href="tel:${m.phone}" class="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-obsidian border border-outline-dark text-pure-white font-extrabold text-xs">
              <span class="material-symbols-outlined text-base">call</span>
              <span>اتصال هاتفي</span>
            </a>
          </div>
        </div>
      `;
    })
    .join("");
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
   3. MOBILE-FRIENDLY PRODUCTS CARDS IN DASHBOARD
   ============================================================================ */

function renderAdminProductsList() {
  const grid = document.getElementById("admin-products-grid");
  if (!grid) return;

  const categoryLabels = {
    tees: "تيشيرتات رياضية",
    shorts: "شورتات مخططة",
    leggings: "استريتشات ضاغطة"
  };

  grid.innerHTML = adminProducts
    .map(
      (p) => `
      <div class="rounded-2xl bg-charcoal-slate border border-outline-dark p-4 flex items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <img src="${p.image}" alt="${p.name}" class="w-16 h-16 rounded-xl object-cover border border-outline-dark shrink-0">
          <div class="min-w-0 text-right">
            <p class="font-extrabold text-sm text-pure-white truncate">${p.name}</p>
            <p class="font-bold text-xs text-muted-on-dark">${categoryLabels[p.category] || p.category} · مخزون: ${p.stock ?? 25}</p>
            <div class="text-sm text-bronze-gold mt-0.5">${formatPriceHTML(p.price)}</div>
          </div>
        </div>
        <div class="flex flex-col sm:flex-row items-center gap-1.5 shrink-0">
          <button type="button" data-edit-prod="${p.id}" class="w-full sm:w-auto px-3 py-1.5 rounded-lg bg-obsidian border border-outline-dark hover:border-bronze-gold text-xs font-extrabold">تعديل</button>
          <button type="button" data-del-prod="${p.id}" class="w-full sm:w-auto px-3 py-1.5 rounded-lg bg-obsidian border border-outline-dark hover:border-crimson-accent text-crimson-accent text-xs font-extrabold">حذف</button>
        </div>
      </div>
    `
    )
    .join("");

  grid.querySelectorAll("[data-edit-prod]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const prod = adminProducts.find((x) => x.id === btn.dataset.editProd);
      if (prod) openProductEditor(prod);
    });
  });

  grid.querySelectorAll("[data-del-prod]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm("حذف هذا المنتج نهائياً؟")) return;
      try {
        await deleteProductFromFirebase(btn.dataset.delProd);
        showToast("تم حذف المنتج");
      } catch (_) {
        showToast("يرجى تفعيل قواعد Firestore أولاً", "error");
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

    const defaultColors =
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
      colors: existing?.colors || defaultColors,
      sortOrder: existing?.sortOrder ?? adminProducts.length + 1
    };

    try {
      await saveProductToFirebase(payload);
      showToast("تم حفظ المنتج في Firebase بنجاح!");
      if (modal) {
        modal.classList.remove("is-open");
        modal.hidden = true;
      }
    } catch (_) {
      showToast("يرجى تفعيل قواعد Firestore Rules أولاً", "error");
    }
  });
}

function openProductEditor(prod) {
  const modal = document.getElementById("product-editor-modal");
  const heading = document.getElementById("product-editor-title");
  if (!modal) return;

  if (heading) heading.textContent = prod ? `تعديل: ${prod.name}` : "إضافة منتج جديد";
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

function initSettingsForm() {
  const form = document.getElementById("admin-settings-form");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const storePhone = document.getElementById("setting-wa-number").value.trim() || OWNER_PHONE_DISPLAY;
    try {
      await updateStoreSettingsInFirebase({
        storePhone,
        whatsappNumber: toEgyptWhatsAppNumber(storePhone),
        vodafoneCashNumber: document.getElementById("setting-vf-number").value.trim() || OWNER_PHONE_DISPLAY,
        shippingFee: Number(document.getElementById("setting-shipping-fee").value),
        freeShippingThreshold: Number(document.getElementById("setting-free-threshold").value),
        bundleDiscountPercent: Number(document.getElementById("setting-bundle-discount").value),
        announcementText: document.getElementById("setting-announcement").value.trim()
      });
      showToast("تم حفظ إعدادات الواتساب والتوصيل في Firebase!");
    } catch (_) {
      showToast("تعذر الحفظ السحابي — فعّل قواعد Firestore Rules", "error");
    }
  });
}

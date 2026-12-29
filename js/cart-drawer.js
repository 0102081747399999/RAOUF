/**
 * ARKAN | أركان — Shared Slide-Over Cart, EGP Formatter, WhatsApp Checkout & Order Tracking
 * Owner Phone & WhatsApp: 01023403147
 */
import {
  getCart,
  subscribeToCart,
  updateCartItemQty,
  removeCartItem,
  submitOrderToFirebase,
  findOrderInFirebase,
  subscribeToSettings,
  getCachedSettings,
  hydrateCartFromFirestoreIfEmpty,
  buildOrderToOwnerWhatsAppUrl
} from "./data-service.js";
import { OWNER_PHONE_DISPLAY, OWNER_WHATSAPP_INTL } from "./seed-data.js";
import { trackEvent } from "./firebase-config.js";

export const EGYPT_GOVERNORATES = [
  "القاهرة",
  "الجيزة",
  "الإسكندرية",
  "الدقهلية",
  "الشرقية",
  "القليوبية",
  "الغربية",
  "المنوفية",
  "البحيرة",
  "كفر الشيخ",
  "دمياط",
  "بورسعيد",
  "الإسماعيلية",
  "السويس",
  "الفيوم",
  "بني سويف",
  "المنيا",
  "أسيوط",
  "سوهاج",
  "قنا",
  "الأقصر",
  "أسوان",
  "البحر الأحمر",
  "مطروح",
  "شمال سيناء",
  "جنوب سيناء"
];

/**
 * Formats prices cleanly in English numerals + EGP (e.g. "890 EGP", "1,385 EGP")
 */
export function formatPriceEGP(amount) {
  return Number(amount || 0).toLocaleString("en-US") + " EGP";
}

export function formatPriceHTML(amount, extraClasses = "") {
  const formattedNum = Number(amount || 0).toLocaleString("en-US");
  return `<span class="price-egp ${extraClasses}"><span>${formattedNum}</span><span class="egp-code">EGP</span></span>`;
}

// Keep alias for compatibility
export const formatPriceAr = formatPriceEGP;

export function calculateRecommendedSize(heightCm, weightKg) {
  const h = Number(heightCm);
  const w = Number(weightKg);
  if (w < 54 && h < 164) return "XS";
  if (w < 64 && h < 173) return "S";
  if (w < 78 && h < 182) return "M";
  if (w < 92 && h < 189) return "L";
  if (w < 106) return "XL";
  return "XXL";
}

export function showToast(message, tone = "gold") {
  let container = document.getElementById("arkan-toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "arkan-toast-container";
    container.className = "fixed bottom-20 sm:bottom-6 inset-x-4 sm:inset-x-auto sm:left-6 z-[95] flex flex-col gap-2 sm:max-w-sm pointer-events-none";
    document.body.appendChild(container);
  }

  const toneClasses =
    tone === "error"
      ? "bg-crimson-accent text-pure-white border-crimson-accent"
      : "bg-obsidian text-pure-white border-bronze-gold";

  const toast = document.createElement("div");
  toast.className = `toast-enter pointer-events-auto px-4 py-3 rounded-xl border-2 ${toneClasses} shadow-2xl flex items-center gap-2.5 font-bold text-sm`;
  toast.innerHTML = `
    <span class="material-symbols-outlined text-bronze-gold text-xl shrink-0" aria-hidden="true">${
      tone === "error" ? "error" : "check_circle"
    }</span>
    <span>${message}</span>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 180ms ease-out";
    setTimeout(() => toast.remove(), 200);
  }, 3200);
}

export function initSharedCartAndTracking() {
  let storeSettings = getCachedSettings();
  let selectedPaymentMethod = "cod";
  let selectedReceiptFile = null;

  const cartBackdrop = document.getElementById("cart-backdrop");
  const openCartBtns = document.querySelectorAll("[data-open-cart]");
  const closeCartBtn = document.getElementById("close-cart-btn");
  const cartItemsList = document.getElementById("cart-items-list");
  const cartSubtotalEl = document.getElementById("cart-subtotal-display");
  const cartShippingEl = document.getElementById("cart-shipping-display");
  const cartTotalEl = document.getElementById("cart-total-display");
  const freeShipMsgEl = document.getElementById("free-shipping-msg");
  const freeShipBarEl = document.getElementById("free-shipping-bar");
  const checkoutForm = document.getElementById("checkout-form");
  const confirmOrderBtn = document.getElementById("confirm-order-btn");
  const payCodBtn = document.getElementById("pay-cod-btn");
  const payVfBtn = document.getElementById("pay-vf-btn");
  const vfBox = document.getElementById("vf-receipt-box");
  const vfNumberEl = document.getElementById("vf-wallet-number");
  const receiptInput = document.getElementById("vf-receipt-input");
  const receiptFileNameEl = document.getElementById("vf-receipt-filename");
  const receiptPreviewWrap = document.getElementById("vf-receipt-preview-wrap");
  const receiptPreviewImg = document.getElementById("vf-receipt-preview-img");
  const govSelect = document.getElementById("checkout-governorate");
  const orderSuccessBox = document.getElementById("order-success-box");
  const checkoutSectionWrap = document.getElementById("checkout-section-wrap");
  const cartFooterTotals = document.getElementById("cart-footer-totals");

  if (govSelect && govSelect.options.length <= 1) {
    EGYPT_GOVERNORATES.forEach((gov) => {
      const opt = document.createElement("option");
      opt.value = gov;
      opt.textContent = gov;
      govSelect.appendChild(opt);
    });
  }

  subscribeToSettings((settings) => {
    storeSettings = settings;
    if (vfNumberEl) vfNumberEl.textContent = settings.vodafoneCashNumber || OWNER_PHONE_DISPLAY;
    const announcementEl = document.getElementById("top-announcement-text");
    if (announcementEl && settings.announcementText) {
      announcementEl.textContent = settings.announcementText;
    }
    renderCart(getCart());
  });

  hydrateCartFromFirestoreIfEmpty();

  function openCartDrawer() {
    if (!cartBackdrop) return;
    if (orderSuccessBox) orderSuccessBox.hidden = true;
    if (checkoutSectionWrap) checkoutSectionWrap.hidden = false;
    if (cartFooterTotals) cartFooterTotals.hidden = false;
    renderCart(getCart());
    cartBackdrop.hidden = false;
    requestAnimationFrame(() => cartBackdrop.classList.add("is-open"));
    document.body.style.overflow = "hidden";
    trackEvent("begin_checkout", { items_count: getCart().length });
  }

  function closeCartDrawer() {
    if (!cartBackdrop) return;
    cartBackdrop.classList.remove("is-open");
    document.body.style.overflow = "";
    setTimeout(() => {
      if (!cartBackdrop.classList.contains("is-open")) cartBackdrop.hidden = true;
    }, 240);
  }

  openCartBtns.forEach((btn) => btn.addEventListener("click", openCartDrawer));
  if (closeCartBtn) closeCartBtn.addEventListener("click", closeCartDrawer);
  if (cartBackdrop) {
    cartBackdrop.addEventListener("click", (e) => {
      if (e.target === cartBackdrop) closeCartDrawer();
    });
  }

  function renderCart(cart) {
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    document.querySelectorAll("[data-cart-count]").forEach((badge) => {
      badge.textContent = String(count);
    });

    if (!cartItemsList) return;

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const threshold = Number(storeSettings.freeShippingThreshold || 1500);
    const baseShipping = Number(storeSettings.shippingFee || 60);
    const shippingFee = subtotal === 0 || subtotal >= threshold ? 0 : baseShipping;
    const total = subtotal + shippingFee;

    if (freeShipMsgEl && freeShipBarEl) {
      const pct = Math.min(100, Math.round((subtotal / threshold) * 100));
      freeShipBarEl.style.width = `${pct}%`;
      if (subtotal === 0) {
        freeShipMsgEl.innerHTML = `توصيل سريع لباب البيت · مجاني للطلبات فوق <strong dir="ltr">${formatPriceEGP(threshold)}</strong>`;
      } else if (subtotal >= threshold) {
        freeShipMsgEl.textContent = "مبروك! طلبك يشمل توصيل مجاني سريع لباب البيت";
      } else {
        const diff = threshold - subtotal;
        freeShipMsgEl.innerHTML = `أضف <strong dir="ltr">${formatPriceEGP(diff)}</strong> للحصول على توصيل مجاني`;
      }
    }

    if (cart.length === 0) {
      cartItemsList.innerHTML = `
        <div class="rounded-2xl bg-surface-soft border border-outline-light p-6 text-center flex flex-col items-center gap-2">
          <span class="material-symbols-outlined text-4xl text-muted-on-light" aria-hidden="true">shopping_bag</span>
          <p class="font-extrabold text-base text-on-surface-soft">سلة التسوق فارغة</p>
          <p class="font-semibold text-xs text-muted-on-light">اختر اللون والمقاس المفضل لديك وأضفه للسلة بضغطة واحدة.</p>
        </div>
      `;
    } else {
      cartItemsList.innerHTML = "";
      cart.forEach((item, idx) => {
        const row = document.createElement("div");
        row.className =
          "flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-soft border border-outline-light";
        row.innerHTML = `
          <div class="flex items-center gap-3 min-w-0">
            <img src="${item.image || "images/image_2.png"}" alt="${item.name}" class="w-16 h-16 rounded-lg object-cover border border-outline-light bg-pure-white shrink-0">
            <div class="min-w-0 text-right">
              <p class="font-extrabold text-sm text-on-surface-soft truncate">${item.name}</p>
              <p class="font-bold text-xs text-muted-on-light">${item.color} · مقاس <span dir="ltr" class="font-black text-obsidian">${item.size || "M"}</span></p>
              <div class="text-crimson-accent text-sm mt-0.5">${formatPriceHTML(item.price * item.qty)}</div>
            </div>
          </div>
          <div class="flex flex-col items-end gap-1.5 shrink-0">
            <button type="button" data-remove-idx="${idx}" aria-label="حذف" class="text-muted-on-light hover:text-crimson-accent">
              <span class="material-symbols-outlined text-lg">delete</span>
            </button>
            <div class="flex items-center gap-1" dir="ltr">
              <button type="button" data-qty-idx="${idx}" data-delta="-1" class="w-7 h-7 rounded-full bg-pure-white border border-outline-light font-black text-sm hover:bg-obsidian hover:text-pure-white">-</button>
              <span class="font-black text-xs px-2">${item.qty}</span>
              <button type="button" data-qty-idx="${idx}" data-delta="1" class="w-7 h-7 rounded-full bg-pure-white border border-outline-light font-black text-sm hover:bg-obsidian hover:text-pure-white">+</button>
            </div>
          </div>
        `;
        cartItemsList.appendChild(row);
      });
    }

    if (cartSubtotalEl) cartSubtotalEl.textContent = formatPriceEGP(subtotal);
    if (cartShippingEl) {
      cartShippingEl.textContent =
        subtotal === 0 ? "0 EGP" : shippingFee === 0 ? "FREE (مجاني)" : formatPriceEGP(shippingFee);
    }
    if (cartTotalEl) cartTotalEl.textContent = formatPriceEGP(total);
    if (confirmOrderBtn) {
      confirmOrderBtn.disabled = cart.length === 0;
      confirmOrderBtn.classList.toggle("opacity-50", cart.length === 0);
      confirmOrderBtn.classList.toggle("cursor-not-allowed", cart.length === 0);
      confirmOrderBtn.innerHTML =
        cart.length > 0
          ? `<span>تأكيد الطلب الآن ·</span> <span dir="ltr" class="font-black">${formatPriceEGP(total)}</span>`
          : `<span>تأكيد الطلب الآن</span>`;
    }
  }

  subscribeToCart(renderCart);

  if (cartItemsList) {
    cartItemsList.addEventListener("click", (e) => {
      const qtyBtn = e.target.closest("[data-qty-idx]");
      if (qtyBtn) {
        updateCartItemQty(Number(qtyBtn.dataset.qtyIdx), Number(qtyBtn.dataset.delta));
        return;
      }
      const removeBtn = e.target.closest("[data-remove-idx]");
      if (removeBtn) removeCartItem(Number(removeBtn.dataset.removeIdx));
    });
  }

  function setPaymentUI(method) {
    selectedPaymentMethod = method;
    if (!payCodBtn || !payVfBtn || !vfBox) return;
    if (method === "vodafone_cash") {
      vfBox.hidden = false;
      payVfBtn.className =
        "py-3 px-3 rounded-xl border-2 border-obsidian bg-warm-sand text-obsidian font-extrabold text-xs flex items-center justify-center gap-1.5";
      payCodBtn.className =
        "py-3 px-3 rounded-xl border border-outline-light bg-pure-white text-obsidian font-bold text-xs flex items-center justify-center gap-1.5";
    } else {
      vfBox.hidden = true;
      payCodBtn.className =
        "py-3 px-3 rounded-xl border-2 border-obsidian bg-warm-sand text-obsidian font-extrabold text-xs flex items-center justify-center gap-1.5";
      payVfBtn.className =
        "py-3 px-3 rounded-xl border border-outline-light bg-pure-white text-obsidian font-bold text-xs flex items-center justify-center gap-1.5";
    }
  }

  if (payCodBtn) payCodBtn.addEventListener("click", () => setPaymentUI("cod"));
  if (payVfBtn) payVfBtn.addEventListener("click", () => setPaymentUI("vodafone_cash"));

  if (receiptInput) {
    receiptInput.addEventListener("change", () => {
      const file = receiptInput.files?.[0] || null;
      selectedReceiptFile = file;
      if (file) {
        if (receiptFileNameEl) receiptFileNameEl.textContent = file.name;
        if (receiptPreviewWrap && receiptPreviewImg) {
          receiptPreviewImg.src = URL.createObjectURL(file);
          receiptPreviewWrap.hidden = false;
        }
      } else {
        if (receiptFileNameEl) receiptFileNameEl.textContent = "رفع صورة إيصال التحويل";
        if (receiptPreviewWrap) receiptPreviewWrap.hidden = true;
      }
    });
  }

  if (confirmOrderBtn && checkoutForm) {
    confirmOrderBtn.addEventListener("click", async () => {
      const cart = getCart();
      if (cart.length === 0) {
        showToast("أضف قطعة واحدة على الأقل إلى السلة أولاً", "error");
        return;
      }

      const customerName = document.getElementById("checkout-name")?.value?.trim() || "";
      const customerPhone = document.getElementById("checkout-phone")?.value?.trim() || "";
      const governorate = document.getElementById("checkout-governorate")?.value || "";
      const address = document.getElementById("checkout-address")?.value?.trim() || "";
      const notes = document.getElementById("checkout-notes")?.value?.trim() || "";
      const vodafoneSenderPhone = document.getElementById("vf-sender-phone")?.value?.trim() || "";

      if (customerName.length < 3) {
        showToast("يرجى كتابة الاسم الكامل", "error");
        document.getElementById("checkout-name")?.focus();
        return;
      }

      const egyptPhoneRegex = /^01[0125][0-9]{8}$/;
      if (!egyptPhoneRegex.test(customerPhone)) {
        showToast("أدخل رقم موبايل مصري صحيح (11 رقم يبدأ بـ 01)", "error");
        document.getElementById("checkout-phone")?.focus();
        return;
      }

      if (!governorate) {
        showToast("يرجى اختيار المحافظة للتوصيل", "error");
        document.getElementById("checkout-governorate")?.focus();
        return;
      }

      if (address.length < 5) {
        showToast("يرجى كتابة العنوان بالتفصيل للمندوب", "error");
        document.getElementById("checkout-address")?.focus();
        return;
      }

      if (selectedPaymentMethod === "vodafone_cash" && !selectedReceiptFile) {
        showToast("يرجى إرفاق صورة إيصال فودافون كاش", "error");
        return;
      }

      const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
      const threshold = Number(storeSettings.freeShippingThreshold || 1500);
      const baseShipping = Number(storeSettings.shippingFee || 60);
      const shippingFee = subtotal >= threshold ? 0 : baseShipping;
      const total = subtotal + shippingFee;

      confirmOrderBtn.disabled = true;
      confirmOrderBtn.innerHTML = `<span>جاري تسجيل الطلب...</span>`;

      try {
        const { order } = await submitOrderToFirebase(
          {
            customerName,
            customerPhone,
            governorate,
            address,
            notes,
            paymentMethod: selectedPaymentMethod,
            vodafoneSenderPhone,
            items: cart,
            subtotal,
            shippingFee,
            total
          },
          selectedPaymentMethod === "vodafone_cash" ? selectedReceiptFile : null
        );

        const waOrderUrl = buildOrderToOwnerWhatsAppUrl(
          order,
          storeSettings.whatsappNumber || OWNER_WHATSAPP_INTL
        );

        checkoutForm.reset();
        selectedReceiptFile = null;
        if (receiptPreviewWrap) receiptPreviewWrap.hidden = true;
        if (receiptFileNameEl) receiptFileNameEl.textContent = "رفع صورة إيصال التحويل";
        setPaymentUI("cod");

        if (checkoutSectionWrap) checkoutSectionWrap.hidden = true;
        if (cartFooterTotals) cartFooterTotals.hidden = true;
        if (orderSuccessBox) {
          orderSuccessBox.hidden = false;
          orderSuccessBox.innerHTML = `
            <div class="rounded-2xl bg-surface-soft border-2 border-bronze-gold p-5 flex flex-col items-center text-center gap-3">
              <span class="w-14 h-14 rounded-full bg-success text-pure-white flex items-center justify-center">
                <span class="material-symbols-outlined text-3xl">check</span>
              </span>
              <h3 class="font-black text-xl text-obsidian">تم تسجيل طلبك بنجاح!</h3>
              <div dir="ltr" class="px-4 py-2 rounded-xl bg-obsidian text-bronze-gold font-black text-base tracking-wider select-all">${order.orderNumber}</div>
              <div class="w-full rounded-xl bg-pure-white border border-outline-light p-3 text-right text-xs font-bold text-obsidian flex flex-col gap-1.5">
                <div class="flex justify-between"><span>العميل:</span><span>${order.customerName}</span></div>
                <div class="flex justify-between"><span>التوصيل إلى:</span><span>${order.governorate}</span></div>
                <div class="flex justify-between items-center border-t border-outline-light pt-1.5">
                  <span>إجمالي الطلب:</span>
                  <span dir="ltr" class="text-crimson-accent font-black text-base">${formatPriceEGP(order.total)}</span>
                </div>
              </div>
              <a
                href="${waOrderUrl}"
                target="_blank"
                rel="noopener"
                class="w-full py-3.5 px-4 rounded-full bg-[#25D366] text-obsidian font-black text-sm hover:brightness-95 transition-all flex items-center justify-center gap-2 shadow-md"
              >
                <span class="material-symbols-outlined text-xl">chat</span>
                <span>إرسال تأكيد الطلب على واتساب (${OWNER_PHONE_DISPLAY})</span>
              </a>
              <button type="button" id="continue-shopping-after-order" class="w-full py-2.5 px-4 rounded-full bg-obsidian text-pure-white font-bold text-xs">
                متابعة التسوق
              </button>
            </div>
          `;
          document
            .getElementById("continue-shopping-after-order")
            ?.addEventListener("click", closeCartDrawer);
        }

        showToast(`تم تسجيل الطلب ${order.orderNumber} بنجاح!`, "success");
      } catch (_) {
        showToast("حدث خطأ أثناء إرسال الطلب، حاول مرة أخرى", "error");
      } finally {
        confirmOrderBtn.disabled = false;
        renderCart(getCart());
      }
    });
  }

  // Order Tracking Modal + Slide-Out Mobile Menu Drawer
  initMobileSlideDrawer();
  initOrderTrackingModal();

  return { openCartDrawer, closeCartDrawer };
}

function initMobileSlideDrawer() {
  const menuBackdrop = document.getElementById("mobile-drawer-backdrop");
  const openBtns = document.querySelectorAll("[data-open-mobile-menu]");
  const closeBtn = document.getElementById("close-mobile-drawer");
  if (!menuBackdrop) return;

  function openMenu() {
    menuBackdrop.hidden = false;
    requestAnimationFrame(() => menuBackdrop.classList.add("is-open"));
    document.body.style.overflow = "hidden";
  }

  function closeMenu() {
    menuBackdrop.classList.remove("is-open");
    document.body.style.overflow = "";
    setTimeout(() => {
      if (!menuBackdrop.classList.contains("is-open")) menuBackdrop.hidden = true;
    }, 240);
  }

  openBtns.forEach((b) => b.addEventListener("click", openMenu));
  closeBtn?.addEventListener("click", closeMenu);
  menuBackdrop.addEventListener("click", (e) => {
    if (e.target === menuBackdrop) closeMenu();
  });
  menuBackdrop.querySelectorAll("a, [data-close-on-tap]").forEach((el) => {
    el.addEventListener("click", closeMenu);
  });
}

function initOrderTrackingModal() {
  const trackModal = document.getElementById("track-order-modal");
  const openTrackBtns = document.querySelectorAll("[data-open-track-order]");
  const closeTrackBtn = document.getElementById("close-track-modal");
  const trackForm = document.getElementById("track-order-form");
  const trackResultBox = document.getElementById("track-order-result");

  function openTrackModal() {
    if (!trackModal) return;
    trackModal.hidden = false;
    requestAnimationFrame(() => trackModal.classList.add("is-open"));
  }

  function closeTrackModal() {
    if (!trackModal) return;
    trackModal.classList.remove("is-open");
    setTimeout(() => {
      if (!trackModal.classList.contains("is-open")) trackModal.hidden = true;
    }, 200);
  }

  openTrackBtns.forEach((btn) => btn.addEventListener("click", openTrackModal));
  if (closeTrackBtn) closeTrackBtn.addEventListener("click", closeTrackModal);
  if (trackModal) {
    trackModal.addEventListener("click", (e) => {
      if (e.target === trackModal) closeTrackModal();
    });
  }

  if (trackForm && trackResultBox) {
    trackForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const inputVal = document.getElementById("track-order-input")?.value?.trim() || "";
      if (!inputVal) return;

      trackResultBox.hidden = false;
      trackResultBox.innerHTML = `<p class="font-bold text-sm text-muted-on-dark text-center">جاري البحث عن طلبك...</p>`;

      const found = await findOrderInFirebase(inputVal);
      if (!found) {
        trackResultBox.innerHTML = `
          <div class="rounded-xl bg-obsidian border border-crimson-accent p-4 text-sm font-bold text-pure-white text-center">
            لم يتم العثور على طلب بالرقم <span dir="ltr" class="text-bronze-gold">${inputVal}</span>
          </div>
        `;
        return;
      }

      const statusLabels = {
        pending: "قيد المراجعة والتجهيز",
        confirmed: "تم تأكيد الطلب",
        shipped: "خرج للتوصيل مع المندوب",
        delivered: "تم التسليم بنجاح",
        cancelled: "طلب ملغي"
      };

      trackResultBox.innerHTML = `
        <div class="rounded-xl bg-obsidian border border-bronze-gold/40 p-4 flex flex-col gap-2.5 text-sm">
          <div class="flex items-center justify-between">
            <span dir="ltr" class="font-black text-bronze-gold">${found.orderNumber}</span>
            <span class="px-3 py-1 rounded-full bg-bronze-gold text-obsidian font-extrabold text-xs">${
              statusLabels[found.status] || "قيد المراجعة"
            }</span>
          </div>
          <p class="text-muted-on-dark font-bold">العميل: <strong class="text-pure-white">${found.customerName}</strong> · ${found.governorate}</p>
          <div class="flex items-center justify-between border-t border-outline-dark pt-2">
            <span class="text-muted-on-dark font-bold">إجمالي الطلب:</span>
            <span dir="ltr" class="font-black text-bronze-gold text-base">${formatPriceEGP(found.total)}</span>
          </div>
        </div>
      `;
    });
  }
}

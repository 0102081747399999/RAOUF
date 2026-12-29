/**
 * ARKAN | أركان — Shared Slide-Over Cart, Checkout, Order Tracking & UI Helpers
 * Used across index.html and product.html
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
  hydrateCartFromFirestoreIfEmpty
} from "./data-service.js";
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

export function formatPriceAr(amount) {
  return Number(amount || 0).toLocaleString("ar-EG") + " ج.م";
}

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
    container.className = "fixed bottom-5 left-5 z-[90] flex flex-col gap-2 max-w-sm";
    document.body.appendChild(container);
  }

  const toneClasses =
    tone === "error"
      ? "bg-crimson-accent text-pure-white border-crimson-accent"
      : tone === "success"
      ? "bg-obsidian text-pure-white border-bronze-gold"
      : "bg-charcoal-slate text-pure-white border-bronze-gold";

  const toast = document.createElement("div");
  toast.className = `toast-enter px-4 py-3 rounded-md border ${toneClasses} shadow-lg flex items-center gap-2 font-label text-sm`;
  toast.innerHTML = `
    <span class="material-symbols-outlined text-bronze-gold text-lg" aria-hidden="true">${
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

/**
 * Mounts and controls the Slide-Over Cart & Checkout Drawer + Order Tracking Modal
 */
export function initSharedCartAndTracking() {
  let storeSettings = getCachedSettings();
  let selectedPaymentMethod = "cod"; // 'cod' | 'vodafone_cash'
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

  // Populate Governorates
  if (govSelect && govSelect.options.length <= 1) {
    EGYPT_GOVERNORATES.forEach((gov) => {
      const opt = document.createElement("option");
      opt.value = gov;
      opt.textContent = gov;
      govSelect.appendChild(opt);
    });
  }

  // Subscribe to Store Settings from Firebase
  subscribeToSettings((settings) => {
    storeSettings = settings;
    if (vfNumberEl) vfNumberEl.textContent = settings.vodafoneCashNumber || "0109-442-8810";
    const announcementEl = document.getElementById("top-announcement-text");
    if (announcementEl && settings.announcementText) {
      announcementEl.textContent = settings.announcementText;
    }
    renderCart(getCart());
  });

  // Hydrate visitor's cart from Firestore if local cart is empty
  hydrateCartFromFirestoreIfEmpty();

  function openCartDrawer() {
    if (!cartBackdrop) return;
    if (orderSuccessBox) orderSuccessBox.hidden = true;
    if (checkoutSectionWrap) checkoutSectionWrap.hidden = false;
    renderCart(getCart());
    cartBackdrop.hidden = false;
    requestAnimationFrame(() => {
      cartBackdrop.classList.add("is-open");
    });
    document.body.style.overflow = "hidden";
    trackEvent("begin_checkout", { items_count: getCart().length });
  }

  function closeCartDrawer() {
    if (!cartBackdrop) return;
    cartBackdrop.classList.remove("is-open");
    document.body.style.overflow = "";
    setTimeout(() => {
      if (!cartBackdrop.classList.contains("is-open")) {
        cartBackdrop.hidden = true;
      }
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
      badge.textContent = count.toLocaleString("ar-EG");
    });

    if (!cartItemsList) return;

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const threshold = Number(storeSettings.freeShippingThreshold || 1500);
    const baseShipping = Number(storeSettings.shippingFee || 65);
    const shippingFee = subtotal === 0 || subtotal >= threshold ? 0 : baseShipping;
    const total = subtotal + shippingFee;

    // Update free shipping progress indicator
    if (freeShipMsgEl && freeShipBarEl) {
      const pct = Math.min(100, Math.round((subtotal / threshold) * 100));
      freeShipBarEl.style.width = `${pct}%`;
      if (subtotal === 0) {
        freeShipMsgEl.textContent = `شحن مجاني عند التسوق بقيمة ${formatPriceAr(threshold)}`;
      } else if (subtotal >= threshold) {
        freeShipMsgEl.textContent = "تهانينا! طلبك مؤهل للشحن المجاني السريع";
      } else {
        const diff = threshold - subtotal;
        freeShipMsgEl.textContent = `أضف ${formatPriceAr(diff)} للحصول على شحن مجاني`;
      }
    }

    if (cart.length === 0) {
      cartItemsList.innerHTML = `
        <div class="rounded-lg bg-surface-soft border border-outline-light p-6 text-center flex flex-col items-center gap-2">
          <span class="material-symbols-outlined text-3xl text-muted-on-light" aria-hidden="true">shopping_bag</span>
          <p class="font-title text-base text-on-surface-soft">سلة التسوق فارغة حالياً</p>
          <p class="font-body text-xs text-muted-on-light">اختر اللون والمقاس المفضل لديك من التشكيلة وأضفه للسلة.</p>
        </div>
      `;
    } else {
      cartItemsList.innerHTML = "";
      cart.forEach((item, idx) => {
        const row = document.createElement("div");
        row.className =
          "flex items-center justify-between gap-3 p-3 rounded-md bg-surface-soft border border-outline-light";
        row.innerHTML = `
          <div class="flex items-center gap-3 min-w-0">
            <img src="${item.image || "images/image_2.png"}" alt="${item.name}" class="w-14 h-16 rounded object-cover border border-outline-light bg-pure-white shrink-0">
            <div class="min-w-0">
              <p class="font-title text-sm text-on-surface-soft truncate">${item.name}</p>
              <p class="font-body text-xs text-muted-on-light">${item.color} · مقاس <span class="font-mono font-semibold text-on-surface-soft">${item.size || "M"}</span></p>
              <p class="font-title text-xs text-crimson-accent tabular-nums mt-0.5">${formatPriceAr(item.price * item.qty)}</p>
            </div>
          </div>
          <div class="flex flex-col items-end gap-1.5 shrink-0">
            <button type="button" data-remove-idx="${idx}" aria-label="حذف القطعة" class="text-muted-on-light hover:text-crimson-accent transition-colors">
              <span class="material-symbols-outlined text-base">delete</span>
            </button>
            <div class="flex items-center gap-1">
              <button type="button" data-qty-idx="${idx}" data-delta="-1" class="w-7 h-7 rounded-full bg-pure-white border border-outline-light font-label text-sm hover:bg-obsidian hover:text-pure-white transition-colors">-</button>
              <span class="font-mono text-xs tabular-nums px-1.5">${item.qty}</span>
              <button type="button" data-qty-idx="${idx}" data-delta="1" class="w-7 h-7 rounded-full bg-pure-white border border-outline-light font-label text-sm hover:bg-obsidian hover:text-pure-white transition-colors">+</button>
            </div>
          </div>
        `;
        cartItemsList.appendChild(row);
      });
    }

    if (cartSubtotalEl) cartSubtotalEl.textContent = formatPriceAr(subtotal);
    if (cartShippingEl) {
      cartShippingEl.textContent =
        subtotal === 0 ? "٠ ج.م" : shippingFee === 0 ? "مجاني" : formatPriceAr(shippingFee);
    }
    if (cartTotalEl) cartTotalEl.textContent = formatPriceAr(total);
    if (confirmOrderBtn) {
      confirmOrderBtn.disabled = cart.length === 0;
      confirmOrderBtn.classList.toggle("opacity-50", cart.length === 0);
      confirmOrderBtn.classList.toggle("cursor-not-allowed", cart.length === 0);
    }
  }

  subscribeToCart(renderCart);

  // Cart item delegation (+ / - / delete)
  if (cartItemsList) {
    cartItemsList.addEventListener("click", (e) => {
      const qtyBtn = e.target.closest("[data-qty-idx]");
      if (qtyBtn) {
        updateCartItemQty(Number(qtyBtn.dataset.qtyIdx), Number(qtyBtn.dataset.delta));
        return;
      }
      const removeBtn = e.target.closest("[data-remove-idx]");
      if (removeBtn) {
        removeCartItem(Number(removeBtn.dataset.removeIdx));
      }
    });
  }

  // Payment Toggle (COD vs Vodafone Cash)
  function setPaymentUI(method) {
    selectedPaymentMethod = method;
    if (!payCodBtn || !payVfBtn || !vfBox) return;
    if (method === "vodafone_cash") {
      vfBox.hidden = false;
      payVfBtn.className =
        "py-2.5 px-3 rounded-md border-2 border-obsidian bg-warm-sand text-on-warm-sand font-label text-xs flex items-center justify-center gap-1.5";
      payCodBtn.className =
        "py-2.5 px-3 rounded-md border border-outline-light bg-pure-white text-on-pure-white font-label text-xs flex items-center justify-center gap-1.5";
    } else {
      vfBox.hidden = true;
      payCodBtn.className =
        "py-2.5 px-3 rounded-md border-2 border-obsidian bg-warm-sand text-on-warm-sand font-label text-xs flex items-center justify-center gap-1.5";
      payVfBtn.className =
        "py-2.5 px-3 rounded-md border border-outline-light bg-pure-white text-on-pure-white font-label text-xs flex items-center justify-center gap-1.5";
    }
  }

  if (payCodBtn) payCodBtn.addEventListener("click", () => setPaymentUI("cod"));
  if (payVfBtn) payVfBtn.addEventListener("click", () => setPaymentUI("vodafone_cash"));

  // Receipt File Selection & Preview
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

  // Order Submission to Firebase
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
        showToast("يرجى إدخال الاسم الكامل بشكل صحيح", "error");
        document.getElementById("checkout-name")?.focus();
        return;
      }

      const egyptPhoneRegex = /^01[0125][0-9]{8}$/;
      if (!egyptPhoneRegex.test(customerPhone)) {
        showToast("يرجى إدخال رقم هاتف مصري صحيح مكون من ١١ رقماً (مثال: 01012345678)", "error");
        document.getElementById("checkout-phone")?.focus();
        return;
      }

      if (!governorate) {
        showToast("يرجى اختيار المحافظة", "error");
        document.getElementById("checkout-governorate")?.focus();
        return;
      }

      if (address.length < 6) {
        showToast("يرجى كتابة العنوان بالتفصيل لتسهيل التوصيل", "error");
        document.getElementById("checkout-address")?.focus();
        return;
      }

      if (selectedPaymentMethod === "vodafone_cash" && !selectedReceiptFile) {
        showToast("يرجى إرفاق صورة إيصال تحويل فودافون كاش لتأكيد الطلب", "error");
        return;
      }

      const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
      const threshold = Number(storeSettings.freeShippingThreshold || 1500);
      const baseShipping = Number(storeSettings.shippingFee || 65);
      const shippingFee = subtotal >= threshold ? 0 : baseShipping;
      const total = subtotal + shippingFee;

      const originalText = confirmOrderBtn.innerHTML;
      confirmOrderBtn.disabled = true;
      confirmOrderBtn.innerHTML = `<span>جاري تسجيل الطلب في Firebase...</span>`;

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

        checkoutForm.reset();
        selectedReceiptFile = null;
        if (receiptPreviewWrap) receiptPreviewWrap.hidden = true;
        if (receiptFileNameEl) receiptFileNameEl.textContent = "رفع صورة إيصال التحويل";
        setPaymentUI("cod");

        if (checkoutSectionWrap) checkoutSectionWrap.hidden = true;
        if (orderSuccessBox) {
          orderSuccessBox.hidden = false;
          orderSuccessBox.innerHTML = `
            <div class="rounded-lg bg-surface-soft border border-bronze-gold p-5 flex flex-col items-center text-center gap-3">
              <span class="w-12 h-12 rounded-full bg-success text-pure-white flex items-center justify-center">
                <span class="material-symbols-outlined text-2xl">check</span>
              </span>
              <h3 class="font-headline text-xl text-on-surface-soft">تم استلام طلبك بنجاح!</h3>
              <p class="font-body text-sm text-muted-on-light">احتفظ برقم الطلب لمتابعة حالة الشحن في أي وقت:</p>
              <div class="px-4 py-2 rounded-md bg-obsidian text-bronze-gold font-mono text-base tracking-wider select-all">${order.orderNumber}</div>
              <div class="w-full text-right text-xs font-body text-muted-on-light border-t border-outline-light pt-3 flex flex-col gap-1">
                <p><strong>العميل:</strong> ${order.customerName} (${order.customerPhone})</p>
                <p><strong>العنوان:</strong> ${order.governorate} — ${order.address}</p>
                <p><strong>طريقة الدفع:</strong> ${
                  order.paymentMethod === "vodafone_cash" ? "فودافون كاش (تم إرفاق الإيصال)" : "الدفع عند الاستلام"
                }</p>
                <p><strong>الإجمالي:</strong> <span class="text-crimson-accent font-title">${formatPriceAr(order.total)}</span></p>
              </div>
              <button type="button" id="continue-shopping-after-order" class="mt-2 w-full py-2.5 px-4 rounded-full bg-obsidian text-pure-white font-label text-sm hover:bg-bronze-gold hover:text-obsidian transition-colors">
                متابعة التسوق
              </button>
            </div>
          `;
          document
            .getElementById("continue-shopping-after-order")
            ?.addEventListener("click", closeCartDrawer);
        }

        showToast(`تم تسجيل طلبك رقم ${order.orderNumber} بنجاح`, "success");
      } catch (err) {
        showToast("حدث خطأ أثناء إرسال الطلب، حاول مرة أخرى", "error");
      } finally {
        confirmOrderBtn.disabled = false;
        confirmOrderBtn.innerHTML = originalText;
      }
    });
  }

  // Order Tracking Modal Setup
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
      trackResultBox.innerHTML = `<p class="font-body text-sm text-muted-on-dark">جاري البحث في قاعدة بيانات Firebase...</p>`;

      const found = await findOrderInFirebase(inputVal);
      if (!found) {
        trackResultBox.innerHTML = `
          <div class="rounded-md bg-obsidian border border-crimson-accent p-4 text-sm text-pure-white">
            لم يتم العثور على طلب بهذا الرقم (<span class="font-mono">${inputVal}</span>). تأكد من كتابة الرقم بالصيغة <span class="font-mono text-bronze-gold">ARK-123456</span>.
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
        <div class="rounded-md bg-obsidian border border-outline-dark p-4 flex flex-col gap-2 text-sm">
          <div class="flex items-center justify-between">
            <span class="font-mono text-bronze-gold font-semibold">${found.orderNumber}</span>
            <span class="px-3 py-1 rounded-full bg-bronze-gold text-obsidian font-label text-xs">${
              statusLabels[found.status] || "قيد المراجعة"
            }</span>
          </div>
          <p class="text-muted-on-dark">العميل: <strong class="text-pure-white">${found.customerName}</strong> · ${found.governorate}</p>
          <p class="text-muted-on-dark">عدد القطع: <strong class="text-pure-white">${found.itemCount || found.items?.length || 1}</strong> · الإجمالي: <strong class="text-bronze-gold">${formatPriceAr(found.total)}</strong></p>
        </div>
      `;
    });
  }

  return { openCartDrawer, closeCartDrawer };
}

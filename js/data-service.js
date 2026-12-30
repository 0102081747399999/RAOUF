/**
 * RAOUF Store — Complete Real-Time Firebase Data Service
 * Collections:
 *  - products   (Full CRUD, galleries, color swatches, sizes, stock, oldPrice/price)
 *  - categories (Full CRUD, custom sections like ملابس رجالي/حريمي/أحذية/أطقم/إكسسوارات)
 *  - offers     (Full CRUD, % or fixed EGP, start/end dates, auto-applied pricing)
 *  - settings/store  (Phone, WhatsApp, Vodafone Cash, shipping, announcement)
 *  - settings/design (Hero banner, titles, tags, section headings, about text)
 *  - orders     (Create, track, list, status update, delete)
 *  - messages   (Create, list, mark read, delete)
 *  - reviews    (List, add, delete)
 *  - carts      (Live visitor cart sync)
 */
import {
  db,
  storage,
  trackEvent,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  serverTimestamp,
  writeBatch,
  storageRef,
  uploadBytes,
  getDownloadURL
} from "./firebase-config.js";
import {
  SEED_PRODUCTS,
  SEED_CATEGORIES,
  SEED_REVIEWS,
  DEFAULT_STORE_SETTINGS,
  DEFAULT_DESIGN_SETTINGS,
  OWNER_PHONE_DISPLAY,
  OWNER_WHATSAPP_INTL
} from "./seed-data.js";

const CART_STORAGE_KEY = "raouf_cart_v3";
const VISITOR_ID_KEY = "raouf_visitor_id_v1";
const PENDING_ORDERS_KEY = "raouf_pending_orders_v3";
const PENDING_MESSAGES_KEY = "raouf_pending_messages_v2";
const LOCAL_PRODUCTS_CACHE_KEY = "raouf_products_cache_v3";
const LOCAL_CATEGORIES_CACHE_KEY = "raouf_categories_cache_v3";
const LOCAL_OFFERS_CACHE_KEY = "raouf_offers_cache_v3";
const LOCAL_SETTINGS_CACHE_KEY = "raouf_settings_cache_v3";
const LOCAL_DESIGN_CACHE_KEY = "raouf_design_cache_v3";

let firebaseStatus = "connecting";
let lastFirebaseError = null;
const statusSubscribers = new Set();

function setFirebaseStatus(status, error = null) {
  firebaseStatus = status;
  lastFirebaseError = error;
  statusSubscribers.forEach((cb) => {
    try {
      cb({ status: firebaseStatus, error: lastFirebaseError });
    } catch (_) {}
  });
}

export function subscribeToFirebaseStatus(callback) {
  statusSubscribers.add(callback);
  callback({ status: firebaseStatus, error: lastFirebaseError });
  return () => statusSubscribers.delete(callback);
}

export function getVisitorId() {
  let id = localStorage.getItem(VISITOR_ID_KEY);
  if (!id) {
    id = "vis_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
    localStorage.setItem(VISITOR_ID_KEY, id);
  }
  return id;
}

function handleFirestoreError(err) {
  const code = err?.code || "";
  if (
    code === "permission-denied" ||
    String(err?.message || "").includes("Missing or insufficient permissions")
  ) {
    setFirebaseStatus("rules_needed", err);
  } else {
    setFirebaseStatus("offline", err);
  }
}

/* ============================================================================
   0. LIVE OFFERS & AUTOMATIC DISCOUNT ENGINE (Shared Across Site & Cart)
   ============================================================================ */

export function getOfferStatus(offer, nowMs = Date.now()) {
  if (!offer) return "paused";
  if (offer.active === false) return "paused";
  const startMs = offer.startDate ? new Date(offer.startDate).getTime() : 0;
  const endMs = offer.endDate ? new Date(offer.endDate).getTime() : Infinity;
  if (Number.isFinite(startMs) && startMs > 0 && nowMs < startMs) return "scheduled";
  if (Number.isFinite(endMs) && nowMs > endMs) return "expired";
  return "active";
}

export function isOfferCurrentlyActive(offer, nowMs = Date.now()) {
  return getOfferStatus(offer, nowMs) === "active";
}

export function doesOfferMatchProduct(offer, product) {
  if (!offer || !product) return false;
  if (offer.scope === "all") return true;
  if (offer.scope === "category") {
    return offer.targetCategoryId === product.category;
  }
  if (offer.scope === "products") {
    return Array.isArray(offer.targetProductIds) && offer.targetProductIds.includes(product.id);
  }
  return false;
}

/**
 * Computes effective selling price for any product taking BOTH:
 *  - product's own manual oldPrice/price discount
 *  - any currently active scheduled offer from Firestore `offers`
 * Returns the BEST (lowest) valid price for the customer.
 */
export function computeEffectivePricing(product, offers = []) {
  const basePrice = Number(product?.price || 0);
  const manualOldPrice = product?.oldPrice ? Number(product.oldPrice) : null;

  let bestPrice = basePrice;
  let appliedOffer = null;
  let originalPrice = manualOldPrice && manualOldPrice > basePrice ? manualOldPrice : null;

  const nowMs = Date.now();
  (offers || []).forEach((offer) => {
    if (!isOfferCurrentlyActive(offer, nowMs)) return;
    if (!doesOfferMatchProduct(offer, product)) return;

    const val = Number(offer.discountValue || 0);
    if (val <= 0) return;

    let candidate = basePrice;
    if (offer.discountType === "percent") {
      candidate = Math.max(1, Math.round(basePrice * (1 - Math.min(val, 90) / 100)));
    } else {
      candidate = Math.max(1, Math.round(basePrice - val));
    }

    if (candidate < bestPrice) {
      bestPrice = candidate;
      appliedOffer = offer;
      originalPrice = manualOldPrice && manualOldPrice > basePrice ? manualOldPrice : basePrice;
    }
  });

  const hasDiscount = originalPrice !== null && originalPrice > bestPrice;
  const discountPercent = hasDiscount
    ? Math.round(((originalPrice - bestPrice) / originalPrice) * 100)
    : 0;

  let discountLabel = null;
  if (appliedOffer) {
    discountLabel =
      appliedOffer.discountType === "percent"
        ? `-${Number(appliedOffer.discountValue)}%`
        : `-${Number(appliedOffer.discountValue)} EGP`;
  } else if (hasDiscount && discountPercent > 0) {
    discountLabel = `-${discountPercent}%`;
  }

  return {
    effectivePrice: bestPrice,
    originalPrice: hasDiscount ? originalPrice : null,
    hasDiscount,
    discountPercent,
    discountLabel,
    appliedOffer
  };
}

/* ============================================================================
   1. SMART IMAGE UPLOADER (Firebase Storage -> Smooth Compressed Firestore Fallback)
   ============================================================================ */

export function compressImageToDataUrl(file, maxDimension = 900, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("تعذر قراءة ملف الصورة"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("ملف الصورة غير صالح"));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Uploads any image from phone/PC:
 * 1) Compresses cleanly for super-fast mobile loading
 * 2) Tries Firebase Storage first
 * 3) If Storage isn't enabled/configured, returns crisp compressed DataURL safe for Firestore
 */
export async function uploadImageSmart(file, folder = "products") {
  if (!file) throw new Error("لم يتم اختيار ملف صورة");
  if (!file.type.startsWith("image/")) throw new Error("يرجى اختيار ملف صورة فقط (JPG / PNG / WebP)");

  const dataUrl = await compressImageToDataUrl(file, 900, 0.76);

  try {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uniqueName = `${Date.now()}_${safeName}`;
    const ref = storageRef(storage, `${folder}/${uniqueName}`);
    // Convert dataUrl to blob so uploaded file is already optimized
    const blob = await (await fetch(dataUrl)).blob();
    const res = await uploadBytes(ref, blob, { contentType: "image/jpeg" });
    const url = await getDownloadURL(res.ref);
    return { url, source: "storage" };
  } catch (_) {
    // Firestore-safe compact image (keep <= 450KB to avoid 1MB doc limit even with gallery)
    if (dataUrl.length > 520000) {
      const smaller = await compressImageToDataUrl(file, 640, 0.65);
      return { url: smaller, source: "firestore_inline" };
    }
    return { url: dataUrl, source: "firestore_inline" };
  }
}

/* ============================================================================
   2. INITIAL SEEDING & QUEUE SYNC
   ============================================================================ */

let seedAttempted = false;

export async function seedDatabaseToFirebase(forceOverwrite = false) {
  const productsCol = collection(db, "products");
  if (!forceOverwrite) {
    const snap = await getDocs(productsCol);
    if (!snap.empty) {
      setFirebaseStatus("connected");
      await ensureDefaultCategoriesSeeded();
      await flushPendingQueuesToFirebase();
      return { seeded: false, count: snap.size };
    }
  }

  const batch = writeBatch(db);
  SEED_PRODUCTS.forEach((product) => {
    batch.set(doc(db, "products", product.id), { ...product, updatedAt: serverTimestamp() });
  });
  SEED_CATEGORIES.forEach((cat) => {
    batch.set(doc(db, "categories", cat.id), { ...cat, updatedAt: serverTimestamp() });
  });
  SEED_REVIEWS.forEach((rev) => {
    batch.set(doc(db, "reviews", rev.id), { ...rev, createdAt: serverTimestamp() });
  });
  batch.set(doc(db, "settings", "store"), { ...DEFAULT_STORE_SETTINGS, updatedAt: serverTimestamp() }, { merge: true });
  batch.set(doc(db, "settings", "design"), { ...DEFAULT_DESIGN_SETTINGS, updatedAt: serverTimestamp() }, { merge: true });

  await batch.commit();
  setFirebaseStatus("connected");
  await flushPendingQueuesToFirebase();
  return { seeded: true, count: SEED_PRODUCTS.length };
}

async function ensureDefaultCategoriesSeeded() {
  try {
    const snap = await getDocs(collection(db, "categories"));
    if (snap.empty) {
      const batch = writeBatch(db);
      SEED_CATEGORIES.forEach((cat) => {
        batch.set(doc(db, "categories", cat.id), { ...cat, updatedAt: serverTimestamp() });
      });
      await batch.commit();
    }
  } catch (_) {}
}

async function flushPendingQueuesToFirebase() {
  try {
    const rawOrders = localStorage.getItem(PENDING_ORDERS_KEY);
    if (rawOrders) {
      const pending = JSON.parse(rawOrders);
      if (Array.isArray(pending) && pending.length > 0) {
        const remaining = [];
        for (const order of pending) {
          try {
            await setDoc(doc(db, "orders", order.orderNumber), {
              ...order,
              syncedFromLocalQueue: true,
              createdAt: serverTimestamp()
            });
          } catch (_) {
            remaining.push(order);
          }
        }
        localStorage.setItem(PENDING_ORDERS_KEY, JSON.stringify(remaining));
      }
    }
  } catch (_) {}

  try {
    const rawMsgs = localStorage.getItem(PENDING_MESSAGES_KEY);
    if (rawMsgs) {
      const pendingMsgs = JSON.parse(rawMsgs);
      if (Array.isArray(pendingMsgs) && pendingMsgs.length > 0) {
        const remainingMsgs = [];
        for (const msg of pendingMsgs) {
          try {
            await setDoc(doc(db, "messages", msg.id), { ...msg, createdAt: serverTimestamp() });
          } catch (_) {
            remainingMsgs.push(msg);
          }
        }
        localStorage.setItem(PENDING_MESSAGES_KEY, JSON.stringify(remainingMsgs));
      }
    }
  } catch (_) {}
}

/* ============================================================================
   3. PRODUCTS REAL-TIME SYNC & FULL CRUD
   ============================================================================ */

export function getCachedOrSeedProducts() {
  try {
    const cached = localStorage.getItem(LOCAL_PRODUCTS_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (_) {}
  return [...SEED_PRODUCTS];
}

export function subscribeToProducts(onProductsChange) {
  onProductsChange(getCachedOrSeedProducts(), { source: "cache" });

  return onSnapshot(
    query(collection(db, "products")),
    async (snapshot) => {
      setFirebaseStatus("connected");
      if (snapshot.empty && !seedAttempted) {
        seedAttempted = true;
        try {
          await seedDatabaseToFirebase(false);
          return;
        } catch (seedErr) {
          handleFirestoreError(seedErr);
          onProductsChange(getCachedOrSeedProducts(), { source: "fallback" });
          return;
        }
      }

      const items = [];
      snapshot.forEach((docSnap) => items.push({ id: docSnap.id, ...docSnap.data() }));
      items.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

      localStorage.setItem(LOCAL_PRODUCTS_CACHE_KEY, JSON.stringify(items));
      onProductsChange(items, { source: "firebase" });
      flushPendingQueuesToFirebase();
    },
    (error) => {
      handleFirestoreError(error);
      onProductsChange(getCachedOrSeedProducts(), { source: "fallback", error });
    }
  );
}

export async function saveProductToFirebase(productData) {
  const id =
    productData.id ||
    "prod-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5);
  const payload = {
    ...productData,
    id,
    price: Number(productData.price) || 0,
    oldPrice:
      productData.oldPrice !== undefined && productData.oldPrice !== null && productData.oldPrice !== ""
        ? Number(productData.oldPrice)
        : null,
    stock: Number(productData.stock ?? 0),
    active: productData.active !== false,
    updatedAt: serverTimestamp()
  };

  await setDoc(doc(db, "products", id), payload, { merge: true });
  setFirebaseStatus("connected");
  return payload;
}

export async function deleteProductFromFirebase(productId) {
  await deleteDoc(doc(db, "products", productId));
  setFirebaseStatus("connected");
}

/* ============================================================================
   4. CATEGORIES REAL-TIME SYNC & FULL CRUD
   ============================================================================ */

export function getCachedOrSeedCategories() {
  try {
    const cached = localStorage.getItem(LOCAL_CATEGORIES_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (_) {}
  return [...SEED_CATEGORIES];
}

export function subscribeToCategories(onCategoriesChange) {
  onCategoriesChange(getCachedOrSeedCategories());

  return onSnapshot(
    query(collection(db, "categories")),
    (snapshot) => {
      setFirebaseStatus("connected");
      if (snapshot.empty) {
        onCategoriesChange([...SEED_CATEGORIES]);
        return;
      }
      const list = [];
      snapshot.forEach((docSnap) => list.push({ id: docSnap.id, ...docSnap.data() }));
      list.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
      localStorage.setItem(LOCAL_CATEGORIES_CACHE_KEY, JSON.stringify(list));
      onCategoriesChange(list);
    },
    (err) => {
      handleFirestoreError(err);
      onCategoriesChange(getCachedOrSeedCategories());
    }
  );
}

export async function saveCategoryToFirebase(categoryData) {
  const rawSlug = (categoryData.slug || categoryData.id || categoryData.name || "cat")
    .toString()
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9\u0600-\u06FF_-]/g, "");
  const id = categoryData.id || (rawSlug ? `${rawSlug}` : `cat-${Date.now().toString(36)}`);
  const payload = {
    ...categoryData,
    id,
    slug: id,
    active: categoryData.active !== false,
    showOnHome: categoryData.showOnHome !== false,
    sortOrder: Number(categoryData.sortOrder ?? 10),
    updatedAt: serverTimestamp()
  };

  await setDoc(doc(db, "categories", id), payload, { merge: true });
  setFirebaseStatus("connected");
  return payload;
}

export async function deleteCategoryFromFirebase(categoryId) {
  await deleteDoc(doc(db, "categories", categoryId));
  setFirebaseStatus("connected");
}

/* ============================================================================
   5. OFFERS & DISCOUNTS REAL-TIME SYNC & FULL CRUD
   ============================================================================ */

export function getCachedOffers() {
  try {
    const raw = localStorage.getItem(LOCAL_OFFERS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (_) {}
  return [];
}

export function subscribeToOffers(onOffersChange) {
  onOffersChange(getCachedOffers());

  return onSnapshot(
    query(collection(db, "offers")),
    (snapshot) => {
      setFirebaseStatus("connected");
      const list = [];
      snapshot.forEach((docSnap) => list.push({ id: docSnap.id, ...docSnap.data() }));
      list.sort((a, b) => (b.createdAtIso || "").localeCompare(a.createdAtIso || ""));
      localStorage.setItem(LOCAL_OFFERS_CACHE_KEY, JSON.stringify(list));
      onOffersChange(list);
    },
    (err) => {
      handleFirestoreError(err);
      onOffersChange(getCachedOffers());
    }
  );
}

export async function saveOfferToFirebase(offerData) {
  const id =
    offerData.id ||
    "offer-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5);
  const payload = {
    ...offerData,
    id,
    discountValue: Number(offerData.discountValue || 0),
    active: offerData.active !== false,
    createdAtIso: offerData.createdAtIso || new Date().toISOString(),
    updatedAt: serverTimestamp()
  };

  await setDoc(doc(db, "offers", id), payload, { merge: true });
  setFirebaseStatus("connected");
  return payload;
}

export async function deleteOfferFromFirebase(offerId) {
  await deleteDoc(doc(db, "offers", offerId));
  setFirebaseStatus("connected");
}

/* ============================================================================
   6. STORE SETTINGS & DESIGN CONTENT REAL-TIME SYNC
   ============================================================================ */

export function getCachedSettings() {
  try {
    const raw = localStorage.getItem(LOCAL_SETTINGS_CACHE_KEY);
    if (raw) return { ...DEFAULT_STORE_SETTINGS, ...JSON.parse(raw) };
  } catch (_) {}
  return { ...DEFAULT_STORE_SETTINGS };
}

export function subscribeToSettings(onSettingsChange) {
  onSettingsChange(getCachedSettings());

  return onSnapshot(
    doc(db, "settings", "store"),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data.vodafoneCashNumber === "0109-442-8810") data.vodafoneCashNumber = OWNER_PHONE_DISPLAY;
        if (data.whatsappNumber === "201094428810") data.whatsappNumber = OWNER_WHATSAPP_INTL;
        const merged = { ...DEFAULT_STORE_SETTINGS, ...data };
        localStorage.setItem(LOCAL_SETTINGS_CACHE_KEY, JSON.stringify(merged));
        onSettingsChange(merged);
      } else {
        onSettingsChange(getCachedSettings());
      }
    },
    (err) => {
      handleFirestoreError(err);
      onSettingsChange(getCachedSettings());
    }
  );
}

export async function updateStoreSettingsInFirebase(newSettings) {
  const payload = {
    ...DEFAULT_STORE_SETTINGS,
    ...newSettings,
    shippingFee: Number(newSettings.shippingFee ?? DEFAULT_STORE_SETTINGS.shippingFee),
    freeShippingThreshold: Number(
      newSettings.freeShippingThreshold ?? DEFAULT_STORE_SETTINGS.freeShippingThreshold
    ),
    bundleDiscountPercent: Number(
      newSettings.bundleDiscountPercent ?? DEFAULT_STORE_SETTINGS.bundleDiscountPercent
    ),
    updatedAt: serverTimestamp()
  };
  await setDoc(doc(db, "settings", "store"), payload, { merge: true });
  localStorage.setItem(LOCAL_SETTINGS_CACHE_KEY, JSON.stringify(payload));
  setFirebaseStatus("connected");
  return payload;
}

export function getCachedDesignSettings() {
  try {
    const raw = localStorage.getItem(LOCAL_DESIGN_CACHE_KEY);
    if (raw) return { ...DEFAULT_DESIGN_SETTINGS, ...JSON.parse(raw) };
  } catch (_) {}
  return { ...DEFAULT_DESIGN_SETTINGS };
}

export function subscribeToDesignSettings(onDesignChange) {
  onDesignChange(getCachedDesignSettings());

  return onSnapshot(
    doc(db, "settings", "design"),
    (snap) => {
      if (snap.exists()) {
        const merged = { ...DEFAULT_DESIGN_SETTINGS, ...snap.data() };
        localStorage.setItem(LOCAL_DESIGN_CACHE_KEY, JSON.stringify(merged));
        onDesignChange(merged);
      } else {
        onDesignChange(getCachedDesignSettings());
      }
    },
    (err) => {
      handleFirestoreError(err);
      onDesignChange(getCachedDesignSettings());
    }
  );
}

export async function updateDesignSettingsInFirebase(designData) {
  const payload = {
    ...DEFAULT_DESIGN_SETTINGS,
    ...designData,
    updatedAt: serverTimestamp()
  };
  await setDoc(doc(db, "settings", "design"), payload, { merge: true });
  localStorage.setItem(LOCAL_DESIGN_CACHE_KEY, JSON.stringify(payload));
  setFirebaseStatus("connected");
  return payload;
}

/* ============================================================================
   7. SHOPPING CART (LOCAL + FIRESTORE SYNC)
   ============================================================================ */

const cartSubscribers = new Set();

export function getCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (_) {}
  return [];
}

function notifyCartSubscribers(cart) {
  cartSubscribers.forEach((cb) => {
    try {
      cb(cart);
    } catch (_) {}
  });
}

export function subscribeToCart(callback) {
  cartSubscribers.add(callback);
  callback(getCart());
  return () => cartSubscribers.delete(callback);
}

async function syncCartToFirestore(cart) {
  try {
    const visitorId = getVisitorId();
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const itemCount = cart.reduce((sum, item) => sum + item.qty, 0);
    await setDoc(
      doc(db, "carts", visitorId),
      { visitorId, items: cart, itemCount, subtotal, currency: "EGP", updatedAt: serverTimestamp() },
      { merge: true }
    );
  } catch (_) {}
}

export async function hydrateCartFromFirestoreIfEmpty() {
  const local = getCart();
  if (local.length > 0) {
    syncCartToFirestore(local);
    return local;
  }
  try {
    const snap = await getDoc(doc(db, "carts", getVisitorId()));
    if (snap.exists()) {
      const remoteItems = snap.data()?.items;
      if (Array.isArray(remoteItems) && remoteItems.length > 0) {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(remoteItems));
        notifyCartSubscribers(remoteItems);
        return remoteItems;
      }
    }
  } catch (_) {}
  return local;
}

export function saveCart(cart) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  notifyCartSubscribers(cart);
  syncCartToFirestore(cart);
}

export function addItemToCart({
  productId,
  name,
  price,
  color = "أسود فحمي",
  size = "M",
  image = "images/image_2.png",
  qty = 1
}) {
  const cart = getCart();
  const key = `${productId}__${color}__${size}`;
  const existing = cart.find((item) => item.key === key);

  if (existing) existing.qty += Number(qty);
  else {
    cart.push({ key, productId, name, price: Number(price), color, size, image, qty: Number(qty) });
  }

  saveCart(cart);
  trackEvent("add_to_cart", {
    currency: "EGP",
    value: Number(price) * Number(qty),
    items: [{ item_id: productId, item_name: name, item_variant: `${color} - ${size}`, price: Number(price), quantity: Number(qty) }]
  });
  return cart;
}

export function updateCartItemQty(index, delta) {
  const cart = getCart();
  if (!cart[index]) return cart;
  cart[index].qty += delta;
  if (cart[index].qty <= 0) cart.splice(index, 1);
  saveCart(cart);
  return cart;
}

export function removeCartItem(index) {
  const cart = getCart();
  if (!cart[index]) return cart;
  cart.splice(index, 1);
  saveCart(cart);
  return cart;
}

export function clearCart() {
  saveCart([]);
}

/* ============================================================================
   8. ORDERS & WHATSAPP INVOICE BUILDERS
   ============================================================================ */

export function toEgyptWhatsAppNumber(phoneStr) {
  const digits = String(phoneStr || "").replace(/\D/g, "");
  if (!digits) return OWNER_WHATSAPP_INTL;
  if (digits.startsWith("20") && digits.length >= 12) return digits;
  if (digits.startsWith("0")) return "2" + digits;
  return "20" + digits;
}

export function buildOrderToOwnerWhatsAppUrl(order, ownerWa = OWNER_WHATSAPP_INTL) {
  const itemsLines = (order.items || [])
    .map(
      (it, i) =>
        `${i + 1}. ${it.name} | اللون: ${it.color} | المقاس: ${it.size} | العدد: ${it.qty} | السعر: ${(it.price * it.qty).toLocaleString("en-US")} EGP`
    )
    .join("\n");

  const payLabel =
    order.paymentMethod === "vodafone_cash"
      ? `فودافون كاش (تم إرفاق الإيصال${order.vodafoneSenderPhone ? " - محول من " + order.vodafoneSenderPhone : ""})`
      : "الدفع عند الاستلام (COD)";

  const text = [
    `*طلب جديد من متجر RAOUF Store*`,
    `رقم الطلب: *${order.orderNumber}*`,
    `──────────────`,
    `*العميل:* ${order.customerName}`,
    `*الهاتف:* ${order.customerPhone}`,
    `*المحافظة:* ${order.governorate}`,
    `*العنوان:* ${order.address}`,
    order.notes ? `*ملاحظات:* ${order.notes}` : null,
    `──────────────`,
    `*المنتجات المطلوبة:*`,
    itemsLines,
    `──────────────`,
    `المجموع الفرعي: ${Number(order.subtotal).toLocaleString("en-US")} EGP`,
    `التوصيل: ${Number(order.shippingFee) === 0 ? "FREE (مجاني)" : Number(order.shippingFee).toLocaleString("en-US") + " EGP"}`,
    `*الإجمالي المطلوب:* *${Number(order.total).toLocaleString("en-US")} EGP*`,
    `*طريقة الدفع:* ${payLabel}`
  ]
    .filter(Boolean)
    .join("\n");

  return `https://wa.me/${toEgyptWhatsAppNumber(ownerWa)}?text=${encodeURIComponent(text)}`;
}

export function buildOwnerToCustomerWhatsAppUrl(order) {
  const custWa = toEgyptWhatsAppNumber(order.customerPhone);
  const statusMap = {
    pending: "تم استلام طلبك وجاري تجهيزه",
    confirmed: "تم تأكيد طلبك وجاري تسليمه لشركة التوصيل",
    shipped: "طلبك خرج للتوصيل مع المندوب وسيصلك قريباً",
    delivered: "تم تسليم طلبك بنجاح، نشكرك على ثقتك في RAOUF Store",
    cancelled: "بخصوص طلبك المسجل لدينا"
  };

  const text = [
    `مرحباً *${order.customerName}*، معك خدمة عملاء *RAOUF Store* (${OWNER_PHONE_DISPLAY}).`,
    `${statusMap[order.status] || "بخصوص طلبك"} رقم *${order.orderNumber}*.`,
    `العنوان: ${order.governorate} - ${order.address}`,
    `إجمالي الطلب: *${Number(order.total).toLocaleString("en-US")} EGP*`,
    `يسعدنا تواصلك معنا لأي استفسار!`
  ].join("\n");

  return `https://wa.me/${custWa}?text=${encodeURIComponent(text)}`;
}

export async function submitOrderToFirebase(orderInput, receiptFile = null) {
  const randomCode = Math.floor(100000 + Math.random() * 900000);
  const orderNumber = `RF-${randomCode}`;

  let receiptUrl = null;
  let receiptPreviewDataUrl = null;

  if (receiptFile) {
    try {
      receiptPreviewDataUrl = await compressImageToDataUrl(receiptFile, 720, 0.72);
    } catch (_) {}
    try {
      const safeName = receiptFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const fileRef = storageRef(storage, `receipts/${orderNumber}_${safeName}`);
      const uploadResult = await uploadBytes(fileRef, receiptFile);
      receiptUrl = await getDownloadURL(uploadResult.ref);
    } catch (_) {
      receiptUrl = receiptPreviewDataUrl;
    }
  }

  const orderRecord = {
    orderNumber,
    visitorId: getVisitorId(),
    customerName: orderInput.customerName.trim(),
    customerPhone: orderInput.customerPhone.trim(),
    governorate: orderInput.governorate,
    address: orderInput.address.trim(),
    notes: (orderInput.notes || "").trim(),
    paymentMethod: orderInput.paymentMethod,
    vodafoneSenderPhone: (orderInput.vodafoneSenderPhone || "").trim(),
    receiptUrl: receiptUrl || null,
    receiptPreview: receiptPreviewDataUrl || null,
    items: orderInput.items,
    itemCount: orderInput.items.reduce((s, i) => s + i.qty, 0),
    subtotal: Number(orderInput.subtotal),
    shippingFee: Number(orderInput.shippingFee),
    total: Number(orderInput.total),
    currency: "EGP",
    status: "pending",
    createdAtIso: new Date().toISOString()
  };

  let savedToFirebase = false;
  try {
    await setDoc(doc(db, "orders", orderNumber), { ...orderRecord, createdAt: serverTimestamp() });
    savedToFirebase = true;
    setFirebaseStatus("connected");
  } catch (err) {
    handleFirestoreError(err);
    const existingPending = JSON.parse(localStorage.getItem(PENDING_ORDERS_KEY) || "[]");
    existingPending.unshift(orderRecord);
    localStorage.setItem(PENDING_ORDERS_KEY, JSON.stringify(existingPending));
  }

  trackEvent("purchase", {
    transaction_id: orderNumber,
    currency: "EGP",
    value: orderRecord.total,
    shipping: orderRecord.shippingFee,
    payment_type: orderRecord.paymentMethod
  });

  clearCart();
  return { order: orderRecord, savedToFirebase };
}

export async function findOrderInFirebase(queryText) {
  const cleaned = queryText.trim().toUpperCase();
  if (!cleaned) return null;

  try {
    const directSnap = await getDoc(doc(db, "orders", cleaned));
    if (directSnap.exists()) {
      setFirebaseStatus("connected");
      return { id: directSnap.id, ...directSnap.data() };
    }
  } catch (err) {
    handleFirestoreError(err);
  }

  try {
    const localQueue = JSON.parse(localStorage.getItem(PENDING_ORDERS_KEY) || "[]");
    const foundLocal = localQueue.find(
      (o) => o.orderNumber.toUpperCase() === cleaned || o.customerPhone === queryText.trim()
    );
    if (foundLocal) return foundLocal;
  } catch (_) {}

  return null;
}

export function subscribeToOrders(onOrdersChange) {
  return onSnapshot(
    query(collection(db, "orders")),
    (snapshot) => {
      setFirebaseStatus("connected");
      const remoteOrders = [];
      snapshot.forEach((docSnap) => remoteOrders.push({ id: docSnap.id, ...docSnap.data() }));
      const localPending = JSON.parse(localStorage.getItem(PENDING_ORDERS_KEY) || "[]");
      const map = new Map();
      remoteOrders.forEach((o) => map.set(o.orderNumber, o));
      localPending.forEach((o) => {
        if (!map.has(o.orderNumber)) map.set(o.orderNumber, o);
      });
      const merged = Array.from(map.values());
      merged.sort((a, b) => (b.createdAtIso || "").localeCompare(a.createdAtIso || ""));
      onOrdersChange(merged, { source: "firebase" });
    },
    (error) => {
      handleFirestoreError(error);
      const localQueue = JSON.parse(localStorage.getItem(PENDING_ORDERS_KEY) || "[]");
      onOrdersChange(localQueue, { source: "local_queue", error });
    }
  );
}

export async function updateOrderStatusInFirebase(orderNumber, newStatus) {
  try {
    await updateDoc(doc(db, "orders", orderNumber), { status: newStatus, updatedAt: serverTimestamp() });
    setFirebaseStatus("connected");
  } catch (err) {
    const localQueue = JSON.parse(localStorage.getItem(PENDING_ORDERS_KEY) || "[]");
    const target = localQueue.find((o) => o.orderNumber === orderNumber);
    if (target) {
      target.status = newStatus;
      localStorage.setItem(PENDING_ORDERS_KEY, JSON.stringify(localQueue));
    }
    throw err;
  }
}

export async function deleteOrderFromFirebase(orderNumber) {
  await deleteDoc(doc(db, "orders", orderNumber));
}

/* ============================================================================
   9. MESSAGES & REVIEWS CRUD
   ============================================================================ */

export async function submitCustomerMessageToFirebase({ name, phone, subject, message }) {
  const id = "MSG-" + Math.floor(100000 + Math.random() * 900000);
  const record = {
    id,
    name: name.trim(),
    phone: phone.trim(),
    subject: (subject || "استفسار عام").trim(),
    message: message.trim(),
    status: "new",
    createdAtIso: new Date().toISOString()
  };

  try {
    await setDoc(doc(db, "messages", id), { ...record, createdAt: serverTimestamp() });
    setFirebaseStatus("connected");
  } catch (err) {
    handleFirestoreError(err);
    const localMsgs = JSON.parse(localStorage.getItem(PENDING_MESSAGES_KEY) || "[]");
    localMsgs.unshift(record);
    localStorage.setItem(PENDING_MESSAGES_KEY, JSON.stringify(localMsgs));
  }
  return record;
}

export function subscribeToMessages(onMessagesChange) {
  return onSnapshot(
    query(collection(db, "messages")),
    (snapshot) => {
      const remote = [];
      snapshot.forEach((docSnap) => remote.push({ id: docSnap.id, ...docSnap.data() }));
      const localMsgs = JSON.parse(localStorage.getItem(PENDING_MESSAGES_KEY) || "[]");
      const map = new Map();
      remote.forEach((m) => map.set(m.id, m));
      localMsgs.forEach((m) => {
        if (!map.has(m.id)) map.set(m.id, m);
      });
      const list = Array.from(map.values());
      list.sort((a, b) => (b.createdAtIso || "").localeCompare(a.createdAtIso || ""));
      onMessagesChange(list);
    },
    () => {
      onMessagesChange(JSON.parse(localStorage.getItem(PENDING_MESSAGES_KEY) || "[]"));
    }
  );
}

export async function deleteMessageFromFirebase(msgId) {
  await deleteDoc(doc(db, "messages", msgId));
}

export function subscribeToReviews(onReviewsChange) {
  onReviewsChange(SEED_REVIEWS);
  return onSnapshot(
    query(collection(db, "reviews")),
    (snapshot) => {
      if (snapshot.empty) {
        onReviewsChange(SEED_REVIEWS);
        return;
      }
      const list = [];
      snapshot.forEach((d) => list.push({ id: d.id, ...d.data() }));
      onReviewsChange(list);
    },
    () => onReviewsChange(SEED_REVIEWS)
  );
}

export async function saveReviewToFirebase(reviewData) {
  const id = reviewData.id || "rev-" + Date.now().toString(36);
  const payload = {
    id,
    name: reviewData.name.trim(),
    rating: Number(reviewData.rating || 5),
    comment: reviewData.comment.trim(),
    itemBought: (reviewData.itemBought || "").trim(),
    createdAt: serverTimestamp()
  };
  await setDoc(doc(db, "reviews", id), payload, { merge: true });
  return payload;
}

export async function deleteReviewFromFirebase(revId) {
  await deleteDoc(doc(db, "reviews", revId));
}

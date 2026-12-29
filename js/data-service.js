/**
 * ARKAN | أركان — Complete Firebase Data Service
 * Connects Products, Carts, Orders, Customer Messages, Reviews, Settings & Analytics to Firebase (raouf-662e3)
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
  addDoc,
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
  SEED_REVIEWS,
  DEFAULT_STORE_SETTINGS,
  OWNER_PHONE_DISPLAY,
  OWNER_WHATSAPP_INTL
} from "./seed-data.js";

const CART_STORAGE_KEY = "arkan_cart_v2";
const VISITOR_ID_KEY = "arkan_visitor_id_v1";
const PENDING_ORDERS_KEY = "arkan_pending_orders_v2";
const PENDING_MESSAGES_KEY = "arkan_pending_messages_v1";
const LOCAL_PRODUCTS_CACHE_KEY = "arkan_products_cache_v2";
const LOCAL_SETTINGS_CACHE_KEY = "arkan_settings_cache_v2";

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

/* ============================================================================
   1. INITIAL DATA SEEDING & LOCAL QUEUE SYNC
   ============================================================================ */

let seedAttempted = false;

export async function seedDatabaseToFirebase(forceOverwrite = false) {
  const productsCol = collection(db, "products");
  if (!forceOverwrite) {
    const snap = await getDocs(productsCol);
    if (!snap.empty) {
      setFirebaseStatus("connected");
      await flushPendingQueuesToFirebase();
      return { seeded: false, count: snap.size };
    }
  }

  const batch = writeBatch(db);
  SEED_PRODUCTS.forEach((product) => {
    batch.set(doc(db, "products", product.id), {
      ...product,
      updatedAt: serverTimestamp()
    });
  });

  SEED_REVIEWS.forEach((rev) => {
    batch.set(doc(db, "reviews", rev.id), {
      ...rev,
      createdAt: serverTimestamp()
    });
  });

  batch.set(
    doc(db, "settings", "store"),
    {
      ...DEFAULT_STORE_SETTINGS,
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );

  await batch.commit();
  setFirebaseStatus("connected");
  await flushPendingQueuesToFirebase();
  return { seeded: true, count: SEED_PRODUCTS.length };
}

async function flushPendingQueuesToFirebase() {
  // Flush queued orders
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

  // Flush queued customer messages
  try {
    const rawMsgs = localStorage.getItem(PENDING_MESSAGES_KEY);
    if (rawMsgs) {
      const pendingMsgs = JSON.parse(rawMsgs);
      if (Array.isArray(pendingMsgs) && pendingMsgs.length > 0) {
        const remainingMsgs = [];
        for (const msg of pendingMsgs) {
          try {
            await setDoc(doc(db, "messages", msg.id), {
              ...msg,
              createdAt: serverTimestamp()
            });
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
   2. PRODUCTS REAL-TIME SYNC & CRUD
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

      if (items.length > 0) {
        localStorage.setItem(LOCAL_PRODUCTS_CACHE_KEY, JSON.stringify(items));
        onProductsChange(items, { source: "firebase" });
      } else {
        onProductsChange(getCachedOrSeedProducts(), { source: "seed" });
      }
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
    oldPrice: productData.oldPrice ? Number(productData.oldPrice) : null,
    stock: Number(productData.stock ?? 25),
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
   3. STORE SETTINGS REAL-TIME SYNC (Always keeps 01023403147 up-to-date)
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
        // Ensure legacy default placeholder phone is upgraded to owner's 01023403147
        if (data.vodafoneCashNumber === "0109-442-8810") {
          data.vodafoneCashNumber = OWNER_PHONE_DISPLAY;
        }
        if (data.whatsappNumber === "201094428810") {
          data.whatsappNumber = OWNER_WHATSAPP_INTL;
        }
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

/* ============================================================================
   4. SHOPPING CART (LOCAL + FIRESTORE `carts/{visitorId}` SYNC)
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
      {
        visitorId,
        items: cart,
        itemCount,
        subtotal,
        currency: "EGP",
        updatedAt: serverTimestamp()
      },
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

  if (existing) {
    existing.qty += Number(qty);
  } else {
    cart.push({
      key,
      productId,
      name,
      price: Number(price),
      color,
      size,
      image,
      qty: Number(qty)
    });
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
   5. ORDERS, WHATSAPP INVOICE BUILDER & RECEIPT UPLOAD
   ============================================================================ */

export function compressImageToDataUrl(file, maxDimension = 720, quality = 0.72) {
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
 * Formats an Egyptian phone number (e.g. 01023403147) to international WhatsApp format (201023403147)
 */
export function toEgyptWhatsAppNumber(phoneStr) {
  const digits = String(phoneStr || "").replace(/\D/g, "");
  if (!digits) return OWNER_WHATSAPP_INTL;
  if (digits.startsWith("20") && digits.length >= 12) return digits;
  if (digits.startsWith("0")) return "2" + digits;
  return "20" + digits;
}

/**
 * Builds a complete WhatsApp message URL sent to Owner's WhatsApp (01023403147) with full EGP invoice
 */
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
    `*طلب جديد من متجر أركان | ARKAN*`,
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

  const target = toEgyptWhatsAppNumber(ownerWa);
  return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
}

/**
 * Builds a WhatsApp link for the Store Owner in Dashboard to message the Customer directly
 */
export function buildOwnerToCustomerWhatsAppUrl(order) {
  const custWa = toEgyptWhatsAppNumber(order.customerPhone);
  const statusMap = {
    pending: "تم استلام طلبك وجاري تجهيزه",
    confirmed: "تم تأكيد طلبك وجاري تسليمه لشركة التوصيل",
    shipped: "طلبك خرج للتوصيل مع المندوب وسيصلك قريباً",
    delivered: "تم تسليم طلبك بنجاح، نشكرك على ثقتك في أركان",
    cancelled: "بخصوص طلبك المسجل لدينا"
  };

  const text = [
    `مرحباً *${order.customerName}*، معك خدمة عملاء متجر *أركان | ARKAN* (${OWNER_PHONE_DISPLAY}).`,
    `${statusMap[order.status] || "بخصوص طلبك"} رقم *${order.orderNumber}*.`,
    `العنوان: ${order.governorate} - ${order.address}`,
    `إجمالي الطلب: *${Number(order.total).toLocaleString("en-US")} EGP*`,
    `يسعدنا تواصلك معنا لأي استفسار!`
  ].join("\n");

  return `https://wa.me/${custWa}?text=${encodeURIComponent(text)}`;
}

export async function submitOrderToFirebase(orderInput, receiptFile = null) {
  const randomCode = Math.floor(100000 + Math.random() * 900000);
  const orderNumber = `ARK-${randomCode}`;

  let receiptUrl = null;
  let receiptPreviewDataUrl = null;

  if (receiptFile) {
    try {
      receiptPreviewDataUrl = await compressImageToDataUrl(receiptFile);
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

  const nowIso = new Date().toISOString();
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
    createdAtIso: nowIso
  };

  let savedToFirebase = false;
  try {
    await setDoc(doc(db, "orders", orderNumber), {
      ...orderRecord,
      createdAt: serverTimestamp()
    });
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
      const combinedMap = new Map();
      remoteOrders.forEach((o) => combinedMap.set(o.orderNumber, o));
      localPending.forEach((o) => {
        if (!combinedMap.has(o.orderNumber)) combinedMap.set(o.orderNumber, o);
      });
      const merged = Array.from(combinedMap.values());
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
    await updateDoc(doc(db, "orders", orderNumber), {
      status: newStatus,
      updatedAt: serverTimestamp()
    });
    setFirebaseStatus("connected");
  } catch (err) {
    // Update local queue too if pending
    const localQueue = JSON.parse(localStorage.getItem(PENDING_ORDERS_KEY) || "[]");
    const target = localQueue.find((o) => o.orderNumber === orderNumber);
    if (target) {
      target.status = newStatus;
      localStorage.setItem(PENDING_ORDERS_KEY, JSON.stringify(localQueue));
    }
    throw err;
  }
}

/* ============================================================================
   6. CUSTOMER CONTACT MESSAGES & REVIEWS (Connected to Firebase & Dashboard)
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
    await setDoc(doc(db, "messages", id), {
      ...record,
      createdAt: serverTimestamp()
    });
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
      const localMsgs = JSON.parse(localStorage.getItem(PENDING_MESSAGES_KEY) || "[]");
      onMessagesChange(localMsgs);
    }
  );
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

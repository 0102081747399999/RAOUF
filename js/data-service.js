/**
 * ARKAN | أركان — Complete Firebase Data Service
 * Connects Products, Carts, Orders, Store Settings, Receipt Uploads & Analytics to Firebase (raouf-662e3)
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
  orderBy,
  serverTimestamp,
  writeBatch,
  storageRef,
  uploadBytes,
  getDownloadURL
} from "./firebase-config.js";
import { SEED_PRODUCTS, DEFAULT_STORE_SETTINGS } from "./seed-data.js";

const CART_STORAGE_KEY = "arkan_cart_v1";
const VISITOR_ID_KEY = "arkan_visitor_id_v1";
const PENDING_ORDERS_KEY = "arkan_pending_orders_v1";
const LOCAL_PRODUCTS_CACHE_KEY = "arkan_products_cache_v1";
const LOCAL_SETTINGS_CACHE_KEY = "arkan_settings_cache_v1";

// Connection state listeners ('connecting' | 'connected' | 'rules_needed' | 'offline')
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

export function getFirebaseStatus() {
  return { status: firebaseStatus, error: lastFirebaseError };
}

/**
 * Generates or retrieves persistent anonymous visitor ID for syncing cart to Firestore
 */
export function getVisitorId() {
  let id = localStorage.getItem(VISITOR_ID_KEY);
  if (!id) {
    id = "vis_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
    localStorage.setItem(VISITOR_ID_KEY, id);
  }
  return id;
}

/* ============================================================================
   1. INITIAL DATA SEEDING & PENDING QUEUE FLUSH
   ============================================================================ */

let seedAttempted = false;

export async function seedDatabaseToFirebase(forceOverwrite = false) {
  const productsCol = collection(db, "products");
  if (!forceOverwrite) {
    const snap = await getDocs(productsCol);
    if (!snap.empty) {
      setFirebaseStatus("connected");
      await flushPendingOrdersToFirebase();
      return { seeded: false, count: snap.size };
    }
  }

  const batch = writeBatch(db);
  SEED_PRODUCTS.forEach((product) => {
    const ref = doc(db, "products", product.id);
    batch.set(ref, {
      ...product,
      updatedAt: serverTimestamp()
    });
  });

  const settingsRef = doc(db, "settings", "store");
  batch.set(
    settingsRef,
    {
      ...DEFAULT_STORE_SETTINGS,
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );

  await batch.commit();
  setFirebaseStatus("connected");
  await flushPendingOrdersToFirebase();
  return { seeded: true, count: SEED_PRODUCTS.length };
}

async function flushPendingOrdersToFirebase() {
  try {
    const raw = localStorage.getItem(PENDING_ORDERS_KEY);
    if (!raw) return;
    const pending = JSON.parse(raw);
    if (!Array.isArray(pending) || pending.length === 0) return;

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
  // Immediately emit cached/seed products for zero-flash first paint
  onProductsChange(getCachedOrSeedProducts(), { source: "cache" });

  const q = query(collection(db, "products"));
  const unsubscribe = onSnapshot(
    q,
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
      snapshot.forEach((docSnap) => {
        items.push({ id: docSnap.id, ...docSnap.data() });
      });
      items.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

      if (items.length > 0) {
        localStorage.setItem(LOCAL_PRODUCTS_CACHE_KEY, JSON.stringify(items));
        onProductsChange(items, { source: "firebase" });
      } else {
        onProductsChange(getCachedOrSeedProducts(), { source: "seed" });
      }

      flushPendingOrdersToFirebase();
    },
    (error) => {
      handleFirestoreError(error);
      onProductsChange(getCachedOrSeedProducts(), { source: "fallback", error });
    }
  );

  return unsubscribe;
}

export async function getProductById(productId) {
  try {
    const snap = await getDoc(doc(db, "products", productId));
    if (snap.exists()) {
      setFirebaseStatus("connected");
      return { id: snap.id, ...snap.data() };
    }
  } catch (err) {
    handleFirestoreError(err);
  }
  return getCachedOrSeedProducts().find((p) => p.id === productId) || null;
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
   3. STORE SETTINGS REAL-TIME SYNC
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
        const merged = { ...DEFAULT_STORE_SETTINGS, ...snap.data() };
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
   4. SHOPPING CART (LOCAL + FIREBASE FIRESTORE `carts/{visitorId}` SYNC)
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
    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const itemCount = cart.reduce((sum, item) => sum + item.qty, 0);
    await setDoc(
      doc(db, "carts", visitorId),
      {
        visitorId,
        items: cart,
        itemCount,
        subtotal: total,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  } catch (_) {
    // Non-blocking background cart sync
  }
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
    existing.qty += qty;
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
  if (cart[index].qty <= 0) {
    cart.splice(index, 1);
  }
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
   5. ORDERS & VODAFONE CASH RECEIPT UPLOAD TO FIREBASE
   ============================================================================ */

/**
 * Compresses receipt image via HTML5 Canvas so we always have a fast preview
 * stored alongside the Firebase Storage download URL.
 */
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
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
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
      // Fallback smoothly to compressed DataURL stored in Firestore order document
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
    paymentMethod: orderInput.paymentMethod, // 'cod' | 'vodafone_cash'
    vodafoneSenderPhone: (orderInput.vodafoneSenderPhone || "").trim(),
    receiptUrl: receiptUrl || null,
    receiptPreview: receiptPreviewDataUrl || null,
    items: orderInput.items,
    itemCount: orderInput.items.reduce((s, i) => s + i.qty, 0),
    subtotal: orderInput.subtotal,
    shippingFee: orderInput.shippingFee,
    total: orderInput.total,
    status: "pending", // pending | confirmed | shipped | delivered | cancelled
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
    // Queue locally so zero customer orders are ever lost; auto-flushes once rules open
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

  // 1. Direct lookup by Order Number (e.g. ARK-123456)
  try {
    const directSnap = await getDoc(doc(db, "orders", cleaned));
    if (directSnap.exists()) {
      setFirebaseStatus("connected");
      return { id: directSnap.id, ...directSnap.data() };
    }
  } catch (err) {
    handleFirestoreError(err);
  }

  // 2. Check local pending orders queue as fallback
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
  const q = query(collection(db, "orders"));
  return onSnapshot(
    q,
    (snapshot) => {
      setFirebaseStatus("connected");
      const orders = [];
      snapshot.forEach((docSnap) => {
        orders.push({ id: docSnap.id, ...docSnap.data() });
      });
      orders.sort((a, b) => (b.createdAtIso || "").localeCompare(a.createdAtIso || ""));
      onOrdersChange(orders, { source: "firebase" });
    },
    (error) => {
      handleFirestoreError(error);
      const localQueue = JSON.parse(localStorage.getItem(PENDING_ORDERS_KEY) || "[]");
      onOrdersChange(localQueue, { source: "local_queue", error });
    }
  );
}

export async function updateOrderStatusInFirebase(orderNumber, newStatus) {
  await updateDoc(doc(db, "orders", orderNumber), {
    status: newStatus,
    updatedAt: serverTimestamp()
  });
  setFirebaseStatus("connected");
}

function handleFirestoreError(err) {
  const code = err?.code || "";
  if (code === "permission-denied" || String(err?.message || "").includes("Missing or insufficient permissions")) {
    setFirebaseStatus("rules_needed", err);
  } else if (code === "unavailable") {
    setFirebaseStatus("offline", err);
  } else {
    setFirebaseStatus("offline", err);
  }
}
